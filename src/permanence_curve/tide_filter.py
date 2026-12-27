"""Step 3: remove the tide, leaving the slow changes in sea level.

This is a low-pass filter designed with the method of Thompson (1983). The length
and the two limits are the ones Kalil and Neves used for Rio de Janeiro
(https://files.abrhidro.org.br/Eventos/Trabalhos/149/ABRH240.pdf).

They chose the tides to block from each station's own analysis, and added five extra
points to sharpen the filter. We block a fixed list of the usual main tides instead,
so our weights are close to theirs, not identical.
"""

import numpy as np
import pandas as pd

HALF_WIDTH = 120  # Hours used on each side: 2 x 120 + 1 = 241 weights.
KEEP_BELOW = 6.4  # Degrees per hour. Slower changes (over 56 hours) are kept.
REMOVE_ABOVE = 11.2  # Degrees per hour. Faster changes (under 32 hours) are removed.

# Speed of the main tides, in degrees per hour. The filter blocks these completely.
TIDES = {
    "Q1": 13.3987,
    "O1": 13.9430,
    "P1": 14.9589,
    "K1": 15.0411,
    "N2": 28.4397,
    "M2": 28.9841,
    "S2": 30.0000,
    "K2": 30.0821,
    "M3": 43.4762,
    "M4": 57.9682,
}


def inertial_speed(latitude: float) -> float:
    """Speed of the swirl caused by the Earth's rotation, in degrees per hour."""
    return 2 * 15.0411 * abs(np.sin(np.radians(latitude)))


def response(weights: np.ndarray, speed: float) -> float:
    """How much of a wave with this speed gets through: 1 is all of it, 0 is none."""
    hours = np.arange(len(weights)) - len(weights) // 2
    return float(np.sum(weights * np.cos(np.radians(speed) * hours)))


def design_weights(latitude: float) -> np.ndarray:
    """Return the 241 hourly weights for a station at this latitude."""
    # Start from the ideal filter: keep slow, remove fast, straight line in between.
    low, high = np.radians([KEEP_BELOW, REMOVE_ABOVE])
    k = np.arange(1, HALF_WIDTH + 1)
    side = (np.cos(low * k) - np.cos(high * k)) / (np.pi * k**2 * (high - low))
    ideal = np.concatenate([side[::-1], [(low + high) / (2 * np.pi)], side])

    # Then make the smallest change that blocks each tide exactly and keeps the
    # average level exactly.
    hours = np.arange(-HALF_WIDTH, HALF_WIDTH + 1)
    blocked = [*TIDES.values(), inertial_speed(latitude)]
    rules = np.cos(np.radians([0.0, *blocked])[:, None] * hours)
    target = np.array([1.0] + [0.0] * len(blocked))
    correction, *_ = np.linalg.lstsq(rules, target - rules @ ideal, rcond=None)
    return ideal + correction


def remove_tide(level: pd.Series, latitude: float) -> pd.Series:
    """Return the filtered sea level, hour by hour.

    An hour is only filtered when all 241 readings around it exist, so each gap also
    costs the 120 hours before and after it. Nothing is invented to fill gaps.
    """
    weights = design_weights(latitude)
    values = level.to_numpy(dtype=float)
    filtered = np.full(len(values), np.nan)
    if len(values) >= len(weights):
        # A missing reading (NaN) makes every window that touches it missing too.
        middle = slice(HALF_WIDTH, len(values) - HALF_WIDTH)
        filtered[middle] = np.convolve(values, weights, mode="valid")
    return pd.Series(filtered, index=level.index, name="filtered_m")
