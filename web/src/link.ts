import { useEffect, useState } from "react";

export const VIEWS = ["coast", "curve", "gauge", "method"] as const;
export type ViewId = (typeof VIEWS)[number];

export interface Place {
  view: ViewId;
  gauge: string | null;
}

/** The address holds the view and the gauge, for example #/curve/cananeia. */
function read(): Place {
  const [, view, gauge] = window.location.hash.split("/");
  return { view: VIEWS.find((id) => id === view) ?? "coast", gauge: gauge || null };
}

export const href = (view: ViewId, gauge: string | null) => `#/${view}${gauge ? `/${gauge}` : ""}`;

export function usePlace(): Place {
  const [place, setPlace] = useState(read);
  useEffect(() => {
    const update = () => setPlace(read());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return place;
}
