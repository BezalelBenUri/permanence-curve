"""Draw the gauge check chart."""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # Write image files without needing a window.
import matplotlib.pyplot as plt
import pandas as pd

from permanence_curve.stations import Station

BLUE, RED, GREY = "#1f5fa8", "#c0392b", "#6b7280"


def plot_gauge_check(
    summary: pd.DataFrame, jumps: pd.DataFrame, station: Station, path: Path
) -> None:
    """Save a chart of yearly averages with gaps, jumps and known events marked."""
    usable = summary["mean_m"].where(summary["usable"])
    fig, ax = plt.subplots(figsize=(11, 5.8), layout="constrained")

    for i, year in enumerate(summary.index[~summary["usable"]]):
        label = "Too little data to use" if i == 0 else None
        ax.axvspan(year - 0.5, year + 0.5, color="#e5e7eb", lw=0, label=label)

    ax.plot(usable.index, usable, color=BLUE, marker="o", ms=4, label="Yearly average")
    ax.plot(
        jumps.index, usable[jumps.index], "o", color=RED, ms=9, label="Sudden jump: check"
    )
    for year, change in jumps["change_m"].items():
        ax.annotate(
            f"{year}: {change * 100:+.0f} cm",
            (year, usable[year]),
            xytext=(-9, 0) if change > 0 else (0, -19),
            textcoords="offset points",
            ha="right" if change > 0 else "center",
            va="center" if change > 0 else "baseline",
            color=RED,
        )

    low, high = usable.min(), usable.max()
    ax.set_ylim(low - 0.06, high + 0.10)
    for event in station.events:
        ax.axvline(event.year, color=GREY, ls="--", lw=1)
        ax.annotate(
            f"{event.year}: {event.note}",
            (event.year, high + 0.085),
            xytext=(-5, 0),
            textcoords="offset points",
            ha="right",
            va="center",
            color=GREY,
        )

    ax.set_title(f"Did the sea change, or the gauge? {station.name}", loc="left")
    ax.set_ylabel("Average level above the gauge's zero (m)")
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(axis="y", color="#e5e7eb")
    ax.set_axisbelow(True)
    ax.legend(loc="lower center", bbox_to_anchor=(0.72, 0), frameon=False)
    fig.supxlabel(f"Data: {station.source}", fontsize=9, color=GREY)

    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=150)
    plt.close(fig)
