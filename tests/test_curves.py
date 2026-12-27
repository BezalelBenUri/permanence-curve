import numpy as np
import pandas as pd
import pytest

from permanence_curve.curves import decade_curves, percent_above
from permanence_curve.stations import CATALOGUE


def test_percent_above_with_numbers_you_can_check_by_hand():
    # Four readings: 2.0, 2.1, 2.2 and 2.3 m.
    result = percent_above(np.array([2.3, 2.0, 2.2, 2.1]), np.array([190, 205, 220, 230]))
    assert result.tolist() == [100, 75, 25, 0]


def test_one_curve_per_decade_on_the_same_heights():
    time = pd.date_range("1999-01-01", "2000-12-31 23:00", freq="h", tz="UTC")
    level = pd.Series(np.where(time.year == 1999, 2.0, 2.1), index=time)
    old, new = decade_curves(level, min_hours=1)
    assert (old.decade, new.decade) == (1990, 2000)
    assert (old.hours, new.hours) == (8760, 8784)
    assert old.heights_cm.tolist() == new.heights_cm.tolist()
    at_205 = old.heights_cm.tolist().index(205)
    assert old.percent_above[at_205] == 0
    assert new.percent_above[at_205] == 100


def test_curves_only_go_down_from_100_to_0():
    time = pd.date_range("2000-01-01", periods=5000, freq="h", tz="UTC")
    level = pd.Series(np.random.default_rng(1).normal(2.2, 0.15, 5000), index=time)
    curve = decade_curves(level, min_hours=1)[0]
    assert curve.percent_above[0] == pytest.approx(100)
    assert curve.percent_above[-1] == 0
    assert (np.diff(curve.percent_above) <= 0).all()


def test_no_data_gives_no_curves():
    time = pd.date_range("2000-01-01", periods=3, freq="h", tz="UTC")
    assert decade_curves(pd.Series(np.nan, index=time)) == []


def test_a_decade_with_too_little_data_gets_no_curve():
    time = pd.date_range("1999-07-01", "2002-12-31 23:00", freq="h", tz="UTC")
    curves = decade_curves(pd.Series(2.0, index=time))
    assert [curve.decade for curve in curves] == [2000]


def test_the_catalogue_runs_north_to_south_without_repeats():
    latitudes = [station.latitude for station in CATALOGUE]
    assert latitudes == sorted(latitudes, reverse=True)
    assert len({station.code for station in CATALOGUE}) == len(CATALOGUE)
