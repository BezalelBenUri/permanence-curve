import { useState } from "react";
import type { StationDetail } from "./api";
import { comparable, distanceKm, sharedYears } from "./curve";
import { GaugeChart } from "./GaugeChart";
import { useLanguage, useText } from "./text";

/** Is a change real, or is it the gauge? Put another gauge beside it and see. */
export function GaugeView({ gauge, gauges }: { gauge: StationDetail; gauges: StationDetail[] }) {
  const t = useText();
  const language = useLanguage();
  const others = comparable(gauge, gauges);
  const [otherId, setOther] = useState(others[0]?.id ?? "");
  const other = others.find((item) => item.id === otherId) ?? null;
  const jumps = gauge.years.filter((year) => year.jump_m !== null);

  return (
    <div className="split">
      <section className="stage">
        <h1>{t.gaugeTitle(gauge.name)}</h1>
        <p className="hint">
          {other ? t.gaugeLead(other.name) : t.gaugeAlone}
        </p>
        <p className="legend">
          <span><i className="stroke own" /> {gauge.name}</span>
          {other && <span><i className="stroke other" /> {other.name}</span>}
          {jumps.length > 0 && <span><i className="jump-key" /> {t.jump}</span>}
        </p>
        <GaugeChart station={gauge} neighbour={other} />
      </section>
      <aside className="side">
        <div>
          <p className={`rating ${gauge.rating}`}>{gauge.rating === "good" ? t.good : t.withCare}</p>
          <p>{language === "pt" ? gauge.note_pt : gauge.note}</p>
        </div>
        {others.length > 0 && (
          <label>
            {t.compareWith}
            <select value={otherId} onChange={(event) => setOther(event.target.value)}>
              {others.map((item) => (
                <option key={item.id} value={item.id}>
                  {t.away(item.name, Math.round(distanceKm(gauge, item) / 10) * 10)}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="note">
          {t.gaugeNote(other && sharedYears([gauge.years, other.years]).length)}
        </p>
        <p className="note">{t.source(gauge.source, gauge.first_year, gauge.last_year)}</p>
      </aside>
    </div>
  );
}
