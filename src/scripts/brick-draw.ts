// Shared by both brick drawings on "I Used to Place Every Brick".
import { HOUSE_BRICKS, ROW, house, type Build, type Tone } from "@utils/bricks";

/** Where the world sits on the canvas: scale, then offset, in CSS pixels. */
export type Camera = { z: number; x: number; y: number };
type Ink = CanvasRenderingContext2D;

export const HOUSE = house();
const TONES: Record<Tone, string[]> = {
  wall: ["#ffffff", "#ece6f0", "#dcd3e4"],
  roof: ["#ef6fff", "#e25df3", "#f58bff"],
  door: ["#4e84ff", "#3f74ee", "#4e84ff"],
  window: ["#a76ae0", "#9a5bd6", "#a76ae0"],
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0, 1 or 2, spread so that the shades never line up into stripes. */
function scatter(n: number) {
  let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) % 3;
}

/** Three shades of the site's blue, violet and pink at this point along it. */
export function shades(at: number) {
  const stops = [
    [78, 132, 255],
    [167, 106, 224],
    [239, 111, 255],
  ];
  const i = at < 0.55 ? 0 : 1;
  const t = i ? (at - 0.55) / 0.45 : at / 0.55;
  return [1, 0.84, 0.7].map(
    light =>
      `rgb(${stops[i].map((c, k) => Math.round(mix(c, stops[i + 1][k], t) * light)).join(" ")})`
  );
}

export function brick(
  ink: Ink,
  { z, x, y }: Camera,
  left: number,
  row: number,
  w: number,
  fill: string
) {
  // The gap between bricks. It gives small ones some texture, but on a phone
  // too much of it would turn the whole city dark.
  const gap = Math.max(z * 0.05, Math.min(0.3, z * 0.14));
  const px = x + left * z;
  const py = y - (row + 1) * ROW * z;
  ink.fillStyle = fill;
  ink.fillRect(px, py, w * z - gap, ROW * z - gap);
  if (z > 4)
    for (let stud = 0; stud < w; stud++)
      ink.fillRect(px + (stud + 0.24) * z, py - z * 0.2, z * 0.5, z * 0.21);
}

/** Bricks from one number to another of a build. */
export function lay(
  ink: Ink,
  cam: Camera,
  width: number,
  { bricks }: Build,
  colors: string[],
  from: number,
  to: number
) {
  // One shade at a time, since changing colour is the slow part.
  for (let shade = 0; shade < 3; shade++)
    for (let n = from; n < to; n++) {
      if (scatter(n) !== shade) continue;
      const left = bricks[n * 2];
      const row = bricks[n * 2 + 1];
      const px = cam.x + left * cam.z;
      if (px > width || px + 2 * cam.z < 0) continue;
      if (cam.y - row * ROW * cam.z < 0) break;
      brick(ink, cam, left, row, 2, colors[shade]);
    }
}

export function houseBrick(
  ink: Ink,
  cam: Camera,
  houseX: number,
  n: number,
  lift = 0
) {
  const { x, row, w, tone } = HOUSE[n];
  brick(ink, cam, houseX + x, row + lift, w, TONES[tone][(n * 7) % 3]);
}

export function layHouse(
  ink: Ink,
  cam: Camera,
  houseX: number,
  count = HOUSE_BRICKS
) {
  for (let n = 0; n < count; n++) houseBrick(ink, cam, houseX, n);
}

/** Dashed outlines of the finished builds, found by checking where each ends. */
export function outline(builds: Build[], cam: Camera): Path2D {
  const path = new Path2D();
  for (const { x, w, h, shape } of builds) {
    const across = Math.round(w * cam.z);
    const up = Math.round(h * cam.z);
    const inside = (i: number, k: number) =>
      i >= 0 &&
      i < across &&
      k >= 0 &&
      k < up &&
      shape((i + 0.5) / across, (k + 0.5) / up);
    for (let k = 0; k < up; k++)
      for (let i = 0; i < across; i++) {
        if (!inside(i, k)) continue;
        const flat = !inside(i, k + 1) || (k > 0 && !inside(i, k - 1));
        const steep = !inside(i - 1, k) || !inside(i + 1, k);
        if ((flat && i % 8 < 5) || (steep && k % 8 < 5))
          path.rect(cam.x + x * cam.z + i, cam.y - k - 1, 1.2, 1.2);
      }
  }
  return path;
}
