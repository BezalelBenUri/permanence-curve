import pandas as pd
import pytest

from permanence_curve.gauge_check import find_jumps, yearly_summary


def made_up_record(yearly_levels):
    """Build an hourly record that stays flat inside each year."""
    first, last = min(yearly_levels), max(yearly_levels)
    time = pd.date_range(f"{first}-01-01", f"{last}-12-31 23:00", freq="h", tz="UTC")
    return pd.Series(time.year.map(yearly_levels).astype(float), index=time)


def test_finds_a_shift_we_put_in_ourselves():
    level = made_up_record({2000: 2.00, 2001: 2.02, 2002: 2.17, 2003: 2.16})
    jumps = find_jumps(yearly_summary(level))
    assert jumps.index.tolist() == [2002]
    assert jumps.loc[2002, "change_m"] == pytest.approx(0.15)


def test_a_gap_is_not_reported_as_a_jump():
    level = made_up_record({2000: 2.0, 2001: None, 2002: 2.5})
    summary = yearly_summary(level)
    assert summary["usable"].tolist() == [True, False, True]
    assert find_jumps(summary).empty


def test_completeness_counts_against_the_whole_year():
    level = made_up_record({2000: 2.0, 2001: 2.0})
    summary = yearly_summary(level[level.index >= "2000-07-01"])
    assert summary.loc[2000, "complete"] == pytest.approx(0.503, abs=0.001)
    assert not summary.loc[2000, "usable"]
    assert summary.loc[2001, "complete"] == 1
