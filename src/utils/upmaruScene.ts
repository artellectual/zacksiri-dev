// The isometric drawing on the home page. The shapes are adapted from the scene
// kit in github.com/upmaru/upmaru-web, and the colours are Upmaru's scene tokens.
// Ground x runs down-right, y runs down-left and z is up.

type Point = [number, number];
type Point3 = [number, number, number?];
type Faces = [string, string, string, string];

const C = 0.866;
const S = 0.46;
const n = (v: number) => +v.toFixed(1);
const P = (x: number, y: number, z = 0): Point => [
  n((x - y) * C),
  n((x + y) * S - z),
];
const path = (points: Point[]) => points.map(p => p.join(" ")).join("L");
const v = (name: string) => `var(--scene-${name})`;

const PLAIN: Faces = [v("top"), v("left"), v("right"), v("edge")];
const CORE: Faces = [
  v("core-top"),
  v("core-left"),
  v("core-right"),
  v("core-edge"),
];
/** The same blue wherever ExOS runs. */
const EXOS: Faces = ["#a5f0ff", "#24bcff", "#1584d8", "#e0fbff"];

const face = (points: Point[], fill: string, edge: string, width = 0.8) =>
  `<path d="M${path(points)}Z" fill="${fill}" stroke="${edge}" stroke-width="${width}" stroke-linejoin="round"/>`;

const line = (points: Point3[], color: string, width: number, extra = "") =>
  `<path d="M${path(points.map(p => P(...p)))}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;

function box(
  x: number,
  y: number,
  hx: number,
  hy: number,
  h: number,
  z = 0,
  [top, left, right, edge] = PLAIN
) {
  const [a, b, c, d] = [x - hx, x + hx, y - hy, y + hy];
  return (
    face([P(a, d, z), P(b, d, z), P(b, d, z + h), P(a, d, z + h)], left, edge) +
    face(
      [P(b, c, z), P(b, d, z), P(b, d, z + h), P(b, c, z + h)],
      right,
      edge
    ) +
    face(
      [P(a, c, z + h), P(b, c, z + h), P(b, d, z + h), P(a, d, z + h)],
      top,
      edge
    )
  );
}

function rounded(x: number, y: number, h: number, r: number) {
  const corners = [
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
    [1, -1, 270],
  ];
  return corners.flatMap(([i, j, start]) =>
    [0, 1, 2, 3, 4].map((k): Point => {
      const a = ((start + k * 22.5) * Math.PI) / 180;
      return [
        x + i * (h - r) + r * Math.cos(a),
        y + j * (h - r) + r * Math.sin(a),
      ];
    })
  );
}

/** A rounded platform. Each side face is shaded by the direction it points. */
function tile(
  x: number,
  y: number,
  h: number,
  z = 0,
  height = 10,
  [top, left, right, edge] = PLAIN
) {
  const outline = rounded(x, y, h, Math.min(16, h / 3));
  let sides = "";
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const nx = q[1] - p[1];
    const ny = p[0] - q[0];
    if (nx + ny <= 0) return;
    const k = Math.round(
      Math.max(0, Math.min(1, nx / Math.hypot(nx, ny))) * 100
    );
    const fill = `color-mix(in srgb, ${right} ${k}%, ${left})`;
    sides += face(
      [P(...p, z), P(...q, z), P(...q, z + height), P(...p, z + height)],
      fill,
      fill,
      0.7
    );
  });
  return (
    sides +
    face(
      outline.map(p => P(...p, z + height)),
      top,
      edge,
      0.9
    )
  );
}

const shadow = (x: number, y: number, h: number) =>
  `<path class="shadow" d="M${path(rounded(x + 14, y + 14, h, 16).map(p => P(...p)))}Z" filter="url(#upmaru-blur)"/>`;

function rack(x: number, y: number, h: number, w: number, z: number) {
  let seams = "";
  let lights = "";
  for (let k = z + 11; k < z + h - 4; k += 13) {
    seams += `M${path([P(x - w + 4, y + w, k), P(x + w - 4, y + w, k)])}M${path([P(x + w, y + w - 4, k), P(x + w, y - w + 4, k)])}`;
    lights += `M${path([P(x - w + 7, y + w, k + 5), P(x - w + 14, y + w, k + 5)])}`;
  }
  return (
    box(x, y, w, w, h, z, CORE) +
    `<path d="${seams}" stroke="${v("core-edge")}" stroke-opacity=".45"/>` +
    `<path d="${lights}" stroke="${v("led")}" stroke-width="2.6" stroke-linecap="round"/>`
  );
}

/** A glass container with a job running inside it. */
function container(x: number, y: number, h: number, height: number, z: number) {
  const [a, b, c, d] = [x - h, x + h, y - h, y + h];
  const top = z + height;
  const edge = `color-mix(in srgb, ${v("glass")} 80%, ${v("edge")})`;
  const pane = (points: Point[], opacity: number) =>
    `<path d="M${path(points)}Z" fill="${v("glass")}" fill-opacity="${opacity}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  return (
    pane([P(a, c, z), P(b, c, z), P(b, d, z), P(a, d, z)], 0.17) +
    box(x, y, h * 0.42, h * 0.42, h * 0.9, z, CORE) +
    pane([P(a, d, z), P(b, d, z), P(b, d, top), P(a, d, top)], 0.11) +
    pane([P(b, c, z), P(b, d, z), P(b, d, top), P(b, c, top)], 0.22) +
    pane([P(a, c, top), P(b, c, top), P(b, d, top), P(a, d, top)], 0.09)
  );
}

