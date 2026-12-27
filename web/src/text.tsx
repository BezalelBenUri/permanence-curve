/** Every word on the page, in both languages. TypeScript makes sure neither misses one. */
import { createContext, useContext, type ReactNode } from "react";
import type { Curve } from "./api";

export type Language = "en" | "pt";

const minus = "\u2212";

function numbers(language: Language) {
  const locale = language === "pt" ? "pt-BR" : "en-GB";
  const fixed = (value: number, digits: number) =>
    value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return {
    /** 185 -> "1.85 m" or "1,85 m" */
    metres: (cm: number) => `${fixed(cm / 100, 2)} m`,
    staff: (cm: number) => fixed(cm / 100, 1),
    /** 7.2 -> "+7 cm" */
    change: (cm: number) => {
      const rounded = Math.round(cm);
      return rounded === 0 ? "0 cm" : `${rounded > 0 ? "+" : minus}${Math.abs(rounded)} cm`;
    },
    /** Never rounds a rare event down to "never". */
    percent: (percent: number, under: string, over: string) => {
      if (percent === 0) return "0%";
      if (percent < 0.1) return `${under} ${fixed(0.1, 1)}%`;
      if (percent < 1) return `${fixed(percent, 1)}%`;
      if (percent > 99 && percent < 100) return `${over} 99%`;
      return `${Math.round(percent)}%`;
    },
  };
}

const list = (years: number[], and: string) =>
  years.length < 2 ? years.join("") : `${years.slice(0, -1).join(", ")} ${and} ${years[years.length - 1]}`;

const isWhole = (curve: Curve) =>
  curve.first_year === curve.decade && curve.last_year === curve.decade + 9;

const en = {
  ...numbers("en"),
  percent: (value: number) => numbers("en").percent(value, "under", "over"),
  days: (percent: number) => {
    const days = percent * 3.6525;
    if (percent === 0) return "never in this record";
    if (days < 1) return "less than a day a year";
    return `about ${Math.round(days)} ${Math.round(days) === 1 ? "day" : "days"} a year`;
  },
  decade: (decade: number) => `${decade}s`,
  shortDecade: (decade: number) => `${decade}s`,
  period: (curve: Curve) =>
    `${curve.decade}s${isWhole(curve) ? "" : ` (${curve.first_year} to ${curve.last_year})`}`,

  title: "Permanence curve",
  views: { coast: "Whole coast", curve: "Compare decades", gauge: "Check the gauge", method: "How it works" },
  viewsLabel: "Views",
  gaugeLabel: "Tide gauge",
  mapLabel: "Tide gauges, north to south",
  pause: "Pause motion",
  play: "Play motion",
  loading: "Loading the gauges…",
  empty: "There is no data yet. Close the app and run start.bat again.",
  failed: (why: string) => `Could not load the gauges. ${why}`,

  coastTitle: "How far does the sea move from its usual level?",
  coastLead: (wild: string, most: number, calm: string, least: number): ReactNode => (
    <>
      Wind, storms and currents move the sea for days at a time. At {wild} it is{" "}
      <strong>{most} cm</strong> or more above usual about 4 days a year. At {calm}, only{" "}
      <strong>{least} cm</strong>.
    </>
  ),
  keyOften: "8 days in 10",
  keyRare: "all but the rarest days",
  keyDot: "sweeps the usual range",
  coastChart: "How far the sea moves at each gauge. Each row links to its curve.",
  usual: "usual level",
  lower: "← lower",
  higher: "higher →",
  shiftTitle: "Has the usual level changed over the years?",
  onlyDecade: (decade: number) => `Can’t tell: only the ${decade}s have enough data`,
  fromTo: (a: number, b: number) => `${a}s to ${b}s`,
  shiftDoubt: "gauge may have shifted",
  openCurve: (name: string) => `${name}: open its curve`,

  curveTitle: (name: string, height: string) => `${name}: how often was the sea above ${height}?`,
  curveHint: "Drag the water to test any height. The daily tide is already removed.",
  drag: "Drag the water up or down",
  staffLabel: "Height on the tide staff",
  curveChart: (decades: string[]) => `Permanence curve for the ${decades.join(" and the ")}`,
  axisShare: "Share of the time the sea was above the height",
  firstDecade: "First decade",
  secondDecade: "Second decade",
  tableTitle: "Height the sea was above",
  tableChange: "Change",
  shares: { 50: "Half the time", 10: "10% of the time", 1: "1% of the time" },
  oneDecade: "Only one decade here has enough data, so there is nothing to compare it with.",
  careTitle: "Compare with care.",
  care: (years: number[]) =>
    `The gauge has a doubtful change in ${list(years, "and")}, so part of the difference may not be the sea.`,
  checkGauge: "Check the gauge",

  gaugeTitle: (name: string) => `${name}: is it the sea, or the gauge?`,
  gaugeLead: (other: string) =>
    `A real change in the sea should usually show at ${other} too. If only one line moves, check that gauge first.`,
  gaugeAlone: "No other gauge here has enough of the same years to compare with.",
  jump: "Sudden jump",
  good: "Good record",
  withCare: "Use with care",
  compareWith: "Compare with",
  away: (name: string, km: number) => `${name}, ${km} km away`,
  gaugeNote: (shared: number | null) =>
    `Each point is a year’s average, above or below the usual level${
      shared ? ` in the ${shared} years both gauges cover` : ""
    }. A jump is a change of 10 cm or more from the year before. Nothing is corrected.`,
  source: (source: string, first: number, last: number) => `Source: ${source}, ${first} to ${last}.`,
  gaugeChart: "Average sea level for each year, compared with the usual level.",
  tooLittle: "too little data",
  fromYearBefore: (change: string) => `${change} from the year before`,
};

