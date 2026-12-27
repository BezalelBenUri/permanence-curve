import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

/** Track an element's size, so a drawing can fill it and keep its text readable. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True while the screen matches a CSS media query. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (update) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    },
    () => window.matchMedia(query).matches,
  );
}