function laptop(x: number, y: number, w: number, z: number) {
  const d = w * 0.7;
  const h = w * 1.3;
  const back = y - d * 0.62;
  const at = (u: number, t: number) =>
    P(x - w + 5 + u * (2 * w - 10), back + 3, z + 10 + t * (h - 10));
  const pane = (l: number, r: number, b: number, t: number, fill: string) =>
    face([at(l, b), at(r, b), at(r, t), at(l, t)], fill, fill, 1.2);
  const keys = [0, 1, 2]
    .map(
      i =>
        `M${path([P(x - w + 9, y + w * (0.02 + i * 0.24), z + 5), P(x + w - 9, y + w * (0.02 + i * 0.24), z + 5)])}`
    )
    .join("");
  return (
    box(x, y + w * 0.35, w, d, 5, z) +
    box(x, back, w, 3, h, z + 5) +
    pane(0, 1, 0, 1, "#0c1226") +
    pane(0, 1, 0.93, 1, "#33415f") +
    pane(0.14, 0.8, 0.24, 0.82, "#3b4a6c") +
    pane(0.14, 0.8, 0.74, 0.82, "#c9d3e8") +
    `<path d="${keys}" stroke="${v("edge")}" stroke-width="${n(w * 0.1)}" stroke-opacity=".5" stroke-dasharray="${n(w * 0.12)} ${n(w * 0.1)}"/>`
  );
}

