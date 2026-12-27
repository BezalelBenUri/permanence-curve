import type { Curve, StationDetail, Year } from "./api";

/** Percentage of time the sea was above this height, in this decade. */
export function percentAt(curve: Curve, heightCm: number): number {
  const first = curve.heights_cm[0] ?? 0;
  if (heightCm < first) return 100;
  return curve.percent_above[heightCm - first] ?? 0;
}

/** Heights worth drawing: from "always above" to "never above" in these curves. */
export function heightRange(curves: Curve[]): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const curve of curves) {
    curve.heights_cm.forEach((height, i) => {
      const percent = curve.percent_above[i]!;
      if (percent < 100) low = Math.min(low, height - 1);
      if (percent > 0) high = Math.max(high, height + 1);
    });
  }
  return [low, high];
}

/** Years that could spoil a comparison of these two decades. */
export function doubtfulYears(
  station: Pick<StationDetail, "years" | "events">,
  a: number,
  b: number,
): number[] {
  const [start, end] = [Math.min(a, b), Math.max(a, b) + 9];
  const doubtful = [
    ...station.years.filter((y) => y.jump_m !== null).map((y) => y.year),
    ...station.events.filter((event) => event.casts_doubt).map((event) => event.year),
  ];
  // A change in the very first year happened before the period began.
  return [...new Set(doubtful)].filter((y) => y > start && y <= end).sort((p, q) => p - q);
}

/** The height the sea stayed above for this share of the time, to the nearest cm. */
export function heightAt(curve: Curve, percent: number): number {
  const index = curve.percent_above.findIndex((value) => value <= percent);
  return curve.heights_cm[index === -1 ? curve.heights_cm.length - 1 : index]!;
}

/** Yearly averages in cm above or below the average of the chosen years. */
export function anomalies(years: Year[], baseline: number[]): Map<number, number> {
  const usable = new Map(years.filter((y) => y.usable).map((y) => [y.year, y.mean_m! * 100]));
  const shared = baseline.filter((year) => usable.has(year));
  const average = shared.reduce((sum, year) => sum + usable.get(year)!, 0) / shared.length;
  return new Map([...usable].map(([year, cm]) => [year, cm - average]));
}

/** Years when every one of these stations has enough data. */
export function sharedYears(stations: Year[][]): number[] {
  const [first = [], ...rest] = stations.map((years) =>
    years.filter((y) => y.usable).map((y) => y.year),
  );
  return first.filter((year) => rest.every((years) => years.includes(year)));
}

/** The best-covered decade. When two are equal, the later one. */
export function bestDecade(curves: Curve[]): Curve {
  return curves.reduce((best, curve) => (curve.hours >= best.hours ? curve : best));
}

/** How far the sea goes above and below its usual level, in cm. "Usual" is the middle. */
export function swing(curve: Curve) {
  const middle = heightAt(curve, 50);
  const from = (percent: number) => heightAt(curve, percent) - middle;
  return { low: from(99), lowish: from(90), highish: from(10), high: from(1) };
}

/** Distance between two gauges in kilometres. */
export function distanceKm(a: StationDetail, b: StationDetail): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Other gauges that share at least three good years with this one, nearest first. */
export function comparable(gauge: StationDetail, all: StationDetail[]): StationDetail[] {
  return all
    .filter((other) => other.id !== gauge.id && sharedYears([gauge.years, other.years]).length >= 3)
    .sort((a, b) => distanceKm(gauge, a) - distanceKm(gauge, b));
}
