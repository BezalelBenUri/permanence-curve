import numpy as np
import pandas as pd
import pytest

from permanence_curve.tide_filter import (
    HALF_WIDTH,
    TIDES,
    design_weights,
    inertial_speed,
    remove_tide,
    response,
)

RIO = -22.8967


def hourly(values):
    time = pd.date_range("2000-01-01", periods=len(values), freq="h", tz="UTC")
    return pd.Series(values, index=time, dtype=float)


def test_filter_keeps_the_average_and_blocks_every_tide():
    weights = design_weights(RIO)
    assert len(weights) == 241
    assert response(weights, 0) == pytest.approx(1)
    for speed in [*TIDES.values(), inertial_speed(RIO)]:
        assert response(weights, speed) == pytest.approx(0, abs=1e-9)


def test_filter_keeps_slow_changes_and_removes_fast_ones():
    weights = design_weights(RIO)
    for days in (4, 10, 30):
        assert response(weights, 360 / (24 * days)) == pytest.approx(1, abs=0.03)
    for speed in np.arange(12, 180, 0.5):
        assert abs(response(weights, speed)) < 0.03


def test_removes_a_tide_but_keeps_a_storm_sized_swell():
    hours = np.arange(24 * 60)
    tide = 0.5 * np.cos(np.radians(TIDES["M2"]) * hours)
    slow = 2 + 0.3 * np.sin(2 * np.pi * hours / (24 * 10))
    filtered = remove_tide(hourly(tide + slow), RIO)
    inside = slice(HALF_WIDTH, -HALF_WIDTH)
    assert filtered.to_numpy()[inside] == pytest.approx(slow[inside], abs=0.01)


def test_a_gap_is_never_filled_in():
    level = hourly(np.full(1000, 2.0))
    level.iloc[500] = np.nan
    missing = np.flatnonzero(remove_tide(level, RIO).isna())
    expected = [*range(120), *range(380, 621), *range(880, 1000)]
    assert missing.tolist() == expected


def test_a_record_shorter_than_the_filter_gives_nothing():
    assert remove_tide(hourly(np.full(100, 2.0)), RIO).isna().all()
