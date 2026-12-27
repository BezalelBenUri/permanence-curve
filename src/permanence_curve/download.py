"""Step 0: fetch any data file that is not in the data folder yet."""

import csv
import urllib.request
from collections.abc import Callable, Iterable
from pathlib import Path

from permanence_curve.loader import DataFileError, load_hourly
from permanence_curve.stations import Station

TIMEOUT_SECONDS = 120


class DownloadError(RuntimeError):
    """The file could not be fetched."""


def download_station(
    station: Station,
    folder: Path,
    on_progress: Callable[[float], None] | None = None,
) -> bool:
    """Fetch the station's file. Return False if we already had it.

    The file only gets its real name once it is complete and readable, so a broken
    download can never be mistaken for data.
    """
    target = folder / station.data_file
    if target.is_file():
        return False
    original = folder / station.original_file
    if original.is_file():
        original.replace(target)
        return False

    folder.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(".part")
    try:
        with urllib.request.urlopen(station.data_url, timeout=TIMEOUT_SECONDS) as reply:
            expected = reply.headers.get("Content-Length")
            size = int(expected) if expected else 0
            with partial.open("wb") as file:
                while block := reply.read(64 * 1024):
                    file.write(block)
                    if on_progress and size:
                        on_progress(file.tell() / size)
        if size and partial.stat().st_size != size:
            raise DownloadError("the download stopped early")
        load_hourly(partial)
    except (OSError, DataFileError, DownloadError) as error:
        partial.unlink(missing_ok=True)
        raise DownloadError(f"Could not download {station.name}: {error}") from error
    partial.replace(target)
    return True


def write_index(stations: Iterable[Station], folder: Path) -> Path:
    """Write gauges.csv, which says which gauge each data file belongs to."""
    path = folder / "gauges.csv"
    folder.mkdir(parents=True, exist_ok=True)
    # The "sig" lets Excel show accents such as Belém correctly.
    with path.open("w", newline="", encoding="utf-8-sig") as file:
        rows = csv.writer(file)
        rows.writerow(
            [
                "file",
                "gauge",
                "state",
                "latitude",
                "longitude",
                "downloaded_from",
                "notes",
            ]
        )
        for s in stations:
            rows.writerow(
                [
                    s.data_file,
                    s.name,
                    s.state,
                    s.latitude,
                    s.longitude,
                    s.data_url,
                    s.notes_url,
                ]
            )
    return path
