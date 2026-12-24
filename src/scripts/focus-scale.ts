import { STARTED, city, scattered } from "@utils/bricks";
import { lay, layHouse, outline, shades } from "./brick-draw";

/** Two still pictures: the vision finished, and the same bricks spread thin. */
function draw(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ink = canvas.getContext("2d")!;
  ink.setTransform(dpr, 0, 0, dpr, 0, 0);

  const town = city(width / (height - 6));
  const cam = { z: width / town.width, x: 0, y: height - 2 };
  if (canvas.dataset.focus === "one") {
    for (const build of town.builds) {
      const colors = shades((build.x + build.w / 2) / town.width);
      lay(ink, cam, width, build, colors, 0, build.count);
    }
    layHouse(ink, cam, town.houseX);
  } else {
    scattered(town).forEach((build, i) => {
      // Neighbours never match, because nothing here belongs together.
      const colors = shades(((i * 11) % STARTED) / (STARTED - 1));
      lay(ink, cam, width, build, colors, 0, build.count);
    });
    ink.fillStyle = "#fff";
    ink.fill(outline(town.builds, cam));
  }
  ink.fillStyle = "rgb(255 255 255 / 0.5)";
  ink.fillRect(0, cam.y, width, 1);
}

function setup() {
  document
    .querySelectorAll<HTMLCanvasElement>("canvas[data-focus]")
    .forEach(canvas => new ResizeObserver(() => draw(canvas)).observe(canvas));
}

document.addEventListener("astro:page-load", setup);
