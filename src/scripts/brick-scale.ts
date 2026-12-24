import {
  CITY_BRICKS,
  HOUSE_BRICKS,
  HOUSE_ROWS,
  HOUSE_WIDTH,
  ROW,
  city,
  type Build,
  type City,
} from "@utils/bricks";
import {
  HOUSE,
  houseBrick,
  lay,
  layHouse,
  mix,
  outline,
  shades,
  type Camera,
} from "./brick-draw";

type View = "hand" | "vision" | "agents";
type Box = { x: number; y: number; w: number; h: number };

const HAND_START = 90; // bricks already placed when it begins
const HAND_PACE = 420; // ms for each brick
const LOOK = { hand: 7000, vision: 5000 }; // ms before it moves on by itself
const ZOOM = 2400;
const HOP = 1700; // ms I spend on one part before looking at another
const EDGE = 6; // room for the frame at each side
const LABELS = 30; // room under the ground for labels

const DESCRIPTIONS: Record<View, string> = {
  hand: "A small house of 300 bricks. One brick at a time drops into place, with a frame around it.",
  vision:
    "The same house, now tiny, among dashed outlines of the towers, domes and bridge that would complete the city. Only the house is built.",
  agents:
    "The outlines fill with bricks, all at once, until the whole city of 100,000 bricks is built. A frame moves from one part to the next, and each finished part gets a tick.",
};

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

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
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-view]")];
  const ink = scene.getContext("2d")!;
  const top = overlay.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const font = getComputedStyle(root).fontFamily;

  let view: View = "hand";
  let width = 0;
  let height = 0;
  let town!: City;
  let colors: string[][] = [];
  let plan!: Path2D;
  let near!: Camera;
  let far!: Camera;

  let seen = false;
  let stopped = false;
  let chosen = false; // the reader has picked a view themselves
  let clock = 0; // ms of motion in this view
  let grown = 0; // ms the agents have been building
  let zoom = 0; // 0 at the house, 1 at the city
  let origin = 0;
  let progress = 1;
  let placed = HAND_START; // bricks in the house
  let drawn: number[] = []; // bricks already on the canvas, by part
  let frame: Box | undefined;
  let last = 0;
  let request = 0;

  /** Bricks each part has so far. */
  const counts = () =>
    town.builds.map(({ count }, i) => {
      if (still.matches) return view === "agents" ? count : 0;
      const time = 11_000 + ((i * 7) % 12) * 1200;
      return Math.floor(count * clamp(grown / time));
    });
  const busy = () =>
    town.builds.flatMap(({ count }, i) => (drawn[i] < count ? [i] : []));
  const complete = () => view === "agents" && zoom === 1 && !busy().length;

  function resize() {
    const box = stage.getBoundingClientRect();
    if (!box.width || (box.width === width && box.height === height)) return;
    width = box.width;
    height = box.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const canvas of [scene, overlay]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const ground = height - LABELS;
    town = city((width - EDGE * 2) / (ground - 30));
    colors = town.builds.map(({ x, w }) => shades((x + w / 2) / town.width));
    const z = Math.min(
      (ground * 0.86) / (HOUSE_ROWS * ROW),
      (width * 0.86) / HOUSE_WIDTH
    );
    const middle = town.houseX + HOUSE_WIDTH / 2;
    near = { z, x: width / 2 - middle * z, y: ground };
    far = { z: (width - EDGE * 2) / town.width, x: EDGE, y: ground };
    plan = outline(town.builds, far);
    frame = undefined;
    paint();
    tell();
    run();
  }

  /** Zooming about one fixed point keeps the house in view all the way out. */
  function camera(): Camera {
    const z = near.z * (far.z / near.z) ** zoom;
    const t = (z - near.z) / (far.z - near.z);
    return { z, x: mix(near.x, far.x, t), y: near.y };
  }

  /** Draw everything again. While nothing zooms, only new bricks are added. */
  function paint() {
    const cam = camera();
    ink.clearRect(0, 0, width, height);
    drawn = counts();
    if (zoom > 0)
      drawn.forEach((count, i) =>
        lay(ink, cam, width, town.builds[i], colors[i], 0, count)
      );
    const whole = still.matches || zoom === 1;
    layHouse(ink, cam, town.houseX, whole ? HOUSE_BRICKS : placed);
    ink.fillStyle = "rgb(255 255 255 / 0.5)";
    ink.fillRect(0, cam.y, width, 1);
    paintOverlay(cam);
  }

  function addBricks() {
    const cam = camera();
    const now = counts();
    now.forEach((count, i) => {
      if (count > drawn[i])
        lay(ink, cam, width, town.builds[i], colors[i], drawn[i], count);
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

  function tick({ x, w, h }: Build, cam: Camera) {
    const px = cam.x + (x + w / 2) * cam.z;
    const py = cam.y - h * cam.z - 12;
    top.strokeStyle = "#fff";
    top.lineWidth = 2.5;
    top.lineCap = top.lineJoin = "round";
    top.beginPath();
    top.moveTo(px - 6, py);
    top.lineTo(px - 1.5, py + 4.5);
    top.lineTo(px + 7, py - 5);
    top.stroke();
  }

  /** What I'm looking at: one brick, the house, one part, or all of it. */
  function look(cam: Camera): Box | undefined {
    if (zoom < 0.5) {
      const { x, row, w } = HOUSE[Math.min(placed, HOUSE_BRICKS - 1)];
      return {
        x: cam.x + (town.houseX + x) * cam.z - 6,
        y: cam.y - ((row + 1) * ROW + 0.2) * cam.z - 6,
        w: w * cam.z + 12,
        h: (ROW + 0.2) * cam.z + 12,
      };
    }
    if (zoom < 1) return;
    if (view !== "agents") {
      const h = HOUSE_ROWS * ROW * cam.z + 7;
      const x = cam.x + town.houseX * cam.z - 5;
      return { x, y: cam.y - h, w: HOUSE_WIDTH * cam.z + 10, h };
    }
    const left = busy();
    if (!left.length) return { x: 1, y: 1, w: width - 2, h: cam.y - 1 };
    const i = left[(Math.floor(clock / HOP) * 5 + 1) % left.length];
    const { x, w, bricks } = town.builds[i];
    const rows = drawn[i] ? bricks[(drawn[i] - 1) * 2 + 1] + 1 : 0;
    const h = Math.max(24, rows * ROW * cam.z + 8);
    return { x: cam.x + x * cam.z - 3, y: cam.y - h, w: w * cam.z + 6, h };
  }

  function paintOverlay(cam: Camera) {
    top.clearRect(0, 0, width, height);

    // One brick on its way down to the house.
    if (zoom === 0 && placed < HOUSE_BRICKS && !still.matches) {
      const fall = clamp((clock % HAND_PACE) / (HAND_PACE * 0.7));
      houseBrick(top, cam, town.houseX, placed, (1 - fall ** 2) * 5);
    }
    // The whole vision, which only comes into view from far enough away.
    if (zoom > 0.8) {
      top.globalAlpha = ((zoom - 0.8) / 0.2) * 0.75;
      top.fillStyle = "#fff";
      if (!complete()) top.fill(plan);
      top.globalAlpha = 1;
    }
    if (zoom === 1) {
      const working = busy();
      town.builds.forEach((build, b) => {
        if (view !== "agents") return;
        if (!working.includes(b)) return tick(build, cam);
        // The next bricks on their way down to this part.
        top.fillStyle = "#fff";
        for (let k = 0; k < 4; k++) {
          const n = Math.min(drawn[b] + k * 9, build.count - 1);
          const fall = (clock / 700 + k / 4) % 1;
          const px = cam.x + build.bricks[n * 2] * cam.z;
          const py = cam.y - (build.bricks[n * 2 + 1] + 1) * ROW * cam.z;
          top.fillRect(px, py - (1 - fall) * 26, 2.6, 1.8);
        }
      });
      label(
        view === "agents" ? "The house, same bricks" : "What I could build",
        cam.x + town.houseX * cam.z,
        height - 8
      );
    }

    const target = look(cam);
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
    // Above the frame, or just inside it when there is no room.
    const inside = frame.y < 20;
    label("Me", frame.x + (inside ? 8 : 0), frame.y + (inside ? 20 : -8));
  }

  function tell() {
    const parts = town.builds.length;
    const inHouse = still.matches || zoom === 1 ? HOUSE_BRICKS : placed;
    const bricks =
      zoom < 0.5 || view === "vision"
        ? inHouse
        : drawn.reduce((sum, n) => sum + n, HOUSE_BRICKS);
    const note =
      zoom < 0.5
        ? "one house, one brick at a time"
        : view === "vision"
          ? "all I could build of it"
          : complete()
            ? "the whole vision, built and checked"
            : `${parts} parts of one vision, all at once`;
    find("count").textContent = Math.min(bricks, CITY_BRICKS).toLocaleString(
      "en"
    );
    if (find("note").textContent !== note) find("note").textContent = note;
    // Once it is all built there is nothing left to pause.
    pause.hidden = still.matches || complete();
  }

  function step(now: number) {
    request = 0;
    if (!root.isConnected) return;
    const passed = last ? Math.min(60, now - last) : 16;
    last = now;
    const goal = view === "hand" ? 0 : 1;
    if (zoom !== goal) {
      progress = clamp(progress + passed / ZOOM);
      zoom = progress === 1 ? goal : mix(origin, goal, ease(progress));
      if (zoom === goal) {
        clock = 0;
        if (goal === 0) {
          grown = 0;
          placed = HAND_START;
        }
      }
      paint();
    } else {
      clock += passed;
      if (view === "hand") {
        const next = HAND_START + Math.floor(clock / HAND_PACE);
        if (next !== placed && placed < HOUSE_BRICKS) {
          placed = Math.min(HOUSE_BRICKS, next);
          paint();
        } else paintOverlay(camera());
      } else if (view === "agents") {
        grown += passed;
        addBricks();
      } else paintOverlay(camera());
      if (!chosen && view !== "agents" && clock > LOOK[view])
        show(view === "hand" ? "vision" : "agents");
    }
    tell();
    run();
  }

  function run() {
    if (request || stopped || !seen || still.matches || !width) return;
    // Stop once the city is complete and the frame has settled around it.
    if (complete() && frame && frame.x < 1.5 && frame.w > width - 3) return;
    request = requestAnimationFrame(step);
  }

  function show(next: View) {
    if (next !== view || complete()) {
      view = next;
      clock = 0;
      if (next !== "hand") grown = 0;
      const goal = next === "hand" ? 0 : 1;
      origin = zoom;
      progress = 0;
      if (still.matches) zoom = goal;
      if (still.matches) frame = undefined;
      if (zoom === goal && width) paint();
    }
    for (const button of buttons)
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    stage.setAttribute("aria-label", DESCRIPTIONS[view]);
    if (width) tell();
  }

  for (const button of buttons)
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
    cancelAnimationFrame(request);
    request = 0;
    run();
  });
  still.addEventListener("change", () => {
    if (!width) return;
    zoom = view === "hand" ? 0 : 1;
    paint();
    tell();
    run();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    last = 0;
    run();
  }).observe(stage);

  resize();
  show("hand");
}

document.addEventListener("astro:page-load", setup);
