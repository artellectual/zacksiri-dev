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

  const nearest = (x: number, y: number) => {
    let best: HTMLAnchorElement | null = null;
    let bestDistance = 24;
    root.querySelectorAll<HTMLAnchorElement>(".bar").forEach(bar => {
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

  const bars = root.querySelector<HTMLElement>(".bars")!;
  bars.addEventListener("pointerover", event => {
    if (event.pointerType !== "mouse") return;
    const bar = (event.target as Element).closest<HTMLAnchorElement>(".bar");
    if (bar) show(bar, false);
    else hide();
  });
  bars.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse") hide();
  });
  // Bars are too thin to tap accurately, so a tap previews the nearest one.
  bars.addEventListener("click", event => {
    if ((event as PointerEvent).pointerType === "mouse") return;
    event.preventDefault();
    const bar = nearest(event.clientX, event.clientY);
    if (bar) show(bar, true);
    else hide();
  });
}

document.addEventListener("astro:page-load", setup);
