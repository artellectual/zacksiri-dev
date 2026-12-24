import { END_YEAR, FIRST_YEAR, place, shade } from "../data/scale";

function setup() {
  const root = document.querySelector<HTMLElement>("#repo-timeline");
  const tip = root?.querySelector<HTMLElement>(".tip");
  if (!root || !tip) return;

  let current: HTMLAnchorElement | null = null;

  const hide = () => {
    current?.classList.remove("on");
    current = null;
    root.classList.remove("active");
    tip.hidden = true;
  };

  const show = (bar: HTMLAnchorElement, touch: boolean) => {
    if (bar !== current) current?.classList.remove("on");
    current = bar;
    bar.classList.add("on");
    root.classList.add("active");

    const { name = "", years = "", note = "", archived } = bar.dataset;
    tip.querySelector("strong")!.textContent = name;
    tip.querySelector(".tip-years")!.textContent =
      archived === undefined ? years : `${years}, archived`;
    tip.querySelector("p")!.textContent = note;
    tip.querySelector("a")!.href = bar.href;
    tip.classList.toggle("touch", touch);
    tip.hidden = false;

    const frame = root.getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    const left = Math.min(
      Math.max(box.left - frame.left, 0),
      frame.width - tip.offsetWidth
    );
    const below = box.bottom - frame.top + 10;
    const above = box.top - frame.top - tip.offsetHeight - 10;
    const fitsBelow = box.bottom + tip.offsetHeight + 16 < window.innerHeight;
    tip.style.left = `${left}px`;
    tip.style.top = `${fitsBelow ? below : above}px`;
  };

  // Every bar and job remembers its place in the full view.
  const items = [...root.querySelectorAll<HTMLElement>(".bar, .job")].map(
    el => ({
      el,
      full: el.style.cssText,
      classes: el.className,
      ...place(el.dataset.start!, el.dataset.end!),
    })
  );
  const tracks = [...root.querySelectorAll<HTMLElement>(".track")].map(el => ({
    el,
    full: el.style.cssText,
  }));
  const back = root.querySelector<HTMLElement>(".back")!;
  const months = root.querySelector<HTMLElement>(".months")!;
  const status = months.querySelector("[role=status]")!;
  const yearButtons = [
    ...root.querySelectorAll<HTMLButtonElement>("[data-year]"),
  ];
  const bars = root.querySelector<HTMLElement>(".bars")!;
  const COLUMN = 100 / (END_YEAR - FIRST_YEAR);
  let zoomed: number | null = null;

  /** Show one year across the whole width, or every year when it is null. */
  const zoom = (year: number | null) => {
    hide();
    zoomed = year;
    root.classList.toggle("zoomed", year !== null);
    back.hidden = months.hidden = year === null;
    for (const button of yearButtons) {
      button.setAttribute(
        "aria-pressed",
        String(Number(button.dataset.year) === year)
      );
    }
    // Zoomed in, bars carry their names, so they become ordinary links.
    bars.toggleAttribute("aria-hidden", false);
    if (year === null) bars.setAttribute("aria-hidden", "true");

    // Names in a hidden lane can't be measured.
    root
      .querySelectorAll(".lane.empty")
      .forEach(lane => lane.classList.remove("empty"));

    if (year === null) {
      for (const { el, full } of [...items, ...tracks]) el.style.cssText = full;
      for (const { el, classes } of items) {
        el.className = classes;
        if (el.classList.contains("bar")) el.tabIndex = -1;
      }
      return;
    }

    const from = (year - FIRST_YEAR) * COLUMN;
    const to = from + COLUMN;
    let count = 0;
    for (const { el: track } of tracks) {
      const isJobs = track.parentElement!.classList.contains("jobs");
      const width = track.clientWidth;
      let row = 0;
      for (const item of items) {
        if (item.el.parentElement !== track) continue;
        const { el } = item;
        const right = item.left + item.width;
        // A job that ended as the year began doesn't belong to it.
        const active =
          item.left < to && (isJobs ? right > from + 0.01 : right >= from);
        el.classList.toggle("off", !active);
        const start = active ? Math.max(item.left, from) : item.left;
        const end = active ? Math.min(right, to) : right;
        const left = ((start - from) / COLUMN) * 100;
        const share = ((end - start) / COLUMN) * 100;
        el.style.left = `min(${left}%, 100% - 7px)`;
        el.style.width = `${share}%`;
        if (!isJobs) el.tabIndex = active ? 0 : -1;
        if (!active) continue;
        el.style.setProperty("--row", String(row++));
        if (!isJobs) {
          count++;
          const [size, position] = shade(start, end - start)
            .split(";")
            .map(rule => rule.split(":")[1]);
          el.style.backgroundSize = size;
          el.style.backgroundPosition = position;
        }

        // Pick the side of the bar with room for the name.
        const label = el.querySelector("span")!;
        label.style.setProperty("--room", "none");
        el.classList.remove("inside", "after", "before");
        const barWidth = Math.max((share / 100) * width, 7);
        const before = Math.min((left / 100) * width, width - 7);
        const after = width - before - barWidth;
        let room = barWidth;
        if (label.offsetWidth > barWidth) {
          room = Math.max(before, after);
          el.classList.add(after >= before ? "after" : "before");
        }
        label.style.setProperty("--room", `${room}px`);
      }
      track.style.setProperty("--rows", String(row));
      track.parentElement!.classList.toggle("empty", row === 0);
    }
    status.textContent =
      count === 0
        ? `${year}: no public projects`
        : `${year}: ${count} ${count === 1 ? "project" : "projects"}`;
    const [previous, next] =
      back.querySelectorAll<HTMLButtonElement>("[data-step]");
    previous.disabled = year === FIRST_YEAR;
    next.disabled = year === END_YEAR - 1;
  };

  for (const button of yearButtons) {
    button.addEventListener("click", () => {
      const year = Number(button.dataset.year);
      zoom(year === zoomed ? null : year);
    });
  }
  const zoomOut = () => {
    const button = yearButtons.find(b => Number(b.dataset.year) === zoomed);
    zoom(null);
    button?.focus({ preventScroll: true });
  };
  back.addEventListener("click", event => {
    const button = (event.target as Element).closest("button");
    if (!button || zoomed === null) return;
    if (button.dataset.step) zoom(zoomed + Number(button.dataset.step));
    else zoomOut();
  });
  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && zoomed !== null) zoomOut();
  });
  new ResizeObserver(() => {
    if (zoomed !== null) zoom(zoomed);
  }).observe(root.querySelector(".axis")!);

  const nearest = (x: number, y: number) => {
    let best: HTMLAnchorElement | null = null;
    let bestDistance = 24;
    root.querySelectorAll<HTMLAnchorElement>(".bar:not(.off)").forEach(bar => {
      const b = bar.getBoundingClientRect();
      const dx = Math.max(b.left - x, 0, x - b.right);
      const dy = Math.max(b.top - y, 0, y - b.bottom);
      const distance = Math.hypot(dx, dy);
      if (distance < bestDistance) {
        best = bar;
        bestDistance = distance;
      }
    });
    return best as HTMLAnchorElement | null;
  };

  bars.addEventListener("pointerover", event => {
    if (event.pointerType !== "mouse") return;
    const bar = (event.target as Element).closest<HTMLAnchorElement>(".bar");
    if (bar) show(bar, false);
    else hide();
  });
  bars.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse") hide();
  });
  bars.addEventListener("focusin", event => {
    const bar = (event.target as Element).closest<HTMLAnchorElement>(".bar");
    if (bar?.matches(":focus-visible")) show(bar, false);
  });
  bars.addEventListener("focusout", hide);
  // Bars are too thin to tap accurately, so a tap previews the nearest one.
  bars.addEventListener("click", event => {
    const { pointerType, detail } = event as PointerEvent;
    // A key press on a named bar follows its link.
    if (detail === 0) return;
    if (pointerType === "mouse") {
      const track = (event.target as Element).closest(".track");
      if (zoomed !== null || !track || event.target !== track) return;
      const box = track.getBoundingClientRect();
      const share = (event.clientX - box.left) / box.width;
      zoom(FIRST_YEAR + Math.floor(share * (END_YEAR - FIRST_YEAR)));
      return;
    }
    event.preventDefault();
    const bar = nearest(event.clientX, event.clientY);
    if (bar) show(bar, true);
    else hide();
  });
}

document.addEventListener("astro:page-load", setup);
