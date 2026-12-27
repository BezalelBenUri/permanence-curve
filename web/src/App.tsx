import { useEffect, useState } from "react";
import { getGauges, type StationDetail } from "./api";
import { CoastView } from "./CoastView";
import { Explorer } from "./Explorer";
import { GaugeView } from "./GaugeView";
import { Guide } from "./Guide";
import { href, usePlace, VIEWS } from "./link";
import { StationPicker } from "./StationPicker";
import { LanguageContext, rememberLanguage, startingLanguage, TEXT, type Language } from "./text";

const DEFAULT_GAUGE = "cananeia";

export function App() {
  const [gauges, setGauges] = useState<StationDetail[] | null>(null);
  const [problem, setProblem] = useState<"empty" | Error | null>(null);
  const [language, setLanguage] = useState<Language>(startingLanguage);
  const [hovered, setHovered] = useState<string | null>(null);
  const [moving, setMoving] = useState(true);
  const place = usePlace();

  useEffect(() => {
    const request = new AbortController();
    getGauges(request.signal)
      .then((all) => {
        const usable = all.filter((gauge) => gauge.curves.length > 0);
        if (usable.length === 0) setProblem("empty");
        else setGauges(usable);
      })
      .catch((error: Error) => request.signal.aborted || setProblem(error));
    return () => request.abort();
  }, []);

  useEffect(() => rememberLanguage(language), [language]);

  const t = TEXT[language];
  if (problem)
    return <p className="message" role="alert">{problem === "empty" ? t.empty : t.failed(problem.message)}</p>;
  if (!gauges) return <p className="message">{t.loading}</p>;

  const gauge =
    gauges.find((item) => item.id === place.gauge) ?? gauges.find((item) => item.id === DEFAULT_GAUGE) ?? gauges[0]!;
  const needsGauge = place.view === "curve" || place.view === "gauge";
  const shown = { view: place.view, gauge: needsGauge ? gauge.id : null };

  return (
    <LanguageContext value={language}>
    <div className={moving ? "app" : "app still"}>
      <header className="bar">
        <a className="brand" href={href("coast", null)}>{t.title}</a>
        <nav aria-label={t.viewsLabel}>
          {VIEWS.map((view) => (
            <a
              key={view}
              href={href(view, view === "curve" || view === "gauge" ? gauge.id : null)}
              aria-current={view === place.view ? "page" : undefined}
            >
              {t.views[view]}
            </a>
          ))}
        </nav>
        {needsGauge && (
          <select
            className="gauge-select"
            aria-label={t.gaugeLabel}
            value={gauge.id}
            onChange={(event) => (window.location.hash = href(place.view, event.target.value))}
          >
            {gauges.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        )}
        <div className="tools">
          <button onClick={() => setMoving(!moving)}>{moving ? t.pause : t.play}</button>
          <div className="languages" role="group" aria-label="Language / Idioma">
            <button aria-pressed={language === "en"} lang="en" onClick={() => setLanguage("en")}>English</button>
            <button aria-pressed={language === "pt"} lang="pt" onClick={() => setLanguage("pt")}>Português</button>
          </div>
        </div>
      </header>
      <StationPicker gauges={gauges} place={shown} hovered={hovered} onHover={setHovered} />
      <main key={`${place.view}-${needsGauge ? gauge.id : ""}`}>
        {place.view === "coast" && <CoastView gauges={gauges} hovered={hovered} onHover={setHovered} />}
        {place.view === "curve" && <Explorer key={gauge.id} gauge={gauge} />}
        {place.view === "gauge" && <GaugeView key={gauge.id} gauge={gauge} gauges={gauges} />}
        {place.view === "method" && <Guide />}
      </main>
    </div>
    </LanguageContext>
  );
}
