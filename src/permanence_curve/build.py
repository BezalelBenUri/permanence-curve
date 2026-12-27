"""Run every step for one station and store the results."""

from pathlib import Path

import pandas as pd
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from permanence_curve.curves import decade_curves
from permanence_curve.database import Base, CurveRow, PointRow, StationRow, YearRow
from permanence_curve.gauge_check import find_jumps, yearly_summary
from permanence_curve.loader import load_hourly
from permanence_curve.stations import Station
from permanence_curve.tide_filter import remove_tide


def build_station(station: Station, data_file: Path, engine: Engine) -> StationRow:
    """Read, check, filter, build the curves and save. Safe to run again."""
    level = load_hourly(data_file)
    row = StationRow(
        id=station.id,
        name=station.name,
        source=station.source,
        first_year=level.index[0].year,
        last_year=level.index[-1].year,
        years=_year_rows(level),
        curves=_curve_rows(level, station),
    )

    Base.metadata.create_all(engine)
    # One transaction: if anything fails, the old results stay as they were.
    with Session(engine, expire_on_commit=False) as session, session.begin():
        old = session.get(StationRow, station.id)
        if old:
            session.delete(old)
            session.flush()
        session.add(row)
    return row


def _year_rows(level: pd.Series) -> list[YearRow]:
    summary = yearly_summary(level)
    jumps = find_jumps(summary)["change_m"].to_dict()
    return [
        YearRow(
            year=int(year),
            mean_m=None if pd.isna(values.mean_m) else float(values.mean_m),
            complete=float(values.complete),
            usable=bool(values.usable),
            jump_m=float(jumps[year]) if year in jumps else None,
        )
        for year, values in zip(summary.index, summary.itertuples(), strict=True)
    ]


def _curve_rows(level: pd.Series, station: Station) -> list[CurveRow]:
    return [
        CurveRow(
            decade=curve.decade,
            first_year=curve.first_year,
            last_year=curve.last_year,
            hours=curve.hours,
            points=[
                PointRow(height_cm=int(height), percent_above=float(percent))
                for height, percent in zip(
                    curve.heights_cm, curve.percent_above, strict=True
                )
            ],
        )
        for curve in decade_curves(remove_tide(level, station.latitude))
    ]
