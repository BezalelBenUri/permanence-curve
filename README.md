# Permanence curve

How often does the sea stay above a given height, and has that changed across the decades?

This app takes the permanence curve proposed by Claudio Freitas Neves (2005) and applies
it to hourly records from eight tide gauges, from Belém to Rio Grande.

| View | Question it answers |
|---|---|
| Whole coast | Where does the sea swing most, and has its usual level moved? |
| Compare decades | At one gauge, how often was the sea above a height, then and later? |
| Check the gauge | Did the sea change, or the gauge? |
| How it works | The problem, the method and the limits |

## Start the app

On Windows, double-click `start.bat`. Or do it by hand in Command Prompt:

```
python -m venv .venv
.venv\Scripts\activate
pip install -e ".[dev]"
permanence-curve download
permanence-curve build
permanence-curve serve
```

Then open http://127.0.0.1:8000. The API can be tried at http://127.0.0.1:8000/docs.

Each data file is named after its gauge and the data centre's number, such as
`belem_229a.csv`. The list in `data/gauges.csv` gives the place, the download link and the
data centre's notes for every file.

The data files are not in git. `permanence-curve download` fetches any that are missing,
and `start.bat` does this for you. A fresh copy from git also needs the web page built
once (see below).

## How it works

```
download -> check -> remove tide -> curves -> database -> API -> web page
```

| Part | File | Job |
|---|---|---|
| Download | `src/permanence_curve/download.py` | Fetch missing data files |
| Load | `loader.py` | Read the file and refuse it if something is wrong |
| Stations | `stations.py` | The gauge catalogue. Add a gauge here and the whole app picks it up |
| Check | `gauge_check.py` | Yearly averages and sudden jumps |
| Filter | `tide_filter.py` | Remove the daily tide |
| Curves | `curves.py` | One permanence curve per decade |
| Store | `build.py`, `database.py` | Run the steps and save the results |
| Serve | `api.py` | FastAPI endpoints, for use on your computer |
| Publish | `export.py` | Save the results as files for the public site |
| Show | `web/src` | React page |

## Work on the code

```
pytest
ruff check .
```

The web page needs Node.js 22 or newer. Run these in the `web` folder:

```
npm install
npm run dev      (live page, with "permanence-curve serve" also running)
npm test
npm run build
```

All the words on the page are in `web/src/text.tsx` and `web/src/Guide.tsx`, in English and
Portuguese. Add `?lang=pt` to the address to open the page in Portuguese.

## Publish it for free

The results never change by themselves, so the public site needs no server or database. It
is only the web page plus the result files in `web/public/data`.

1. If the data or the method changed, run `permanence-curve build`, then
   `permanence-curve export`.
2. Push the project to GitHub.
3. In Vercel, import the repository and set **Root Directory** to `web`. Keep the other
   settings.

`web/vercel.json` points the API addresses at the result files, so the page works the same
way online and on your computer.

## Use PostgreSQL

SQLite is the default because it needs no installation. To use PostgreSQL:

```
pip install -e ".[postgres]"
set PERMANENCE_DATABASE_URL=postgresql+psycopg://user:password@localhost/permanence
permanence-curve build
```

## Limits

- The records cover different years, from 1954 to 2024, so the whole-coast view mixes periods.
- Fortaleza, Imbituba and Rio Grande have only one decade with enough data.
- Doubtful changes in a gauge are shown and never corrected.
- Sea level is measured relative to the land. If the land sinks, the sea appears to rise.
- Gauges are far apart, so some differences between them are real.
- The 10 cm jump limit and the 75% completeness limit are working choices.
- The filter uses the length and limits given by Kalil and Neves, but a fixed list of
  tides. Its weights are close to theirs, not identical.
- Heights are measured from the gauge's own zero. Not for navigation or design use.

## Sources

- Neves, C. F. (2005). O nível médio do mar: uma realidade física ou um critério de
  engenharia? *Vetor*, 15(2). https://periodicos.furg.br/vetor/article/view/185
- Kalil, A. F. D., Neves, C. F. Considerações sobre comportamento do nível médio do mar
  no Rio de Janeiro. XIII Simpósio Brasileiro de Recursos Hídricos.
  https://files.abrhidro.org.br/Eventos/Trabalhos/149/ABRH240.pdf
- Thompson, R. O. R. Y. (1983). Low-pass filters to suppress inertial and tidal
  frequencies. *Journal of Physical Oceanography*, 13.
- Caldwell, P. C., Merrifield, M. A., Thompson, P. R. (2015). Sea level measured by tide
  gauges from global oceans: the Joint Archive for Sea Level holdings, Version 5.5.
  NOAA NCEI. https://doi.org/10.7289/V5V40S7W
