import { useState } from "react";
import type { Curve, StationDetail } from "./api";
import { CurveChart } from "./CurveChart";
import { doubtfulYears, heightAt, percentAt } from "./curve";
import { href } from "./link";
import { useText } from "./text";

const SHARES = [50, 10, 1] as const;

/** One gauge: its curves, a height to test, and two decades to compare. */
export function Explorer({ gauge }: { gauge: StationDetail }) {
  const t = useText();
  const { curves } = gauge;
  const covered = curves.filter((curve) => curve.hours > 50_000);
  const pool = covered.length >= 2 ? covered : curves;
  const [first, setFirst] = useState(pool[0]!.decade);
  const [second, setSecond] = useState(pool[pool.length - 1]!.decade);
  const [heightCm, setHeight] = useState(() => heightAt(pool[0]!, 10));

  const find = (decade: number) => curves.find((curve) => curve.decade === decade)!;
  const comparing = curves.length > 1;
  const chosen = comparing ? [find(first), find(second)] : [find(first)];
  const doubts = comparing ? doubtfulYears(gauge, first, second) : [];

  return (
    <div className="split">
      <section className="stage">
        <h1>{t.curveTitle(gauge.name, t.metres(heightCm))}</h1>
        <p className="hint">{t.curveHint}</p>
        <CurveChart all={curves} chosen={chosen} heightCm={heightCm} onPick={setHeight} />
      </section>
      <aside className="side">
        <Reading series={1} curve={chosen[0]!} curves={curves} heightCm={heightCm} onChange={setFirst} />
        {comparing && <Reading series={2} curve={chosen[1]!} curves={curves} heightCm={heightCm} onChange={setSecond} />}
        <table>
          <caption>{t.tableTitle}</caption>
          <thead>
            <tr>
              <td />
              {chosen.map((curve, i) => <th scope="col" key={i}><i className={`key series-${i + 1}`} />{t.shortDecade(curve.decade)}</th>)}
              {comparing && <th scope="col">{t.tableChange}</th>}
            </tr>
          </thead>
          <tbody>
            {SHARES.map((percent) => {
              const heights = chosen.map((curve) => heightAt(curve, percent));
              return (
                <tr key={percent}>
                  <th scope="row">{t.shares[percent]}</th>
                  {heights.map((cm, i) => <td key={i}>{t.metres(cm)}</td>)}
                  {comparing && <td>{t.change(heights[1]! - heights[0]!)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!comparing && <p className="note">{t.oneDecade}</p>}
        {doubts.length > 0 && (
          <p className="notice">
            <strong>{t.careTitle}</strong> {t.care(doubts)}{" "}
            <a href={href("gauge", gauge.id)}>{t.checkGauge}</a>
          </p>
        )}
      </aside>
    </div>
  );
}

function Reading(props: {
  series: 1 | 2;
  curve: Curve;
  curves: Curve[];
  heightCm: number;
  onChange: (decade: number) => void;
}) {
  const t = useText();
  const percent = percentAt(props.curve, props.heightCm);
  return (
    <div className={`answer series-${props.series}`}>
      {props.curves.length > 1 ? (
        <select
          aria-label={props.series === 1 ? t.firstDecade : t.secondDecade}
          value={props.curve.decade}
          onChange={(event) => props.onChange(Number(event.target.value))}
        >
          {props.curves.map((curve) => <option key={curve.decade} value={curve.decade}>{t.period(curve)}</option>)}
        </select>
      ) : (
        <p className="period">{t.period(props.curve)}</p>
      )}
      <p aria-live="polite"><strong>{t.percent(percent)}</strong> {t.days(percent)}</p>
    </div>
  );
}
