"""The gauge catalogue: which gauges we use, and what the data centre says about each.

To add a gauge, add one entry here. Nothing else in the code changes.

A gauge is listed when one series, measured from one zero, gives at least one decade
with two full years of filtered data. Records we left out, and why:

- Macaé: its yearly average climbs about 25 cm in seven years, which looks like drift.
- Ponta da Madeira: "under investigation" by the data centre.
- Salvador after 2018: not fully checked yet, and the level falls almost 20 cm between
  2022 and 2026, which looks like a gauge problem.
- Older series at Rio, Salvador and Fortaleza: their zeros are not linked to the newer
  ones, so the two cannot be joined.
"""

from dataclasses import dataclass
from typing import Literal

DATA_CENTRE = "https://uhslc.soest.hawaii.edu/data/csv/rqds/atlantic/hourly"

NOTES = "https://uhslc.soest.hawaii.edu/rqds/metadata_yaml"


@dataclass(frozen=True)
class Event:
    year: int
    note: str
    note_pt: str
    casts_doubt: bool = False  # Warn about comparisons that cross this year.


@dataclass(frozen=True)
class Station:
    id: str
    name: str
    state: str
    latitude: float
    longitude: float
    code: str  # The data centre's number for this series.
    rating: Literal["good", "care"]  # Our reading of the data centre's notes.
    note: str
    note_pt: str
    events: tuple[Event, ...] = ()

    @property
    def data_file(self) -> str:
        """Our name for the file: the place, then the data centre's number."""
        return f"{self.id}_{self.code}.csv"

    @property
    def original_file(self) -> str:
        """The data centre's own name for the file."""
        return f"h{self.code}.csv"

    @property
    def data_url(self) -> str:
        return f"{DATA_CENTRE}/{self.original_file}"

    @property
    def notes_url(self) -> str:
        """The data centre's page of notes, which names the place."""
        return f"{NOTES}/{self.code.upper()}meta.yaml"

    @property
    def source(self) -> str:
        return f"UHSLC Research Quality, station {self.code.upper()}"


# North to south. The notes come from
# https://uhslc.soest.hawaii.edu/rqds/metadata_yaml/
CATALOGUE = (
    Station(
        id="belem",
        name="Belém",
        state="Pará",
        latitude=-1.4500,
        longitude=-48.5000,
        code="229a",
        rating="good",
        note="The zero is tied to a tide staff. This is a shallow river port, so river "
        "water also moves the level.",
        note_pt="O zero está ligado a uma régua de maré. É um porto fluvial raso, por isso a "
        "água do rio também altera o nível.",
    ),
    Station(
        id="fortaleza",
        name="Fortaleza",
        state="Ceará",
        latitude=-3.7144,
        longitude=-38.4767,
        code="283c",
        rating="good",
        note="The zero is tied to marks on land. There are long gaps after 2019.",
        note_pt="O zero está ligado a marcos em terra. Há grandes lacunas depois de 2019.",
    ),
    Station(
        id="recife",
        name="Recife",
        state="Pernambuco",
        latitude=-8.0500,
        longitude=-34.8667,
        code="712a",
        rating="good",
        note="The zero is tied to a tide staff. The data centre found and corrected "
        "several short shifts.",
        note_pt="O zero está ligado a uma régua de maré. O centro de dados encontrou e "
        "corrigiu vários deslocamentos curtos.",
    ),
    Station(
        id="salvador",
        name="Salvador",
        state="Bahia",
        latitude=-12.9739,
        longitude=-38.5172,
        code="708b",
        rating="good",
        note="The zero is tied to marks on land. The main sensor changed in 2007 and "
        "2008.",
        note_pt="O zero está ligado a marcos em terra. O sensor principal mudou em 2007 e "
        "em 2008.",
        events=(
            Event(2007, "Main sensor changed", "Troca do sensor principal"),
            Event(2008, "Main sensor changed", "Troca do sensor principal"),
        ),
    ),
    Station(
        id="ilha-fiscal",
        name="Ilha Fiscal",
        state="Rio de Janeiro",
        latitude=-22.8967,
        longitude=-43.1650,
        code="280a",
        rating="care",
        note="The data centre reports a fast rise of about 1.8 cm a year from 1965 to "
        "1983, a blocked gauge in 1984 and a new instrument from 2009.",
        note_pt="O centro de dados relata uma subida rápida, de cerca de 1,8 cm por ano, de "
        "1965 a 1983, um marégrafo obstruído em 1984 e um novo instrumento a partir de "
        "2009.",
        events=(
            Event(
                1984,
                "Gauge well blocked, July to September",
                "Poço do marégrafo obstruído, julho a setembro",
            ),
            Event(2009, "New instrument", "Novo instrumento", casts_doubt=True),
        ),
    ),
    Station(
        id="cananeia",
        name="Cananéia",
        state="São Paulo",
        latitude=-25.0167,
        longitude=-47.9250,
        code="281a",
        rating="good",
        note="The data centre rates this record as high quality, with no obvious shifts "
        "in the zero.",
        note_pt="O centro de dados considera este registro de alta qualidade, sem "
        "deslocamentos evidentes do zero.",
    ),
    Station(
        id="imbituba",
        name="Imbituba",
        state="Santa Catarina",
        latitude=-28.2300,
        longitude=-48.6500,
        code="718a",
        rating="care",
        note="Brazil's national height datum is defined here. The data centre moved the "
        "readings before March 2002 by 1 m, as a temporary fix.",
        note_pt="Aqui é definido o datum altimétrico nacional do Brasil. O centro de dados "
        "deslocou em 1 m as leituras anteriores a março de 2002, como correção provisória.",
        events=(
            Event(
                2002,
                "Readings before March moved by 1 m",
                "Leituras anteriores a março deslocadas em 1 m",
                casts_doubt=True,
            ),
        ),
    ),
    Station(
        id="rio-grande",
        name="Rio Grande",
        state="Rio Grande do Sul",
        latitude=-32.1000,
        longitude=-52.1033,
        code="714a",
        rating="care",
        note="The record has long gaps, and the data centre says to use the 1981 part "
        "with care. Weather moves the level strongly here, and the tide is small.",
        note_pt="O registro tem grandes lacunas, e o centro de dados recomenda cautela com "
        "a parte de 1981. Aqui o tempo altera muito o nível, e a maré é pequena.",
    ),
)

STATIONS = {station.id: station for station in CATALOGUE}
ILHA_FISCAL = STATIONS["ilha-fiscal"]
