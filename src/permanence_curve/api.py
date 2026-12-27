"""The API the web page talks to. Try it at /docs when the app is running."""

from collections.abc import Iterator
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session, selectinload

from permanence_curve.database import Base, CurveRow, StationRow, make_engine
from permanence_curve.stations import STATIONS

WEB_FILES = Path(__file__).parents[2] / "web" / "dist"


class StationSummary(BaseModel):
    id: str
    name: str
    state: str
    latitude: float
    longitude: float
    first_year: int
    last_year: int


class Curve(BaseModel):
    decade: int
    first_year: int
    last_year: int
    hours: int
    heights_cm: list[int]
    percent_above: list[float]


class Year(BaseModel):
    year: int
    mean_m: float | None
    complete: float
    usable: bool
    jump_m: float | None


class KnownEvent(BaseModel):
    year: int
    note: str
    note_pt: str
    casts_doubt: bool


class StationDetail(StationSummary):
    source: str
    rating: str
    note: str
    note_pt: str
    curves: list[Curve]
    years: list[Year]
    events: list[KnownEvent]


def create_app(engine: Engine | None = None, web_files: Path = WEB_FILES) -> FastAPI:
    engine = engine or make_engine()
    Base.metadata.create_all(engine)

    def get_session() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    app = FastAPI(title="Permanence curve", version="0.6.0")

    @app.get("/api/stations")
    def list_stations(session: Session = Depends(get_session)) -> list[StationSummary]:  # noqa: B008
        return read_stations(session)

    @app.get("/api/stations/{station_id}")
    def get_station(
        station_id: str,
        session: Session = Depends(get_session),  # noqa: B008
    ) -> StationDetail:
        station = read_station(session, station_id)
        if station is None:
            raise HTTPException(404, f"No station called {station_id}")
        return station

    if web_files.is_dir():
        app.mount("/", StaticFiles(directory=web_files, html=True), name="web")
    return app


def read_stations(session: Session) -> list[StationSummary]:
    """Every station with results, north to south."""
    rows = {row.id: row for row in session.scalars(select(StationRow))}
    return [_summary(rows[id]) for id in STATIONS if id in rows]


def read_station(session: Session, station_id: str) -> StationDetail | None:
    row = session.get(
        StationRow,
        station_id,
        options=[
            selectinload(StationRow.curves).selectinload(CurveRow.points),
            selectinload(StationRow.years),
        ],
    )
    return _detail(row) if row and station_id in STATIONS else None


def _summary(row: StationRow) -> StationSummary:
    station = STATIONS[row.id]
    return StationSummary(
        id=station.id,
        name=station.name,
        state=station.state,
        latitude=station.latitude,
        longitude=station.longitude,
        first_year=row.first_year,
        last_year=row.last_year,
    )


def _detail(row: StationRow) -> StationDetail:
    station = STATIONS[row.id]
    return StationDetail(
        **_summary(row).model_dump(),
        source=station.source,
        rating=station.rating,
        note=station.note,
        note_pt=station.note_pt,
        curves=[
            Curve(
                decade=curve.decade,
                first_year=curve.first_year,
                last_year=curve.last_year,
                hours=curve.hours,
                heights_cm=[point.height_cm for point in curve.points],
                percent_above=[round(point.percent_above, 3) for point in curve.points],
            )
            for curve in row.curves
        ],
        years=[
            Year(
                year=year.year,
                mean_m=year.mean_m,
                complete=year.complete,
                usable=year.usable,
                jump_m=year.jump_m,
            )
            for year in row.years
        ],
        events=[
            KnownEvent(
                year=event.year,
                note=event.note,
                note_pt=event.note_pt,
                casts_doubt=event.casts_doubt,
            )
            for event in station.events
        ],
    )
