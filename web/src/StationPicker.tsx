import type { StationDetail } from "./api";
import { href, type Place } from "./link";
import { BRAZIL, NEIGHBOURS } from "./outline";
import { rowY } from "./rows";
import { useText } from "./text";
import { useSize } from "./useWidth";

const LABELS = 142; // Width kept free on the right for the names.
const WEST = -56;
const EAST = -34.4;
const NORTH = -7.5; // In Mercator degrees, like the outline.

const mercator = (latitude: number) =>
  -Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360)) * (180 / Math.PI);

interface Props {
  gauges: StationDetail[];
  place: Place;
  hovered: string | null;
  onHover: (id: string | null) => void;
}

/** The coast, with every gauge on it. It stays on screen and is how you change gauge. */
export function StationPicker({ gauges, place, hovered, onHover }: Props) {
  const t = useText();
  const [box, { width, height }] = useSize<HTMLElement>();
  const scale = Math.max(1, (width - LABELS - 24) / (EAST - WEST));
  const top = Math.max(0, (height - 45 * scale) / 2);
  const x = (longitude: number) => (longitude - WEST) * scale;
  const y = (latitude: number) => top + (mercator(latitude) - NORTH) * scale;
  const target = place.view === "coast" || place.view === "method" ? "curve" : place.view;

  return (
    <nav ref={box} className="map" aria-label={t.mapLabel}>
      <svg width={width} height={height} aria-hidden="true">
        {width > 0 && <g transform={`translate(${-WEST * scale} ${top - NORTH * scale}) scale(${scale})`}>
          <path className="shelf-outer" d={BRAZIL} />
          <path className="shelf-inner" d={BRAZIL} />
          <path className="land-far" d={NEIGHBOURS} />
          <path className="land" d={BRAZIL} />
        </g>}
        {gauges.map((gauge, i) => {
          const selected = gauge.id === place.gauge;
          const line = rowY(height, gauges.length, i);
          return (
            <g key={gauge.id} className={selected ? "pin selected" : "pin"}>
              <path pathLength={1} d={`M${x(gauge.longitude)},${y(gauge.latitude)}L${width - LABELS - 10},${line}`} />
              <circle className="pulse" cx={x(gauge.longitude)} cy={y(gauge.latitude)} r={6} style={{ transformOrigin: `${x(gauge.longitude)}px ${y(gauge.latitude)}px`, animationDelay: `${i * 0.35}s` }} />
              <circle className="point" cx={x(gauge.longitude)} cy={y(gauge.latitude)} r={selected ? 7 : 5} />
            </g>
          );
        })}
      </svg>
      {gauges.map((gauge, i) => (
        <a
          key={gauge.id}
          className={gauge.id === hovered ? "hovered" : undefined}
          onPointerEnter={() => onHover(gauge.id)}
          onPointerLeave={() => onHover(null)}
          href={href(target, gauge.id)}
          aria-current={gauge.id === place.gauge ? "true" : undefined}
          style={{ top: rowY(height, gauges.length, i), width: LABELS }}
        >
          {gauge.name}
          <small>{gauge.state}</small>
        </a>
      ))}
    </nav>
  );
}