const pt: typeof en = {
  ...numbers("pt"),
  percent: (value: number) => numbers("pt").percent(value, "menos de", "mais de"),
  days: (percent: number) => {
    const days = percent * 3.6525;
    if (percent === 0) return "nunca neste registro";
    if (days < 1) return "menos de um dia por ano";
    return `cerca de ${Math.round(days)} ${Math.round(days) === 1 ? "dia" : "dias"} por ano`;
  },
  decade: (decade: number) => `Anos ${decade}`,
  shortDecade: (decade: number) => `${decade}`,
  period: (curve: Curve) =>
    `Anos ${curve.decade}${isWhole(curve) ? "" : ` (${curve.first_year} a ${curve.last_year})`}`,

  title: "Curva de permanência",
  views: {
    coast: "Toda a costa",
    curve: "Comparar décadas",
    gauge: "Verificar o marégrafo",
    method: "Como funciona",
  },
  viewsLabel: "Páginas",
  gaugeLabel: "Marégrafo",
  mapLabel: "Marégrafos, de norte a sul",
  pause: "Pausar animação",
  play: "Ativar animação",
  loading: "Carregando os marégrafos…",
  empty: "Ainda não há dados. Feche o aplicativo e execute start.bat novamente.",
  failed: (why: string) => `Não foi possível carregar os marégrafos. ${why}`,

  coastTitle: "Quanto o mar se afasta do seu nível habitual?",
  coastLead: (wild, most, calm, least) => (
    <>
      Vento, tempestades e correntes movem o mar por dias seguidos. Em {wild}, ele fica{" "}
      <strong>{most} cm</strong> ou mais acima do habitual cerca de 4 dias por ano. Em {calm}, só{" "}
      <strong>{least} cm</strong>.
    </>
  ),
  keyOften: "8 em 10 dias",
  keyRare: "quase todos os dias",
  keyDot: "percorre a faixa",
  coastChart: "Quanto o mar se afasta do nível habitual em cada marégrafo. Cada linha leva à sua curva.",
  usual: "nível habitual",
  lower: "← mais baixo",
  higher: "mais alto →",
  shiftTitle: "O nível habitual mudou ao longo dos anos?",
  onlyDecade: (decade) => `Sem comparação: só há dados dos anos ${decade}`,
  fromTo: (a, b) => `anos ${a} a ${b}`,
  shiftDoubt: "possível desvio do zero",
  openCurve: (name) => `${name}: abrir a curva`,

  curveTitle: (name, height) => `${name}: com que frequência o mar ficou acima de ${height}?`,
  curveHint: "Arraste a água para testar qualquer altura. A maré diária já foi removida.",
  drag: "Arraste a água para cima ou para baixo",
  staffLabel: "Altura na régua de maré",
  curveChart: (decades) => `Curva de permanência: ${decades.join(" e ")}`,
  axisShare: "Parcela do tempo acima da altura",
  firstDecade: "Primeira década",
  secondDecade: "Segunda década",
  tableTitle: "Altura que o mar superou",
  tableChange: "Mudança",
  shares: { 50: "Metade do tempo", 10: "10% do tempo", 1: "1% do tempo" },
  oneDecade: "Aqui só uma década tem dados suficientes, por isso não há com o que comparar.",
  careTitle: "Compare com cautela.",
  care: (years) =>
    `O marégrafo tem uma mudança duvidosa em ${list(years, "e")}, por isso parte da diferença pode não vir do mar.`,
  checkGauge: "Verificar o marégrafo",

  gaugeTitle: (name) => `${name}: é o mar ou o marégrafo?`,
  gaugeLead: (other) =>
    `Uma mudança real do mar normalmente também aparece em ${other}. Se só uma linha muda, verifique primeiro esse marégrafo.`,
  gaugeAlone: "Nenhum outro marégrafo aqui tem anos suficientes em comum para comparar.",
  jump: "Salto repentino",
  good: "Bom registro",
  withCare: "Usar com cautela",
  compareWith: "Comparar com",
  away: (name, km) => `${name}, a ${km} km`,
  gaugeNote: (shared) =>
    `Cada ponto é a média de um ano, acima ou abaixo do nível habitual${
      shared ? ` nos ${shared} anos em comum dos dois marégrafos` : ""
    }. Um salto é uma mudança de 10 cm ou mais em relação ao ano anterior. Nada é corrigido.`,
  source: (source, first, last) => `Fonte: ${source}, ${first} a ${last}.`,
  gaugeChart: "Nível médio do mar em cada ano, comparado com o nível habitual.",
  tooLittle: "dados insuficientes",
  fromYearBefore: (change) => `${change} em relação ao ano anterior`,
};

export const TEXT = { en, pt };

export const LanguageContext = createContext<Language>("en");
export const useLanguage = () => useContext(LanguageContext);
export const useText = () => TEXT[useLanguage()];

const KEY = "permanence-language";

/** A link can choose (?lang=pt). Otherwise the last choice, then the browser's language. */
export function startingLanguage(): Language {
  const asked = new URLSearchParams(window.location.search).get("lang");
  if (asked === "pt" || asked === "en") return asked;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "pt" || saved === "en") return saved;
  } catch {
    // Storage can be blocked. The browser's language is a good second choice.
  }
  return window.navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

export function rememberLanguage(language: Language) {
  document.documentElement.lang = language === "pt" ? "pt-BR" : "en";
  document.title = TEXT[language].title;
  try {
    window.localStorage.setItem(KEY, language);
  } catch {
    // Not remembering the choice is fine.
  }
}
