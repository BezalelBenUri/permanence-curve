import json

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from permanence_curve.api import create_app
from permanence_curve.build import build_station
from permanence_curve.database import PointRow, make_engine
from permanence_curve.export import export_results
from permanence_curve.loader import DataFileError
from permanence_curve.stations import ILHA_FISCAL


@pytest.fixture
def engine(tmp_path):
    return make_engine(f"sqlite:///{(tmp_path / 'test.db').as_posix()}")


@pytest.fixture
def data_file(tmp_path):
    """Six flat years: 2.00 m from 1997 to 1999, then 2.20 m from 2000 to 2002."""
    time = pd.date_range("1997-01-01", "2002-12-31 23:00", freq="h")
    level = np.where(time.year < 2000, 2000, 2200)
    path = tmp_path / "gauge.csv"
    pd.DataFrame([time.year, time.month, time.day, time.hour, level]).T.to_csv(
        path, header=False, index=False
    )
    return path


def test_from_data_file_to_api(engine, data_file, tmp_path):
    build_station(ILHA_FISCAL, data_file, engine)
    client = TestClient(create_app(engine, web_files=tmp_path / "none"))

    assert client.get("/api/stations").json() == [
        {
            "id": "ilha-fiscal",
            "name": "Ilha Fiscal",
            "state": "Rio de Janeiro",
            "latitude": -22.8967,
            "longitude": -43.165,
            "first_year": 1997,
            "last_year": 2002,
        }
    ]
    station = client.get("/api/stations/ilha-fiscal").json()
    assert [curve["decade"] for curve in station["curves"]] == [1990, 2000]
    assert station["years"][3]["jump_m"] == pytest.approx(0.2)


def test_building_twice_replaces_the_results(engine, data_file):
    counts = []
    for _ in range(2):
        build_station(ILHA_FISCAL, data_file, engine)
        with Session(engine) as session:
            counts.append(session.scalar(select(func.count()).select_from(PointRow)))
    assert counts[0] == counts[1] > 0


def test_a_bad_file_keeps_the_old_results(engine, data_file, tmp_path):
    build_station(ILHA_FISCAL, data_file, engine)
    bad = tmp_path / "bad.csv"
    bad.write_text("not,a,gauge,file\n")
    with pytest.raises(DataFileError):
        build_station(ILHA_FISCAL, bad, engine)
    client = TestClient(create_app(engine, web_files=tmp_path / "none"))
    assert len(client.get("/api/stations").json()) == 1


def test_unknown_station_is_404(engine, tmp_path):
    client = TestClient(create_app(engine, web_files=tmp_path / "none"))
    assert client.get("/api/stations/lagos").status_code == 404


def test_exported_files_match_the_api(engine, data_file, tmp_path):
    build_station(ILHA_FISCAL, data_file, engine)
    assert export_results(engine, tmp_path / "out") == 1
    client = TestClient(create_app(engine, web_files=tmp_path / "none"))
    for file, url in {
        "stations.json": "/api/stations",
        "stations/ilha-fiscal.json": "/api/stations/ilha-fiscal",
    }.items():
        saved = json.loads((tmp_path / "out" / file).read_text(encoding="utf-8"))
        assert saved == client.get(url).json()
