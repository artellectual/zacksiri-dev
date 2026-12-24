// Geometry for the cross-border payments drawing: a globe and Thailand, joined
// by lanes that pass a compliance gate on each side of the ledger.
type Point = [number, number];

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const n = (value: number) => +value.toFixed(1);
const at = ([x, y]: Point) => `${n(x)} ${n(y)}`;

// A simplified outline, as longitude and latitude.
const BORDER: Point[] = [
  [100.1, 20.4], [100.5, 20.2], [100.5, 19.5], [101.2, 19.5], [101, 18.4],
  [101.2, 17.6], [102.1, 18.2], [103, 18], [103.4, 18.4], [104, 18.3],
  [104.7, 17.4], [104.8, 16.4], [105.6, 15.6], [105.5, 14.5], [104.3, 14.4],
  [103, 14.3], [102.4, 13.6], [102.9, 12], [102.2, 12.3], [101.6, 12.7],
  [100.9, 12.6], [100.95, 13.4], [100.5, 13.5], [100, 13.3], [100, 12.2],
  [99.6, 11.7], [99.2, 10.5], [99.2, 9.3], [99.9, 9.2], [100.3, 8.3],
  [100.6, 7.2], [101.3, 6.9], [102.1, 6.2], [101.6, 5.8], [101.1, 5.7],
  [100.3, 6.5], [99.5, 7.3], [98.9, 7.9], [98.3, 8.1], [98.3, 9],
  [98.7, 10.2], [99.2, 11.2], [99.5, 11.9], [99.1, 12.9], [98.6, 14],
  [98.2, 15.1], [98.6, 16.3], [98, 17.4], [97.4, 18.4], [97.8, 19.7],
  [98.9, 19.8], [99.5, 20.3],
]; // prettier-ignore

// Where lanes end inside the outline, north to south.
const TOWNS: Point[] = [
  [99.8, 19.8], [99, 18.8], [102.8, 17.6], [100.3, 16.8], [102.8, 16.4], [104.8, 15.2],
  [102.1, 14.9], [100.5, 14.2], [101.6, 13.2], [99.3, 9.1], [98.5, 8.3], [100.6, 6.9],
]; // prettier-ignore

/** Where lanes start on the globe, as fractions of its radius. */
const PLACES: Point[] = [
  [-0.12, -0.8], [0.42, -0.66], [-0.42, -0.46], [0.2, -0.38], [0.7, -0.26], [-0.02, -0.12],
  [0.52, 0.1], [-0.36, 0.2], [0.22, 0.36], [0.62, 0.48], [-0.16, 0.6], [0.24, 0.78],
]; // prettier-ignore

function graticule([cx, cy]: Point, r: number) {
  const tilt = rad(18);
  const project = (lat: number, lon: number): Point | undefined => {
    const [p, l] = [rad(lat), rad(lon)];
    const depth =
      Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * Math.cos(p) * Math.cos(l);
    if (depth < 0) return;
    return [
      cx + r * Math.cos(p) * Math.sin(l),
      cy -
        r *
          (Math.cos(tilt) * Math.sin(p) -
            Math.sin(tilt) * Math.cos(p) * Math.cos(l)),
    ];
  };
  const line = (points: (Point | undefined)[]) =>
    points
      .map((point, i) =>
        point ? `${i > 0 && points[i - 1] ? "L" : "M"}${at(point)}` : ""
      )
      .join("");
  const steps = (from: number, to: number, by: number) =>
    Array.from({ length: (to - from) / by + 1 }, (_, i) => from + i * by);
  return [
    ...steps(-60, 60, 30).map(lat =>
      line(steps(-180, 180, 6).map(lon => project(lat, lon)))
    ),
    ...steps(-180, 150, 30).map(lon =>
      line(steps(-90, 90, 6).map(lat => project(lat, lon)))
    ),
  ].join("");
}

/** A closed line that rounds every corner a little. */
function smooth(points: Point[]) {
  const toward = (a: Point, b: Point, t: number): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  const corners = points.map((point, i) => {
    const before = points.at(i - 1)!;
    const after = points[(i + 1) % points.length];
    return `${at(toward(point, before, 0.4))}Q${at(point)} ${at(toward(point, after, 0.4))}`;
  });
  return `M${corners.join("L")}Z`;
}

interface Layout {
  /** Which way money crosses the drawing. */
  axis: "x" | "y";
  globe: { center: Point; r: number };
  /** Top left of the outline, and units per degree of latitude. */
  country: { at: Point; scale: number };
  /** Positions along the axis: gate, ledger, ledger, gate. */
  stops: [number, number, number, number];
  /** Middle of the lanes across the axis, and the space between them. */
  middle: number;
  spacing: number;
}

export function paymentScene(layout: Layout) {
  const { axis, globe, country, stops, middle, spacing } = layout;
  const place = ([lon, lat]: Point): Point => [
    country.at[0] + (lon - 97.4) * country.scale * 0.97,
    country.at[1] + (20.4 - lat) * country.scale,
  ];
  // Lanes keep the order of their ends, so none of them cross.
  const across = axis === "x" ? 1 : 0;
  const sorted = (points: Point[]) =>
    points.sort((a, b) => a[across] - b[across]);
  const places = sorted(
    PLACES.map(([x, y]): Point => [
      globe.center[0] + x * globe.r,
      globe.center[1] + y * globe.r,
    ])
  );
  const towns = sorted(TOWNS.map(place));
  const point = (along: number, cross: number): Point =>
    axis === "x" ? [along, cross] : [cross, along];

  const curve = (from: Point, gate: number, end: number, cross: number) => {
    const start = from[1 - across];
    const mid = start + (gate - start) * 0.55;
    return `M${at(from)}C${at(point(mid, from[across]))} ${at(point(mid, cross))} ${at(point(gate, cross))}L${at(point(end, cross))}`;
  };
  const lanes = places.map((from, i) => {
    const inbound = i < places.length / 2;
    const cross =
      middle + (i - (places.length - 1) / 2) * spacing + (inbound ? -5 : 5);
    return {
      direction: inbound ? "inbound" : "outbound",
      ends: [from, towns[i]],
      gates: [point(stops[0], cross), point(stops[3], cross)],
      paths: [
        curve(from, stops[0], stops[1], cross),
        curve(towns[i], stops[3], stops[2], cross),
      ],
    };
  });
  return {
    lanes,
    graticule: graticule(globe.center, globe.r),
    outline: smooth(BORDER.map(place)),
  };
}
