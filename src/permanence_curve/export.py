"""Write the results as plain files, so the web page can be hosted without a server.

The files hold exactly what the API answers, because both use the same functions.
"""

import json
from pathlib import Path

from pydantic import BaseModel
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from permanence_curve.api import read_station, read_stations

EXPORT_FOLDER = Path(__file__).parents[2] / "web" / "public" / "data"


def export_results(engine: Engine, folder: Path = EXPORT_FOLDER) -> int:
    """Save the station list and every station. Return the number of stations."""
    (folder / "stations").mkdir(parents=True, exist_ok=True)
    with Session(engine) as session:
        stations = read_stations(session)
        for station in stations:
            _write(
                folder / "stations" / f"{station.id}.json",
                read_station(session, station.id),
            )
        _write(folder / "stations.json", stations)
    return len(stations)


def _write(path: Path, content: BaseModel | list[BaseModel]) -> None:
    if isinstance(content, list):
        data = [item.model_dump() for item in content]
    else:
        data = content.model_dump()
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
