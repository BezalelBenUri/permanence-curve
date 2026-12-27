export interface StationSummary {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  first_year: number;
  last_year: number;
}

export interface Curve {
  decade: number;
  first_year: number;
  last_year: number;
  hours: number;
  heights_cm: number[];
  percent_above: number[];
}

export interface Year {
  year: number;
  mean_m: number | null;
  complete: number;
  usable: boolean;
  jump_m: number | null;
}

export interface StationDetail extends StationSummary {
  source: string;
  rating: "good" | "care";
  note: string;
  note_pt: string;
  curves: Curve[];
  years: Year[];
  events: { year: number; note: string; note_pt: string; casts_doubt: boolean }[];
}

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`The server answered with error ${response.status}.`);
  return response.json() as Promise<T>;
}

/** Load every gauge at once. They are small, and then moving between them is instant. */
export async function getGauges(signal: AbortSignal): Promise<StationDetail[]> {
  const list = await get<StationSummary[]>("/api/stations", signal);
  return Promise.all(
    list.map(({ id }) => get<StationDetail>(`/api/stations/${encodeURIComponent(id)}`, signal)),
  );
}
