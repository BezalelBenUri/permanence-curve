"""Where the results are stored.

SQLite is the default because it needs no installation. To use PostgreSQL, set the
PERMANENCE_DATABASE_URL environment variable. The code stays the same.
"""

import os

from sqlalchemy import Engine, ForeignKey, ForeignKeyConstraint, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

DEFAULT_URL = "sqlite:///data/permanence.db"


class Base(DeclarativeBase):
    pass


class StationRow(Base):
    __tablename__ = "station"

    id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
    source: Mapped[str]
    first_year: Mapped[int]
    last_year: Mapped[int]

    curves: Mapped[list["CurveRow"]] = relationship(
        cascade="all, delete-orphan", order_by="CurveRow.decade"
    )
    years: Mapped[list["YearRow"]] = relationship(
        cascade="all, delete-orphan", order_by="YearRow.year"
    )


class CurveRow(Base):
    __tablename__ = "curve"

    station_id: Mapped[str] = mapped_column(ForeignKey("station.id"), primary_key=True)
    decade: Mapped[int] = mapped_column(primary_key=True)
    first_year: Mapped[int]
    last_year: Mapped[int]
    hours: Mapped[int]

    points: Mapped[list["PointRow"]] = relationship(
        cascade="all, delete-orphan", order_by="PointRow.height_cm"
    )


class PointRow(Base):
    __tablename__ = "curve_point"

    __table_args__ = (
        ForeignKeyConstraint(
            ["station_id", "decade"], ["curve.station_id", "curve.decade"]
        ),
    )

    station_id: Mapped[str] = mapped_column(primary_key=True)
    decade: Mapped[int] = mapped_column(primary_key=True)
    height_cm: Mapped[int] = mapped_column(primary_key=True)
    percent_above: Mapped[float]


class YearRow(Base):
    __tablename__ = "year"

    station_id: Mapped[str] = mapped_column(ForeignKey("station.id"), primary_key=True)
    year: Mapped[int] = mapped_column(primary_key=True)
    mean_m: Mapped[float | None]
    complete: Mapped[float]
    usable: Mapped[bool]
    jump_m: Mapped[float | None]


def make_engine(url: str | None = None) -> Engine:
    return create_engine(url or os.environ.get("PERMANENCE_DATABASE_URL", DEFAULT_URL))