function drum(x: number, y: number, r: number, count: number, z: number) {
  const rx = r * C * Math.SQRT2;
  const ry = r * S * Math.SQRT2;
  const h = 16;
  let s = "";
  for (let i = 0; i < count; i++) {
    const [a, b] = P(x, y, z + i * 21);
    s +=
      `<path d="M${n(a - rx)} ${n(b - h)}v${h}a${n(rx)} ${n(ry)} 0 0 0 ${n(2 * rx)} 0v-${h}" fill="url(#upmaru-drum)" stroke="${v("edge")}"/>` +
      `<ellipse cx="${a}" cy="${n(b - h)}" rx="${n(rx)}" ry="${n(ry)}" fill="${v("top")}" stroke="${v("edge")}"/>` +
      `<path d="M${n(a - rx * 0.62)} ${n(b - h * 0.2 + ry * 0.72)}l10 2.4" stroke="${v("wire")}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  const [a, b] = P(x, y, z + (count - 1) * 21);
  return (
    s +
    `<ellipse cx="${a}" cy="${n(b - h)}" rx="${n(rx * 0.45)}" ry="${n(ry * 0.45)}" fill="none" stroke="${v("wire")}" stroke-width="2"/>`
  );
}

function workflow(x: number, y: number) {
  const nodes: Point[] = [
    [-44, -44],
    [44, -44],
    [0, 0],
    [-44, 44],
    [44, 44],
  ];
  const at = ([a, b]: Point, z: number): Point3 => [x + a, y + b, z];
  const links = [
    [0, 1],
    [0, 3],
    [1, 2],
    [3, 2],
    [2, 4],
  ];
  return (
    nodes
      .map(p =>
        line([at(p, 10), at(p, 62)], v("edge"), 1.4, ' stroke-dasharray="2 4"')
      )
      .join("") +
    links
      .map(([a, b]) =>
        line([at(nodes[a], 72), at(nodes[b], 72)], v("wire"), 2.6)
      )
      .join("") +
    nodes
      .map(([a, b], i) =>
        box(x + a, y + b, 14, 14, 22, 62, i === 2 ? CORE : PLAIN)
      )
      .join("")
  );
}

/** An agent: a block with a prompt on its face. */
function agent(x: number, y: number) {
  const w = 27;
  const at = (u: number, t: number): Point3 => [
    x - w + u * 2 * w,
    y + w,
    8 + t * 50,
  ];
  return (
    shadow(x, y, 42) +
    tile(x, y, 42, 0, 8) +
    box(x, y, w, w, 50, 8, CORE) +
    line([at(0.24, 0.72), at(0.46, 0.5), at(0.24, 0.28)], v("led"), 3.4) +
    line([at(0.56, 0.28), at(0.8, 0.28)], v("led"), 3.4)
  );
}

const OUTER = 420;
const INNER = 366;
const HEIGHT = 24;

/** The ring from the Upmaru logo, lying flat. It marks what you own. */
function ring() {
  const ellipse = (r: number) => [n(r * C * Math.SQRT2), n(r * S * Math.SQRT2)];
  const [ox, oy] = ellipse(OUTER);
  const [ix, iy] = ellipse(INNER);
  const [mx, my] = ellipse((OUTER - INNER) / 2);
  const h = HEIGHT;
  const across = (id: string, stops: [number, string][], r: number) =>
    `<linearGradient id="upmaru-${id}" gradientUnits="userSpaceOnUse" x1="${-r}" x2="${r}">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join("")}</linearGradient>`;
  let grid = "";
  for (let g = -300; g <= 300; g += 60) {
    const e = Math.sqrt(INNER * INNER - g * g) - 4;
    grid += `M${path([P(g, -e), P(g, e)])}M${path([P(-e, g), P(e, g)])}`;
  }
  return {
    defs:
      across(
        "top",
        [
          [0, "#4e84ff"],
          [0.54, "#24bcff"],
          [1, "#00f0ff"],
        ],
        ox
      ) +
      across(
        "low",
        [
          [0, "#5d66c0"],
          [0.2, "#8468d0"],
          [0.41, "#a76ae0"],
          [0.67, "#ce6cf0"],
          [1, "#ef6fff"],
        ],
        ox
      ) +
      across(
        "lowSide",
        [
          [0, "#3d459a"],
          [0.5, "#7a3fb4"],
          [1, "#b545c6"],
        ],
        ox
      ) +
      across(
        "topSide",
        [
          [0, "#2c55bd"],
          [1, "#0aa3bf"],
        ],
        ix
      ),
    back:
      `<ellipse rx="${ix}" ry="${iy}" fill="${v("floor")}"/>` +
      `<path d="M${-ix} ${-h}A${ix} ${iy} 0 0 1 ${ix} ${-h}V0A${ix} ${iy} 0 0 0 ${-ix} 0Z" fill="url(#upmaru-topSide)"/>` +
      `<path d="M${-ox} ${-h}A${ox} ${oy} 0 0 1 ${ox} ${-h}H${ix}A${ix} ${iy} 0 0 0 ${-ix} ${-h}Z" fill="url(#upmaru-top)"/>` +
      `<path d="${grid}" stroke="${v("grid")}"/>`,
    front:
      `<path d="M${-ox} ${-h}A${ox} ${oy} 0 0 0 ${ox} ${-h}V0A${ox} ${oy} 0 0 1 ${-ox} 0Z" fill="url(#upmaru-lowSide)"/>` +
      `<g fill="url(#upmaru-low)"><path d="M${-ox} ${-h}A${ox} ${oy} 0 0 0 ${ox} ${-h}H${ix}A${ix} ${iy} 0 0 1 ${-ix} ${-h}Z"/>` +
      `<path d="M${-ox} ${-h}a${mx} ${n(my * 1.5)} 0 0 1 ${n(2 * mx)} 0ZM${ix} ${-h}a${mx} ${n(my * 1.5)} 0 0 1 ${n(2 * mx)} 0Z"/></g>`,
  };
}

/** Each part is its own group, so the page can pick it out. */
const part = (name: string, body: string) =>
  `<g class="part" data-part="${name}">${body}</g>`;

export function upmaruScene() {
  const { defs, back, front } = ring();
  const AT = 236;
  const road = (points: Point3[]) =>
    line(points, v("road"), 9) +
    line(points, v("floor"), 4.5) +
    line(points, v("wire"), 2, ' stroke-dasharray="3 11" class="flow"');

  // Agents stand outside the ring and all take the same way in.
  const agents = [-120, 0, 120];
  const agentsAt = 560;
  const way = agents.map((x): Point3[] => [
    [x, agentsAt],
    [x, agentsAt - 84],
    [0, agentsAt - 84],
    [0, AT + 60],
  ]);
  const wayIn = way
    .map(
      points =>
        line(points, v("wire"), 3.5) +
        line(points, "#fff", 1.6, ' stroke-dasharray="8 22" class="flow"')
    )
    .join("");

  const cloud = [
    [-46, -46, 74],
    [46, -46, 50],
    [-46, 46, 58],
    [46, 46, 34],
  ].map(([x, y, h]) => ({ x: AT + x, y, h }));

  const body =
    back +
    road([
      [-AT, 0],
      [AT, 0],
    ]) +
    road([
      [0, AT],
      [0, -AT],
    ]) +
    part(
      "memovee",
      shadow(-AT, 0, 76) +
        tile(-AT, 0, 76) +
        drum(-AT - 28, -28, 25, 4, 10) +
        drum(-AT + 34, -30, 25, 3, 10) +
        drum(-AT - 30, 34, 25, 3, 10) +
        drum(-AT + 32, 32, 25, 2, 10)
    ) +
    part("tama", shadow(0, -AT, 76) + tile(0, -AT, 76) + workflow(0, -AT)) +
    part("opsmaru", shadow(AT, 0, 92) + tile(AT, 0, 92)) +
    cloud
      .map(
        ({ x, y, h }) =>
          part("exos opsmaru", tile(x, y, 36, 10, 13, EXOS)) +
          part("opsmaru", rack(x, y, h, 23, 23))
      )
      .join("") +
    part("macus", shadow(0, AT, 88) + tile(0, AT, 88)) +
    part("exos macus", tile(0, AT, 78, 10, 15, EXOS)) +
    part(
      "macus",
      laptop(-34, AT - 14, 36, 25) +
        container(42, AT - 38, 25, 50, 25) +
        container(42, AT + 32, 25, 50, 25)
    ) +
    front +
    part("agents", wayIn + agents.map(x => agent(x, agentsAt)).join(""));

  return {
    defs:
      defs +
      `<filter id="upmaru-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>` +
      `<linearGradient id="upmaru-drum"><stop stop-color="${v("left")}"/><stop offset=".45" stop-color="${v("top")}"/><stop offset="1" stop-color="${v("right")}"/></linearGradient>`,
    body,
  };
}
