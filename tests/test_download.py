import csv
import dataclasses

import pytest

from permanence_curve.download import DownloadError, download_station, write_index
from permanence_curve.stations import ILHA_FISCAL

GOOD = "2000,1,1,0,2000\n2000,1,1,1,2100\n"


@pytest.fixture
def station_at(tmp_path, monkeypatch):
    """A station whose data comes from a local file instead of the internet."""

    def make(text):
        source = tmp_path / "server.csv"
        source.write_text(text)
        monkeypatch.setattr(
            type(ILHA_FISCAL), "data_url", property(lambda self: source.as_uri())
        )
        return dataclasses.replace(ILHA_FISCAL)

    return make


def test_downloads_once_and_then_keeps_the_file(station_at, tmp_path):
    station, folder = station_at(GOOD), tmp_path / "data"
    assert download_station(station, folder) is True
    assert (folder / station.data_file).read_text() == GOOD
    assert download_station(station, folder) is False


def test_a_bad_download_leaves_nothing_behind(station_at, tmp_path):
    station, folder = station_at("<html>Server busy</html>"), tmp_path / "data"
    with pytest.raises(DownloadError, match="Ilha Fiscal"):
        download_station(station, folder)
    assert list(folder.iterdir()) == []


def test_a_file_with_the_old_name_is_renamed_not_downloaded_again(station_at, tmp_path):
    station, folder = station_at("not needed"), tmp_path / "data"
    folder.mkdir()
    (folder / "h280a.csv").write_text(GOOD)
    assert download_station(station, folder) is False
    assert [path.name for path in folder.iterdir()] == ["ilha-fiscal_280a.csv"]


def test_the_index_says_which_file_is_which_gauge(tmp_path):
    index = write_index([ILHA_FISCAL], tmp_path)
    with index.open(encoding="utf-8-sig") as file:
        row = next(csv.DictReader(file))
    assert row["file"] == "ilha-fiscal_280a.csv"
    assert row["gauge"] == "Ilha Fiscal"
    assert row["downloaded_from"].endswith("/h280a.csv")
