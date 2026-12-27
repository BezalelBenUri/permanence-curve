"""Step 2: look for signs that the gauge moved, not the sea.

This module only points at suspicious years. It never changes the data.
"""

import pandas as pd

# A year needs this share of its hours before we trust its average.
MIN_COMPLETE = 0.75

# Flag two neighbouring years whose averages differ by this much or more.
# This is a working choice, not a published limit. A flag means "investigate".
JUMP_M = 0.10


def yearly_summary(level: pd.Series, min_complete: float = MIN_COMPLETE) -> pd.DataFrame:
    """Return the average level and share of hours present, for each year."""
    by_year = level.groupby(level.index.year)
    years = pd.RangeIndex(level.index.year.min(), level.index.year.max() + 1, name="year")
    hours = [8784 if pd.Timestamp(year, 1, 1).is_leap_year else 8760 for year in years]

    summary = pd.DataFrame({"mean_m": by_year.mean()}, index=years)
    summary["complete"] = by_year.count().reindex(years, fill_value=0) / hours
    summary["usable"] = summary["complete"] >= min_complete
    return summary


def find_jumps(summary: pd.DataFrame, jump_m: float = JUMP_M) -> pd.DataFrame:
    """Return the years whose average differs sharply from the year before.

    Only usable, neighbouring years are compared, so a gap is never a jump.
    """
    change = summary["mean_m"].where(summary["usable"]).diff()
    # Rounding to 0.1 mm stops tiny decimal errors deciding a borderline year.
    flagged = change[change.abs().round(4) >= jump_m]
    return flagged.rename("change_m").to_frame()
