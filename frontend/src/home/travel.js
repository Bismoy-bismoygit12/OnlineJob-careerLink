// Moves the rider along the path between the cards of the journey, following the scroll position.
// Returns a function that stops it.
export function travel(run) {
  const stage = run.querySelector(".stage");
  const map = run.querySelector(".map");
  const cards = [...map.querySelectorAll(":scope > ol > li")];
  const [dashed, done] = map.querySelectorAll(".road path");
  const rider = map.querySelector(".rider");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = cards.length - 1;

  let stops = []; // where the path meets each card
  let lengths = []; // path length up to each stop
  let position = 0; // 0 is the first card, 1 the second
  let frame = 0;

  // Draws the path: side to side on phones, two rows on wide screens
  const layOut = () => {
    const narrow = innerWidth <= 960;
    stops = cards.map((c) =>
      narrow ? [innerWidth <= 600 ? 22 : 27, c.offsetTop + 34] : [c.offsetLeft + c.offsetWidth / 2, c.offsetTop - 40]
    );
    let d = `M${stops[0]}`;
    lengths = [0];
    for (let i = 1; i <= last; i++) {
      const [x, y] = stops[i - 1];
      const [toX, toY] = stops[i];
      const side = i % 2 ? 1 : -1;
      if (narrow) {
        d += `C${x + 14 * side} ${y + (toY - y) / 3} ${toX - 14 * side} ${toY - (toY - y) / 3} ${toX} ${toY}`;
      } else if (Math.abs(toY - y) < 5) {
        d += `C${x + (toX - x) / 3} ${y - 26 * side} ${toX - (toX - x) / 3} ${toY + 22 * side} ${toX} ${toY}`;
      } else {
        const edge = map.offsetWidth - 6;
        d += `C${x + 90} ${y - 8} ${edge} ${y - 10} ${edge} ${y + 70}V${toY - 70}C${edge} ${toY + 10} ${toX + 90} ${toY + 8} ${toX} ${toY}`;
      }
      done.setAttribute("d", d);
      lengths[i] = done.getTotalLength();
    }
    dashed.setAttribute("d", d);
    done.style.strokeDasharray = `${lengths[last]} ${lengths[last] + 20}`;
    paint();
  };

  const paint = () => {
    const i = Math.min(last - 1, Math.floor(position));
    const length = lengths[i] + (lengths[i + 1] - lengths[i]) * (position - i);
    const point = done.getPointAtLength(length);
    done.style.strokeDashoffset = lengths[last] - length;
    rider.style.transform = `translate(${point.x}px, ${point.y}px)`;
    const now = Math.floor(position + 0.04);
    cards.forEach((card, k) => {
      card.classList.toggle("on", k <= now);
      card.classList.toggle("now", k === now);
    });
    map.classList.toggle("sent", now >= 2);
    map.classList.toggle("invited", now >= last);
  };

  // The position that the current scroll asks for
  const target = () => {
    if (calm) return last;
    if (getComputedStyle(stage).position === "sticky") {
      const box = run.getBoundingClientRect();
      const scrolled = Math.max(0, Math.min(1, -box.top / (box.height - innerHeight))) * (last + 0.6);
      const card = Math.floor(scrolled);
      const part = Math.max(0, (scrolled - card - 0.4) / 0.6); // rests at each card before moving on
      return Math.min(last, card + part * part * (3 - 2 * part));
    }
    const y = innerHeight * 0.58 - map.getBoundingClientRect().top;
    if (innerWidth > 960) return Math.max(0, Math.min(last, (y / map.offsetHeight) * (last + 1)));
    if (y <= stops[0][1]) return 0;
    const next = stops.findIndex((stop) => y < stop[1]);
    return next < 0 ? last : next - 1 + (y - stops[next - 1][1]) / (stops[next][1] - stops[next - 1][1]);
  };

  const step = () => {
    const goal = target();
    const gap = goal - position;
    position = calm || Math.abs(gap) < 0.002 ? goal : position + Math.max(-0.07, Math.min(0.07, gap * 0.16));
    paint();
    frame = position === goal ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  const resized = new ResizeObserver(() => {
    layOut();
    wake();
  });
  resized.observe(map); // also runs once at the start
  addEventListener("scroll", wake, { passive: true });
  return () => {
    resized.disconnect();
    removeEventListener("scroll", wake);
    cancelAnimationFrame(frame);
  };
}
