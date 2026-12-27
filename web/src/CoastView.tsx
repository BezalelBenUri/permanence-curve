import type { CSSProperties } from "react";
import type { StationDetail } from "./api";
import { bestDecade, doubtfulYears, heightAt, swing } from "./curve";
import { href } from "./link";
import { HEAD, rowHeight, rowY } from "./rows";
import { useText } from "./text";
import { useMedia, useSize } from "./useWidth";

interface Props {
  gauges: StationDetail[];
  hovered: string | null;
  onHover: (id: string | null) => void;
}

/** One row per gauge. An arrow joins each name on the map to its bar. */
export function CoastView({ gauges, hovered, onHover }: Props) {
  const t = useText();
  const [box, { width, height }] = useSize<HTMLDivElement>();
  const rows = gauges.map((gauge) => ({ gauge, ...swing(bestDecade(gauge.curves)) }));
  const byHigh = [...rows].sort((a, b) => a.high - b.high);
  const calm = byHigh[0]!;
  const wild = byHigh[byHigh.length - 1]!;

  const reach = Math.ceil(Math.max(...rows.flatMap((row) => [row.high, -row.low])) / 10) * 10;
  const narrow = width < 760;
  const noMap = useMedia("(max-width: 1140px)"); // Same width as in styles.css.
  const named = noMap && !narrow; // Room for the names beside the bars.
  const start = narrow ? 28 : named ? 170 : 60; // Leaves room for the name or the arrow.
  const end = width - (narrow ? 20 : 330);
  const x = (cm: number) => start + ((cm + reach) / (2 * reach)) * (end - start - 58);
  const head = narrow ? 236 : HEAD; // On phones the title needs more lines.
  const step = rowHeight(height, gauges.length, head);
  const bottom = height - 42;

  return (
    <div className="coast" ref={box}>
      <div className="coast-title">
        <h1>{t.coastTitle}</h1>
        <p>{t.coastLead(wild.gauge.name, wild.high, calm.gauge.name, calm.high)}</p>
        <p className="coast-key">
          <span><i className="often" /> {t.keyOften}</span>
          <span><i className="rare" /> {t.keyRare}</span>
          <span><i className="dot-key" /> {t.keyDot}</span>
        </p>
      </div>
      {!narrow && <h2 className="column-title">{t.shiftTitle}</h2>}
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={t.coastChart}>
          <line className="grid zero" x1={x(0)} x2={x(0)} y1={head - 4} y2={bottom} />
          <text x={x(0)} y={height - 22} textAnchor="middle">{t.usual}</text>
          <text x={start} y={height - 22}>{t.lower}</text>
          <text x={x(reach)} y={height - 22} textAnchor="end">{t.higher}</text>
          {rows.map((row, i) => {
            const y = rowY(height, gauges.length, i, head);
            const from = x(row.lowish) - x(0);
            const to = x(row.highish) - x(0);
            const motion = { "--from": `${from}px`, "--to": `${to}px`, "--order": i, transformOrigin: `${x(0)}px ${y}px` };
            return (
              <g key={row.gauge.id} className={row.gauge.id === hovered ? "row hovered" : "row"} style={motion as CSSProperties}>
                <line className="row-line" x1={0} x2={width} y1={y + step / 2} y2={y + step / 2} />
                {!narrow && (
                  <g className="pointer">
                    <line x1={named ? 124 : 0} x2={x(row.low) - 12} y1={y} y2={y} />
                    <path d={`M${x(row.low) - 14},${y - 5}l8,5l-8,5z`} />
                  </g>
                )}
                <g className="grow">
                  <rect className="swing-rare" x={x(row.low)} width={x(row.high) - x(row.low)} y={y - 4} height={8} rx={4} />
                  <rect className="swing-often" x={x(row.lowish)} width={to - from} y={y - 11} height={22} rx={3} />
                </g>
                <circle className="float" cx={x(0)} cy={y} r={6} />
                <text className="value" x={x(row.high) + 9} y={y} dy="0.35em">{t.change(row.high)}</text>
                {narrow && <text className="row-name" x={16} y={y - 18}>{row.gauge.name}</text>}
                {named && <text className="row-name" x={28} y={y} dy="0.35em">{row.gauge.name}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {gauges.map((gauge, i) => (
        <a
          key={gauge.id}
          className="coast-row"
          href={href("curve", gauge.id)}
          style={{ top: rowY(height, gauges.length, i, head) - step / 2, height: step }}
          aria-label={t.openCurve(gauge.name)}
          onPointerEnter={() => onHover(gauge.id)}
          onPointerLeave={() => onHover(null)}
        >
          {!narrow && <Shift gauge={gauge} height={step} />}
        </a>
      ))}
    </div>
  );
}

/** A small line of the usual level, decade by decade, with the total change in words. */
function Shift({ gauge, height }: { gauge: StationDetail; height: number }) {
  const t = useText();
  const { curves } = gauge;
  const first = curves[0]!;
  const last = curves[curves.length - 1]!;
  if (first === last)
    return <span className="shift"><span className="shift-text">{t.onlyDecade(first.decade)}</span></span>;

  const levels = curves.map((curve) => heightAt(curve, 50));
  const change = levels[levels.length - 1]! - levels[0]!;
  const doubt = doubtfulYears(gauge, first.decade, last.decade).length > 0;
  const tall = Math.min(height - 14, 48);
  const middle = (Math.min(...levels) + Math.max(...levels)) / 2;
  // One scale for every gauge: 24 cm fills the height.
  const point = (level: number, i: number) => [6 + i * 16, tall / 2 - ((level - middle) / 24) * (tall - 10)] as const;

  return (
    <span className="shift">
      <svg width={92} height={tall} aria-hidden="true" className={doubt ? "doubt" : ""}>
        <polyline points={levels.map((level, i) => point(level, i).join(",")).join(" ")} />
        {levels.map((level, i) => {
          const [cx, cy] = point(level, i);
          return <circle key={i} cx={cx} cy={cy} r={3} />;
        })}
      </svg>
      <span className="shift-text">
        <strong>{t.change(change)}</strong> {t.fromTo(first.decade, last.decade)}
        {doubt && <em>{t.shiftDoubt}</em>}
      </span>
    </span>
  );
}
