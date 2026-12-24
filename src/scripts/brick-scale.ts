import {
  CITY_BRICKS,
  HOUSE_BRICKS,
  HOUSE_ROWS,
  HOUSE_WIDTH,
  ROW,
  city,
  house,
  type City,
  type Tone,
} from "@utils/bricks";

type View = "hand" | "agents";
/** Where the world sits on the canvas: scale, then offset, in CSS pixels. */
type Camera = { z: number; x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

const HAND_START = 90; // bricks already placed when it begins
const HAND_PACE = 420; // ms for each brick
const HAND_LOOK = 7000; // ms before it pulls back to the city by itself
const ZOOM = 2400;
const HOP = 1700; // ms I spend on one build before looking at another
const LABELS = 30; // room under the ground for labels

const HOUSE = house();
const TONES: Record<Tone, string[]> = {
  wall: ["#ffffff", "#ece6f0", "#dcd3e4"],
  roof: ["#ef6fff", "#e25df3", "#f58bff"],
  door: ["#4e84ff", "#3f74ee", "#4e84ff"],
  window: ["#a76ae0", "#9a5bd6", "#a76ae0"],
};
const LABELS_FOR: Record<View, string> = {
  hand: "A small house of 300 bricks. One brick at a time drops into place, with a frame around it.",
  agents:
    "The same house, now tiny, among towers made of 100,000 bricks that are all going up at once. A frame moves from one tower to the next.",
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** 0, 1 or 2, spread so that the shades never line up into stripes. */
function scatter(n: number) {
  let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) % 3;
}

/** Three shades of the site's blue, violet and pink at this point along it. */
function shades(at: number) {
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

function setup() {
  document.querySelectorAll<HTMLElement>("[data-bricks]").forEach(start);
}

function start(root: HTMLElement) {
  if (root.dataset.ready !== undefined) return;
  root.dataset.ready = "";
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-${name}]`)!;
  const stage = find("stage");
  const scene = find<HTMLCanvasElement>("scene");
  const overlay = find<HTMLCanvasElement>("overlay");
  const pause = find<HTMLButtonElement>("pause");
  const views = [...root.querySelectorAll<HTMLButtonElement>("[data-view]")];
  const ink = scene.getContext("2d")!;
  const top = overlay.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const font = getComputedStyle(root).fontFamily;

  let view: View = "hand";
  let width = 0;
  let height = 0;
  let dpr = 1;
  let town!: City;
  let colors: string[][] = [];
  let cameras!: Record<View, Camera>;

  let seen = false;
  let stopped = false;
  let chosen = false; // the reader has picked a view themselves
  let clock = 0; // ms of motion in this view
  let zoom = 0; // 0 at the house, 1 at the city
  let placed = HAND_START; // bricks in the house
  let drawn: number[] = []; // bricks already on the canvas, by build
  let frame: Box | undefined;
  let last = 0;
  let request = 0;

  const ends = () => town.builds.map((_, i) => 14_000 + ((i * 7) % 12) * 1300);
  const starts = (i: number) => 0.18 + (((i * 5) % 12) / 12) * 0.5;
  /** Bricks each build has so far. */
  const counts = () => {
    const t = view === "agents" && zoom === 1 ? clock : 0;
    return town.builds.map(({ count }, i) => {
      if (still.matches) return count;
      const part = mix(starts(i), 1, clamp(t / ends()[i]));
      return Math.floor(count * part);
    });
  };

  function resize() {
    const box = stage.getBoundingClientRect();
    if (!box.width || (box.width === width && box.height === height)) return;
    width = box.width;
    height = box.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const canvas of [scene, overlay]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ground = height - LABELS;
    town = city(width / (ground - 26));
    colors = town.builds.map(({ x, w }) => shades((x + w / 2) / town.width));
    const near = Math.min(
      (ground * 0.86) / (HOUSE_ROWS * ROW),
      (width * 0.86) / HOUSE_WIDTH
    );
    cameras = {
      hand: {
        z: near,
        x: width / 2 - (town.houseX + HOUSE_WIDTH / 2) * near,
        y: ground,
      },
      agents: { z: width / town.width, x: 0, y: ground },
    };
    frame = undefined;
    paint();
  }

  /** Zooming about one fixed point keeps the house in view all the way out. */
  function camera(): Camera {
    const { hand, agents } = cameras;
    const z = hand.z * (agents.z / hand.z) ** zoom;
    const t = (z - hand.z) / (agents.z - hand.z);
    return { z, x: mix(hand.x, agents.x, t), y: hand.y };
  }

  function brick(
    { z, x, y }: Camera,
    left: number,
    row: number,
    w: number,
    fill: string,
    on = ink
  ) {
    // The gap between bricks. It gives small ones some texture, but on a phone
    // too much of it would turn the whole city dark.
    const gap = Math.max(z * 0.05, Math.min(0.3, z * 0.14));
    const px = x + left * z;
    const py = y - (row + 1) * ROW * z;
    on.fillStyle = fill;
    on.fillRect(px, py, w * z - gap, ROW * z - gap);
    if (z > 4)
      for (let stud = 0; stud < w; stud++)
        on.fillRect(px + (stud + 0.24) * z, py - z * 0.2, z * 0.5, z * 0.21);
  }

  function lay(cam: Camera, i: number, from: number, to: number) {
    const { bricks } = town.builds[i];
    // One shade at a time, since changing colour is the slow part.
    for (let shade = 0; shade < 3; shade++) {
      const fill = colors[i][shade];
      for (let n = from; n < to; n++) {
        if (scatter(n) !== shade) continue;
        const left = bricks[n * 2];
        const row = bricks[n * 2 + 1];
        const px = cam.x + left * cam.z;
        if (px > width || px + 2 * cam.z < 0) continue;
        if (cam.y - row * ROW * cam.z < 0) break;
        brick(cam, left, row, 2, fill);
      }
    }
  }

  function layHouse(cam: Camera) {
    const total = still.matches || zoom === 1 ? HOUSE_BRICKS : placed;
    for (let n = 0; n < total; n++) {
      const { x, row, w, tone } = HOUSE[n];
      brick(cam, town.houseX + x, row, w, TONES[tone][(n * 7) % 3]);
    }
  }

  /** Draw everything again. While nothing zooms, only new bricks are added. */
  function paint() {
    const cam = camera();
    ink.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink.clearRect(0, 0, width, height);
    drawn = counts();
    if (zoom > 0) drawn.forEach((count, i) => lay(cam, i, 0, count));
    layHouse(cam);
    ink.fillStyle = "rgb(255 255 255 / 0.5)";
    ink.fillRect(0, cam.y, width, 1);
    paintOverlay(cam);
  }

  function addBricks() {
    const cam = camera();
    const now = counts();
    now.forEach((count, i) => {
      if (count > drawn[i]) lay(cam, i, drawn[i], count);
    });
    drawn = now;
    paintOverlay(cam);
  }

  function label(text: string, x: number, y: number) {
    top.font = `600 15px ${font}`;
    top.fillStyle = "#fff";
    const w = top.measureText(text).width;
    top.fillText(text, Math.min(Math.max(x, 2), width - w - 2), y);
  }

  function paintOverlay(cam: Camera) {
    top.setTransform(dpr, 0, 0, dpr, 0, 0);
    top.clearRect(0, 0, width, height);
    let target: Box | undefined;

    if (zoom < 0.5) {
      const n = Math.min(placed, HOUSE_BRICKS - 1);
      const { x, row, w, tone } = HOUSE[n];
      let lift = 0;
      if (placed < HOUSE_BRICKS && !still.matches && zoom === 0) {
        const fall = clamp((clock % HAND_PACE) / (HAND_PACE * 0.7));
        lift = (1 - fall ** 2) * 5;
        const fill = TONES[tone][(n * 7) % 3];
        brick(cam, town.houseX + x, row + lift, w, fill, top);
      }
      const pad = 6;
      target = {
        x: cam.x + (town.houseX + x) * cam.z - pad,
        y: cam.y - (row + 1) * ROW * cam.z - pad - cam.z * 0.2,
        w: w * cam.z + pad * 2,
        h: ROW * cam.z + pad * 2 + cam.z * 0.2,
      };
    } else if (zoom === 1) {
      const busy = town.builds
        .map((_, i) => i)
        .filter(i => drawn[i] < town.builds[i].count);
      const from = busy.length ? busy : town.builds.map((_, i) => i);
      const turn = Math.floor(clock / HOP);
      const { x, w } = town.builds[from[(turn * 5 + 1) % from.length]];
      const i = town.builds.findIndex(build => build.x === x);
      const { bricks } = town.builds[i];
      const tall = (bricks[(drawn[i] - 1) * 2 + 1] + 1) * ROW * cam.z;
      target = {
        x: cam.x + x * cam.z - 3,
        y: cam.y - tall - 8,
        w: w * cam.z + 6,
        h: tall + 8,
      };
      // The next bricks on their way down to each build.
      top.fillStyle = "#fff";
      for (const b of busy) {
        const build = town.builds[b];
        for (let k = 0; k < 4; k++) {
          const n = Math.min(drawn[b] + k * 9, build.count - 1);
          const fall = (clock / 700 + k / 4) % 1;
          const px = cam.x + build.bricks[n * 2] * cam.z;
          const py = cam.y - (build.bricks[n * 2 + 1] + 1) * ROW * cam.z;
          top.fillRect(px, py - (1 - fall) * 26, 2.6, 1.8);
        }
      }
      const houseX = cam.x + town.houseX * cam.z;
      label("The house, same bricks", houseX, height - 8);
    }

    if (!target) {
      frame = undefined;
      return;
    }
    // The frame glides to where it is needed instead of jumping.
    const pull = frame && !still.matches ? 0.16 : 1;
    const old = frame ?? target;
    frame = {
      x: mix(old.x, target.x, pull),
      y: mix(old.y, target.y, pull),
      w: mix(old.w, target.w, pull),
      h: mix(old.h, target.h, pull),
    };
    top.strokeStyle = "#fff";
    top.lineWidth = 2;
    top.beginPath();
    top.roundRect(frame.x, frame.y, frame.w, frame.h, 5);
    top.stroke();
    label("Me", frame.x, Math.max(16, frame.y - 8));
  }

  function tell() {
    const house = still.matches || zoom === 1 ? HOUSE_BRICKS : placed;
    const bricks =
      zoom < 0.5 ? house : drawn.reduce((sum, n) => sum + n, HOUSE_BRICKS);
    find("count").textContent = Math.min(bricks, CITY_BRICKS).toLocaleString(
      "en"
    );
    find("note").textContent =
      zoom < 0.5
        ? "one build, one brick at a time"
        : `${town.builds.length} new builds, all at once`;
  }

  function tick(now: number) {
    request = 0;
    if (!root.isConnected) return;
    const step = Math.min(60, now - last || 16);
    last = now;
    const goal = view === "agents" ? 1 : 0;
    if (Math.abs(zoom - goal) > 0) {
      progress = clamp(progress + step / ZOOM);
      zoom = progress === 1 ? goal : mix(origin, goal, ease(progress));
      if (zoom === goal) clock = 0;
      paint();
    } else {
      clock += step;
      if (view === "hand") {
        const next = Math.min(
          HOUSE_BRICKS,
          HAND_START + Math.floor(clock / HAND_PACE)
        );
        if (next !== placed) {
          placed = next;
          paint();
        } else paintOverlay(camera());
        if (!chosen && clock > HAND_LOOK) show("agents");
      } else addBricks();
    }
    tell();
    run();
  }
  let progress = 1;
  let origin = 0;

  function run() {
    if (request || stopped || !seen || still.matches) return;
    request = requestAnimationFrame(tick);
  }

  function show(next: View) {
    if (next !== view) {
      view = next;
      origin = zoom;
      progress = 0;
      if (still.matches) {
        zoom = next === "agents" ? 1 : 0;
        progress = 1;
        frame = undefined;
      }
    }
    for (const button of views)
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    stage.setAttribute("aria-label", LABELS_FOR[view]);
    if (still.matches) {
      paint();
      tell();
    }
  }

  function settle() {
    pause.hidden = still.matches;
    last = 0;
    if (width) {
      paint();
      tell();
    }
    run();
  }

  for (const button of views)
    button.addEventListener("click", () => {
      chosen = true;
      // Asking for a view always plays it, even after a pause.
      stopped = false;
      pause.textContent = "Pause";
      last = 0;
      show(button.dataset.view as View);
      run();
    });
  pause.addEventListener("click", () => {
    stopped = !stopped;
    pause.textContent = stopped ? "Play" : "Pause";
    last = 0;
    if (stopped) {
      cancelAnimationFrame(request);
      request = 0;
    } else run();
  });
  still.addEventListener("change", settle);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    last = 0;
    run();
  }).observe(stage);

  resize();
  show("hand");
  settle();
}

document.addEventListener("astro:page-load", setup);
