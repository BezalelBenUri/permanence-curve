import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Curve } from "./api";
import { heightRange, percentAt } from "./curve";
import { useText } from "./text";
import { useSize } from "./useWidth";

const STAFF = 48;
const MARGIN = { top: 10, right: 18, bottom: 48, left: STAFF + 24 };

const WAVE = 80;

/** A gentle wave line, one wave wider than the chart so that it can slide. */
function ripple(width: number, y: number): string {
  const waves = Math.ceil(width / WAVE) + 1;
  return `M${-WAVE},${y}` + `q${WAVE / 4},-5 ${WAVE / 2},0t${WAVE / 2},0`.repeat(waves);
}

interface Props {
  all: Curve[];
  chosen: Curve[];
  heightCm: number;
  onPick: (heightCm: number) => void;
}

/** The curves, drawn beside a tide staff. The staff is the control: drag the water. */
export function CurveChart({ all, chosen, heightCm, onPick }: Props) {
  const t = useText();
  const [dragged, setDragged] = useState(false); // The big cue goes once they have got it.
  const [box, { width, height }] = useSize<HTMLDivElement>();
  const [lowest, highest] = heightRange(all);
  const low = Math.floor(lowest / 10) * 10;
  const high = Math.ceil(highest / 10) * 10;

  const right = Math.max(width - MARGIN.right, MARGIN.left + 1);
  const bottom = Math.max(height - MARGIN.bottom, MARGIN.top + 1);
  const x = (percent: number) => MARGIN.left + (percent / 100) * (right - MARGIN.left);
  const y = (cm: number) => bottom - ((cm - low) / (high - low)) * (bottom - MARGIN.top);
  const clamp = (cm: number) => Math.min(high, Math.max(low, cm));
  const water = y(clamp(heightCm));

  // The cue sits low on the left, where the curves never go.
  const cueY = Math.min(water + Math.max(64, (bottom - water) * 0.6), bottom - 34);

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    setDragged(true);
    const top = event.currentTarget.getBoundingClientRect().top;
    const share = (bottom - (event.clientY - top)) / (bottom - MARGIN.top);
    onPick(clamp(Math.round(low + share * (high - low))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    setDragged(true);
    onPick(clamp(heightCm + step));
  };
  const path = (curve: Curve) => {
    const points: string[] = [];
    for (let cm = low; cm <= high; cm++) points.push(`${x(percentAt(curve, cm)).toFixed(1)},${y(cm).toFixed(1)}`);
    return `M${points.join("L")}`;
  };

  const blocks: number[] = [];
  for (let cm = low; cm < high; cm += 10) blocks.push(cm);
  const blockHeight = (bottom - MARGIN.top) / blocks.length;
  const numberEvery = blockHeight >= 17 ? 10 : 20;

  // Put the left reading on the left and the right one on the right, inside the chart.
  const spots = chosen.map((curve) => x(percentAt(curve, heightCm)));
  const onLeft = (i: number) => spots.length === 2 && (spots[i]! < spots[1 - i]! || (spots[0] === spots[1] && i === 0));

  return (
    <div ref={box} className="chart curve-chart">
      <svg
        width={width}
        height={height}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pick(event);
        }}
        onPointerMove={(event) => event.buttons > 0 && pick(event)}
      >
        <title>{t.curveChart(chosen.map((curve) => t.decade(curve.decade)))}</title>
        <rect className="water" x={0} y={water} width={right} height={bottom - water} />
        <clipPath id="under-water"><rect x={0} y={water} width={right} height={Math.max(0, bottom - water)} /></clipPath>
        <g clipPath="url(#under-water)">
          <path className="ripple" d={ripple(right, water + 9)} />
          <path className="ripple slow" d={ripple(right, water + 19)} />
        </g>
        {[0, 25, 50, 75, 100].map((percent) => (
          <g key={percent}>
            <line className="grid" x1={x(percent)} x2={x(percent)} y1={MARGIN.top} y2={bottom} />
            <text x={x(percent)} y={bottom + 19} textAnchor={percent === 100 ? "end" : "middle"}>{percent}%</text>
          </g>
        ))}
        <text x={(MARGIN.left + right) / 2} y={height - 6} textAnchor="middle">
          {t.axisShare}
        </text>
        {all.filter((curve) => !chosen.includes(curve)).map((curve) => (
          <path key={curve.decade} className="curve other" d={path(curve)} />
        ))}
        {chosen.map((curve, i) => <path key={`${i}-${curve.decade}`} pathLength={1} className={`curve series-${i + 1}`} d={path(curve)} />)}
        <line className="surface" x1={0} x2={right} y1={water} y2={water} />
        {chosen.map((curve, i) => {
          const crampedLeft = onLeft(i) && spots[i]! < MARGIN.left + 56;
          const crampedRight = !onLeft(i) && spots[i]! > right - 56;
          const left = (onLeft(i) && !crampedLeft) || crampedRight;
          const below = (crampedLeft || crampedRight) && chosen.length === 2 && water < bottom - 30;
          return (
            <g key={i}>
              <circle className={`dot series-${i + 1}`} cx={spots[i]} cy={water} r={7} />
              <text className="reading" x={spots[i]! + (left ? -10 : 10)} y={water + (below ? 25 : -11)} textAnchor={left ? "end" : "start"}>
                {t.percent(percentAt(curve, heightCm))}
              </text>
            </g>
          );
        })}
        <g
          className="staff"
          role="slider"
          tabIndex={0}
          aria-label={t.staffLabel}
          aria-orientation="vertical"
          aria-valuemin={low / 100}
          aria-valuemax={high / 100}
          aria-valuenow={heightCm / 100}
          aria-valuetext={t.metres(heightCm)}
          onKeyDown={onKeyDown}
        >
          <rect className="staff-board" x={1} y={MARGIN.top} width={STAFF - 1} height={bottom - MARGIN.top} />
          {blocks.map((cm) => (
            <g key={cm}>
              <rect className="staff-mark" x={1} y={y(cm + 5)} width={12} height={blockHeight / 2} />
              {cm % numberEvery === 0 && (
                <text className="staff-number" x={STAFF - 6} y={y(cm)} dy={-3} textAnchor="end">{t.staff(cm)}</text>
              )}
            </g>
          ))}
          {!dragged && <path className="track" d={`M${STAFF + 13},${water + 20}V${cueY}`} />}
          <g className="handle" transform={`translate(${STAFF - 3} ${water})`}>
            <path d="M0,0l11,-15h15a4,4 0 0 1 4,4v22a4,4 0 0 1 -4,4h-15z" />
            <path className="grip" d="M15,-3l5,-6l5,6M15,3l5,6l5,-6" />
          </g>
        </g>
      </svg>
      {!dragged && width > 0 && (
        <p className="drag-cue" style={{ top: cueY, left: STAFF + 8 }} aria-hidden="true">
          <svg width="16" height="26" viewBox="0 0 16 26"><path d="M8,25V1M2,7l6,-6l6,6M2,19l6,6l6,-6" /></svg>
          {t.drag}
        </p>
      )}
    </div>
  );
}
