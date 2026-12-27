"""Step 1: read a sea level file and refuse it if something is wrong."""

from pathlib import Path

import pandas as pd

COLUMNS = ["year", "month", "day", "hour", "level_mm"]

# UHSLC writes this number where the gauge has no reading.
MISSING_MM = -32767

# Readings outside this range cannot be real for this kind of gauge.
PLAUSIBLE_MM = (-5_000, 15_000)


class DataFileError(ValueError):
    """The file is not a sea level file we can trust."""


def load_hourly(path: str | Path) -> pd.Series:
    """Return hourly sea level in metres, indexed by time in UTC.

    Hours with no reading are kept as NaN, so gaps stay visible.
    """
    path = Path(path)
    if not path.is_file():
        raise DataFileError(f"File not found: {path}")

    try:
        raw = pd.read_csv(
            path, header=None, names=COLUMNS, dtype="int64", index_col=False
        )
    except ValueError as error:
        raise DataFileError(f"{path.name} is not a UHSLC hourly CSV: {error}") from error
    if raw.empty:
        raise DataFileError(f"{path.name} has no rows")

    try:
        time = pd.to_datetime(raw[["year", "month", "day", "hour"]], utc=True)
    except ValueError as error:
        raise DataFileError(f"{path.name} has an impossible date: {error}") from error

    missing = raw["level_mm"] == MISSING_MM
    impossible = ~missing & ~raw["level_mm"].between(*PLAUSIBLE_MM)
    if impossible.any():
        row = int(impossible.idxmax())
        raise DataFileError(
            f"{path.name}, line {row + 1}: impossible level {raw['level_mm'][row]} mm"
        )

    level = raw["level_mm"].mask(missing) / 1000
    series = pd.Series(level.to_numpy(), index=pd.DatetimeIndex(time), name="level_m")

    if series.index.has_duplicates:
        raise DataFileError(f"{path.name} has the same hour more than once")

    # Put every hour in the table, so an hour left out of the file counts as missing.
    return series.sort_index().asfreq("h")
