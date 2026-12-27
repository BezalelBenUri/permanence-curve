"""The commands you type: permanence-curve download, build, export, serve or check."""

import argparse
import sys
from pathlib import Path

from permanence_curve.build import build_station
from permanence_curve.database import make_engine
from permanence_curve.download import DownloadError, download_station, write_index
from permanence_curve.export import export_results
from permanence_curve.gauge_check import find_jumps, yearly_summary
from permanence_curve.loader import DataFileError, load_hourly
from permanence_curve.stations import ILHA_FISCAL, STATIONS


def run_download(data: Path) -> None:
    """Fetch the files we do not have. One failure does not stop the others."""
    for station in STATIONS.values():

        def show(done: float, name: str = station.name) -> None:
            print(f"\r{name}: downloading {done:.0%}", end="", flush=True)

        try:
            fetched = download_station(station, data, show)
            print(
                f"\r{station.name}: {'downloaded      ' if fetched else 'already here'}"
            )
        except DownloadError as error:
            print(f"\n{error}. Run this again later to retry.", file=sys.stderr)
    index = write_index(STATIONS.values(), data)
    print(f"Which file is which gauge: {index}")


def run_build(data: Path) -> None:
    """Build every station whose file is in the data folder."""
    found = [s for s in STATIONS.values() if (data / s.data_file).is_file()]
    if not found:
        raise DataFileError(
            f"No data files in {data.resolve()}. Run: permanence-curve download"
        )
    engine = make_engine()
    for station in found:
        row = build_station(station, data / station.data_file, engine)
        decades = ", ".join(f"{curve.decade}s" for curve in row.curves)
        print(f"{station.name}: curves saved for the {decades}")


def run_export() -> None:
    """Save the results as files inside the web page, ready to publish."""
    print(f"{export_results(make_engine())} gauges saved in web/public/data")


def run_serve(port: int) -> None:
    """Start the API and the web page."""
    import uvicorn

    from permanence_curve.api import create_app

    print(f"Open http://127.0.0.1:{port} in your browser. Press Ctrl+C to stop.")
    uvicorn.run(create_app(), host="127.0.0.1", port=port, log_level="warning")


def run_check(data: Path, output: Path) -> None:
    """Write the gauge check as a chart and a table."""
    from permanence_curve.plot import plot_gauge_check

    level = load_hourly(data / ILHA_FISCAL.data_file)
    summary = yearly_summary(level)
    jumps = find_jumps(summary)

    output.mkdir(parents=True, exist_ok=True)
    summary.round(4).to_csv(output / "yearly_summary.csv")
    plot_gauge_check(summary, jumps, ILHA_FISCAL, output / "gauge_check.png")

    print("Sudden jumps to investigate:")
    for year, change in jumps["change_m"].items():
        print(f"  {year - 1} to {year}: {change * 100:+.1f} cm")
    if jumps.empty:
        print("  none")
    print(f"Results saved in: {output.resolve()}")


def main() -> int:
    parser = argparse.ArgumentParser(prog="permanence-curve")
    commands = parser.add_subparsers(dest="command", required=True)

    download = commands.add_parser("download", help="fetch missing data files")
    download.add_argument("--data", type=Path, default=Path("data"))

    build = commands.add_parser("build", help="build the curves and save them")
    build.add_argument("--data", type=Path, default=Path("data"))

    commands.add_parser("export", help="save the results for publishing online")

    serve = commands.add_parser("serve", help="start the app")
    serve.add_argument("--port", type=int, default=8000)

    check = commands.add_parser("check", help="save the gauge check as a chart")
    check.add_argument("--data", type=Path, default=Path("data"))
    check.add_argument("--output", type=Path, default=Path("output"))

    args = parser.parse_args()
    try:
        if args.command == "download":
            run_download(args.data)
        elif args.command == "build":
            run_build(args.data)
        elif args.command == "export":
            run_export()
        elif args.command == "serve":
            run_serve(args.port)
        else:
            run_check(args.data, args.output)
    except DataFileError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
