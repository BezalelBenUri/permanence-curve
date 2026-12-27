import { useState } from "react";
import type { StationDetail } from "./api";
import { anomalies, sharedYears } from "./curve";
import { useLanguage, useText } from "./text";
import { useSize } from "./useWidth";

const MARGIN = { top: 12, right: 16, bottom: 30, left: 60 };

interface Props {
  station: StationDetail;
  neighbour: StationDetail | null;
}

/** Yearly averages, with a nearby gauge drawn behind them when there is one. */
export function GaugeChart({ station, neighbour }: Props) {
  const t = useText();
  const language = useLanguage();
  const [box, { width, height }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const baseline = sharedYears([station.years, ...(neighbour ? [neighbour.years] : [])]);
  const own = anomalies(station.years, baseline);
  const other = neighbour ? anomalies(neighbour.years, baseline) : new Map<number, number>();

  const inRecord = ([year]: [number, number]) => year >= station.first_year && year <= station.last_year;
  const all = [...own, ...[...other].filter(inRecord)].map(([, cm]) => cm);
  const low = Math.floor(Math.min(...all) / 5) * 5;
  const high = Math.ceil(Math.max(...all) / 5) * 5;
  // Show this gauge's own years, so a longer neighbour does not squeeze them.
  const first = station.first_year;
  const last = station.last_year;
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  const right = Math.max(width - MARGIN.right, MARGIN.left + 1);
  const bottom = Math.max(height - MARGIN.bottom, MARGIN.top + 1);
  const step = (right - MARGIN.left) / years.length;
  const x = (year: number) => MARGIN.left + (year - first + 0.5) * step;
  const y = (cm: number) => bottom - ((cm - low) / (high - low)) * (bottom - MARGIN.top);

  // Lift the pen at every gap, so missing years are not joined up.
  const line = (values: Map<number, number>) =>
    years
      .filter((year) => values.has(year))
      .map((year, i) => `${i > 0 && values.has(year - 1) ? "L" : "M"}${x(year).toFixed(1)},${y(values.get(year)!).toFixed(1)}`)
      .join("");

  const spacing = high - low > 30 ? 10 : 5;
  const levels: number[] = [];
  for (let cm = Math.ceil(low / spacing) * spacing; cm <= high; cm += spacing) levels.push(cm);
  const labelEvery = years.length <= 25 ? 5 : 10;
  const jumps = station.years.filter((item) => item.jump_m !== null);
  const events = hover === null ? [] : station.events.filter((event) => event.year === hover);
  const jump = jumps.find((item) => item.year === hover);

  return (
    <div ref={box} className="chart gauge-chart">
      <svg width={width} height={height} onPointerLeave={() => setHover(null)}>
        <title>{t.gaugeChart}</title>
        {levels.map((cm) => (
          <g key={cm}>
            <line className={cm === 0 ? "grid zero" : "grid"} x1={MARGIN.left} x2={right} y1={y(cm)} y2={y(cm)} />
            <text x={MARGIN.left - 8} y={y(cm)} dy="0.35em" textAnchor="end">{t.change(cm)}</text>
          </g>
        ))}
        {years.filter((year) => year % labelEvery === 0).map((year) => (
          <text key={year} x={x(year)} y={height - 8} textAnchor="middle">{year}</text>
        ))}
        {hover !== null && <line className="cursor" x1={x(hover)} x2={x(hover)} y1={MARGIN.top} y2={bottom} />}
        <path className="line other" d={line(other)} />
        <path className="line own" d={line(own)} />
        {jumps.map((item) => (
          <circle key={item.year} className="jump" cx={x(item.year)} cy={y(own.get(item.year)!)} r={6} />
        ))}
        {years.map((year) => (
          <rect
            key={year}
            fill="transparent"
            x={x(year) - step / 2}
            y={0}
            width={step}
            height={height}
            onPointerEnter={() => setHover(year)}
          />
        ))}
      </svg>
      {hover !== null && (
        <div
          className="tooltip"
          style={x(hover) > width / 2 ? { right: width - x(hover) + 12 } : { left: x(hover) + 12 }}
        >
          <strong>{hover}</strong>
          <span>{station.name}: {own.has(hover) ? t.change(own.get(hover)!) : t.tooLittle}</span>
          {neighbour && (
            <span>{neighbour.name}: {other.has(hover) ? t.change(other.get(hover)!) : t.tooLittle}</span>
          )}
          {jump && <span>{t.fromYearBefore(t.change(jump.jump_m! * 100))}</span>}
          {events.map((event) => <span key={event.note}>{language === "pt" ? event.note_pt : event.note}</span>)}
        </div>
      )}
    </div>
  );
}
