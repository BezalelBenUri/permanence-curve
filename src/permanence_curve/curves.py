"""Step 4: build one permanence curve per decade."""

from dataclasses import dataclass

import numpy as np
import pandas as pd

# A decade needs this many filtered hours (two full years) to get a curve. With less,
# one unusual season could decide the result.
MIN_HOURS = 2 * 8766


@dataclass(frozen=True)
class DecadeCurve:
    """For each height, the percentage of time the filtered sea stayed above it."""

    decade: int
    first_year: int
    last_year: int
    hours: int
    heights_cm: np.ndarray
    percent_above: np.ndarray


def percent_above(filtered_m: np.ndarray, heights_cm: np.ndarray) -> np.ndarray:
    """Return the percentage of values that are higher than each height."""
    ordered = np.sort(filtered_m)
    at_or_below = np.searchsorted(ordered, heights_cm / 100, side="right")
    return 100 * (len(ordered) - at_or_below) / len(ordered)


def decade_curves(filtered: pd.Series, min_hours: int = MIN_HOURS) -> list[DecadeCurve]:
    """Return one curve per decade, all on the same 1 cm steps of height."""
    valid = filtered.dropna()
    decades = valid.index.year // 10 * 10
    valid = valid[valid.groupby(decades).transform("size") >= min_hours]
    if valid.empty:
        return []

    lowest = int(np.floor(valid.min() * 100)) - 1
    highest = int(np.ceil(valid.max() * 100)) + 1
    heights = np.arange(lowest, highest + 1)

    curves = []
    for decade, values in valid.groupby(valid.index.year // 10 * 10):
        curves.append(
            DecadeCurve(
                decade=int(decade),
                first_year=int(values.index.year.min()),
                last_year=int(values.index.year.max()),
                hours=len(values),
                heights_cm=heights,
                percent_above=percent_above(values.to_numpy(), heights),
            )
        )
    return curves
