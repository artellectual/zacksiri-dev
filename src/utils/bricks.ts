// The two builds in the drawing on "I Used to Place Every Brick". Every brick is
// real: the house has 300 and the city, house included, has 100,000.
export const HOUSE_BRICKS = 300;
export const CITY_BRICKS = 100_000;
/** Height of a brick, in the units where most are 2 wide. */
export const ROW = 1.2;

export type Tone = "wall" | "roof" | "door" | "window";
export type Brick = { x: number; row: number; w: number; tone: Tone };

export const HOUSE_WIDTH = 32;
export const HOUSE_ROWS = 26;

/** The house, in the order I would place it. */
export function house(): Brick[] {
  const bricks: Brick[] = [];
  const WALL_ROWS = 13;
  for (let row = 0; row < WALL_ROWS; row++) {
    // Every other row starts and ends with a half brick, so the joints overlap.
    const widths = row % 2 ? [1, ...Array(13).fill(2), 1] : Array(14).fill(2);
    let x = 2;
    for (const w of widths) {
      const middle = x + w / 2;
      const door = row < 7 && middle > 13 && middle < 19;
      const window =
        row > 3 && row < 9 && Math.abs(Math.abs(middle - 16) - 8.5) < 2.2;
      bricks.push({
        x,
        row,
        w,
        tone: door ? "door" : window ? "window" : "wall",
      });
      x += w;
    }
  }
  for (let row = 0; row < 9; row++)
    for (let i = 0; i < 16 - row; i++)
      bricks.push({
        x: row + i * 2,
        row: WALL_ROWS + row,
        w: 2,
        tone: "roof",
      });
  for (let row = 0; row < 4; row++)
    bricks.push({ x: 20, row: WALL_ROWS + 9 + row, w: 2, tone: "wall" });
  return bricks;
}

// Outlines, from 0 to 1 across and up.
export type Shape = (across: number, up: number) => boolean;
const side = (across: number) => Math.abs(across - 0.5) * 2;
const steps: Shape = (a, u) => side(a) < (u < 0.45 ? 1 : u < 0.75 ? 0.7 : 0.38);
const spire: Shape = (a, u) => side(a) < (u < 0.7 ? 0.86 : (1 - u) * 2.6);
const block: Shape = (a, u) => side(a) < (u < 0.94 ? 1 : 0.5);
const pyramid: Shape = (a, u) => side(a) < 1 - u;
const dome: Shape = (a, u) =>
  u < 0.55 || side(a) ** 2 + ((u - 0.55) / 0.45) ** 2 < 1;
const slope: Shape = (a, u) => u < 0.62 + a * 0.38;
const twin: Shape = (a, u) =>
  (u < 0.3 || u > 0.62) && u < 0.7 ? true : side(a) > 0.32;
const arch: Shape = (a, u) => u > 0.62 || side(a) ** 2 + (u / 0.55) ** 2 > 0.62;

const SKYLINE: [shape: Shape, width: number, height: number][] = [
  [steps, 1, 0.72],
  [arch, 1.25, 0.42],
  [spire, 0.85, 0.94],
  [dome, 1.15, 0.5],
  [block, 0.8, 0.8],
  [twin, 1.2, 1],
  [pyramid, 1.5, 0.56],
  [slope, 0.85, 0.86],
  [steps, 1.05, 0.95],
  [dome, 0.95, 0.62],
  [spire, 0.8, 0.78],
  [block, 0.9, 0.48],
];
const NARROW = [0, 2, 3, 5, 6, 8, 9];

export type Build = {
  /** Left edge, width and height. */
  x: number;
  w: number;
  h: number;
  /** Position of each brick, from the bottom row up. */
  bricks: Float32Array;
  count: number;
  shape: Shape;
};
export type City = {
  width: number;
  height: number;
  houseX: number;
  builds: Build[];
};

/** A skyline of 100,000 bricks for a drawing of this shape (width / height). */
export function city(aspect: number): City {
  const plan = aspect < 1.15 ? NARROW.map(i => SKYLINE[i]) : SKYLINE;
  // The house stands in a gap about a third of the way along.
  const before = Math.round(plan.length / 3);
  const share = plan.reduce((sum, [, width]) => sum + width, 0);
  const wanted = CITY_BRICKS - HOUSE_BRICKS;

  const lay = (width: number): City => {
    const height = width / aspect;
    const gap = width * 0.012;
    const lot = HOUSE_WIDTH + gap * 3;
    const room = width - lot - gap * (plan.length - 1);
    let x = 0;
    let houseX = 0;
    const builds = plan.map(([shape, share_, tall], i) => {
      if (i === before) {
        houseX = x + gap;
        x += lot;
      }
      const w = (room * share_) / share;
      const h = height * tall;
      const rows = Math.floor(h / ROW);
      const found: number[] = [];
      for (let row = 0; row < rows; row++)
        for (let left = row % 2; left + 2 <= w; left += 2)
          if (shape((left + 1) / w, (row + 0.5) / rows))
            found.push(x + left, row);
      const build = {
        x,
        w,
        h,
        bricks: Float32Array.from(found),
        count: found.length / 2,
        shape,
      };
      x += w + gap;
      return build;
    });
    return { width, height, houseX, builds };
  };
  const total = ({ builds }: City) =>
    builds.reduce((sum, { count }) => sum + count, 0);

  // Find the size that just reaches the number, then leave off the last few.
  let low = 200;
  let high = 2400;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (total(lay(middle)) < wanted) low = middle;
    else high = middle;
  }
  const result = lay(high);
  let spare = total(result) - wanted;
  for (let i = 0; spare > 0; i = (i + 1) % result.builds.length, spare--)
    result.builds[i].count--;
  return result;
}

/** How many things are under way in the distracted version. */
export const STARTED = 30;

/**
 * The same 100,000 bricks at the same scale as the city, spread over things that
 * have nothing to do with it. Each is the bottom part of something bigger.
 */
export function scattered({ width, height }: City): Build[] {
  // A fixed sequence, so everybody sees the same mess.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plans = Array.from({ length: STARTED }, () => ({
    shape: SKYLINE[Math.floor(random() * SKYLINE.length)][0],
    share: 0.6 + random() * 0.9,
    tall: 0.35 + random() * 0.65,
    done: 0.35 + random() * 0.25,
  }));
  const share = plans.reduce((sum, plan) => sum + plan.share, 0);
  const gap = width * 0.004;
  const room = width - gap * (STARTED - 1);

  const lay = (scale: number): Build[] => {
    let x = 0;
    return plans.map(plan => {
      const w = (room * plan.share) / share;
      const h = height * plan.tall * scale;
      const rows = Math.floor(h / ROW);
      const shape: Shape = (across, up) => plan.shape(across, up * plan.done);
      const found: number[] = [];
      for (let row = 0; row < rows; row++)
        for (let left = row % 2; left + 2 <= w; left += 2)
          if (shape((left + 1) / w, (row + 0.5) / rows))
            found.push(x + left, row);
      const bricks = Float32Array.from(found);
      const build = { x, w, h, bricks, count: found.length / 2, shape };
      x += w + gap;
      return build;
    });
  };
  const total = (builds: Build[]) =>
    builds.reduce((sum, { count }) => sum + count, 0);

  let low = 0.2;
  let high = 2;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (total(lay(middle)) < CITY_BRICKS) low = middle;
    else high = middle;
  }
  const result = lay(high);
  let spare = total(result) - CITY_BRICKS;
  for (let i = 0; spare > 0; i = (i + 1) % STARTED, spare--) result[i].count--;
  return result;
}
