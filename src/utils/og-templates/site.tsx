import { SITE } from "@config";
import { GROUPS, REPOS, pack } from "../../data/timeline";

// Mirrors --era in the light theme of src/styles/base.css.
const STOPS: [number, number[]][] = [
  [15, [78, 132, 255]],
  [62, [138, 90, 216]],
  [100, [214, 79, 230]],
];
const colorAt = (percent: number) => {
  const p = Math.min(Math.max(percent, STOPS[0][0]), 100);
  const i = STOPS.findIndex(([at]) => p <= at) || 1;
  const [[a, from], [b, to]] = [STOPS[i - 1], STOPS[i]];
  const mixed = from.map((c, n) =>
    Math.round(c + ((to[n] - c) * (p - a)) / (b - a))
  );
  return `rgb(${mixed.join(",")})`;
};
const WIDTH = 1080;
const PITCH = 6;

export default () => {
  let offset = 0;
  const bars = GROUPS.flatMap(({ id }) => {
    const group = pack(REPOS.filter(repo => repo.group === id));
    const top = offset;
    offset += group.rows * PITCH + 8;
    return group.bars.map(({ left, width, row }) => ({
      left: Math.min((left / 100) * WIDTH, WIDTH - 6),
      width: Math.max((width / 100) * WIDTH, 6),
      top: top + row * PITCH,
      background: `linear-gradient(to right, ${colorAt(left)}, ${colorAt(left + width)})`,
    }));
  });

  return (
    <div
      style={{
        background: "#fff",
        color: "#161115",
        width: "100%",
        boxSizing: "border-box",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 60,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 76, fontWeight: 600, lineHeight: 1.05 }}>
          {SITE.author}
        </div>
        <div style={{ fontSize: 32, marginTop: 16, color: "#655b62" }}>
          I solve product problems and see them through.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          position: "relative",
          width: WIDTH,
          height: offset,
        }}
      >
        {bars.map(({ left, width, top, background }) => (
          <div
            style={{
              position: "absolute",
              left,
              top,
              width,
              height: 4,
              background,
            }}
          />
        ))}
      </div>
    </div>
  );
};
