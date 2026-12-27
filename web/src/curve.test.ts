import { expect, test } from "vitest";
import type { Curve, Year } from "./api";
import {
  anomalies,
  bestDecade,
  doubtfulYears,
  heightAt,
  heightRange,
  percentAt,
  sharedYears,
  swing,
} from "./curve";
import { TEXT } from "./text";

const curve: Curve = {
  decade: 1970,
  first_year: 1970,
  last_year: 1979,
  hours: 100,
  heights_cm: [200, 201, 202, 203, 204],
  percent_above: [100, 100, 60, 10, 0],
};

const year = (value: number, jump: number | null): Year => ({
  year: value,
  mean_m: 2,
  complete: 1,
  usable: true,
  jump_m: jump,
});

test("reads the percentage at a height, and beyond both ends", () => {
  expect(percentAt(curve, 202)).toBe(60);
  expect(percentAt(curve, 150)).toBe(100);
  expect(percentAt(curve, 300)).toBe(0);
});

test("draws only the part of the curve that changes", () => {
  expect(heightRange([curve])).toEqual([201, 204]);
});

test("finds years that affect a comparison, in either order and only once", () => {
  const station = {
    years: [year(1970, 0.1), year(1971, 0.17), year(1990, null), year(2009, 0.12)],
    events: [
      { year: 2009, note: "New instrument", note_pt: "Novo instrumento", casts_doubt: true },
      { year: 1984, note: "Blocked", note_pt: "Obstruído", casts_doubt: false },
    ],
  };
  expect(doubtfulYears(station, 1970, 2000)).toEqual([1971, 2009]);
  expect(doubtfulYears(station, 2000, 1970)).toEqual([1971, 2009]);
  expect(doubtfulYears(station, 1980, 1990)).toEqual([]);
});

test("does not call a rare event never", () => {
  expect(TEXT.en.percent(0.04)).toBe("under 0.1%");
  expect(TEXT.en.percent(0.4)).toBe("0.4%");
  expect(TEXT.en.percent(0)).toBe("0%");
  expect(TEXT.en.percent(39.2)).toBe("39%");
  expect(TEXT.en.percent(99.7)).toBe("over 99%");
});

test("turns the curve around: from a share of time to a height", () => {
  expect(heightAt(curve, 60)).toBe(202);
  expect(heightAt(curve, 50)).toBe(203);
  expect(heightAt(curve, 0)).toBe(204);
});

test("says how many days a year in plain words", () => {
  expect(TEXT.en.days(39)).toBe("about 142 days a year");
  expect(TEXT.en.days(0.3)).toBe("about 1 day a year");
  expect(TEXT.en.days(0.1)).toBe("less than a day a year");
  expect(TEXT.en.days(0)).toBe("never in this record");
});

test("compares two gauges against the years they share", () => {
  const a = [year(2000, null), year(2001, null), year(2002, null)];
  a[2]!.mean_m = 2.3;
  const b = [year(2001, null), year(2002, null)];
  b[0]!.usable = false;
  expect(sharedYears([a, b])).toEqual([2002]);
  const result = anomalies(a, [2000, 2001]);
  expect(result.get(2000)).toBeCloseTo(0);
  expect(result.get(2002)).toBeCloseTo(30);
});

test("writes signs clearly", () => {
  expect([TEXT.en.change(7.2), TEXT.en.change(-7.2), TEXT.en.change(-0.2)]).toEqual(["+7 cm", "\u22127 cm", "0 cm"]);
});

test("measures the swing from the middle of the curve", () => {
  expect(swing({ ...curve, percent_above: [99, 90, 50, 10, 1] })).toEqual({
    low: -2,
    lowish: -1,
    highish: 1,
    high: 2,
  });
});

test("picks the best-covered decade, and the later one when they tie", () => {
  const decades = [1960, 1980, 1990].map((decade, i) => ({ ...curve, decade, hours: [90, 90, 50][i]! }));
  expect(bestDecade(decades).decade).toBe(1980);
});

test("writes numbers the Brazilian way in Portuguese", () => {
  expect(TEXT.pt.metres(185)).toBe("1,85 m");
  expect(TEXT.pt.percent(0.4)).toBe("0,4%");
  expect(TEXT.pt.percent(0.04)).toBe("menos de 0,1%");
  expect(TEXT.pt.days(39)).toBe("cerca de 142 dias por ano");
  expect(TEXT.en.metres(185)).toBe("1.85 m");
});
