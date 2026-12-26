// Device and machine design work as cards: device, company, one result in large type, skill tags; the full
// description opens on request. Filter by company. Spotlight and blur fade adapted from Magic UI.
// Results and tags come from the description already on the page. Without scripting the plain list shows.
(() => {
  const list = document.querySelector(".devices__list");
  if (!list) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const D = {
    "Fundus camera": ["On time", "pilot build delivered", ["DFM", "PFMEA", "Test fixtures"]],
    "Heart rate sensor": ["First fit", "device and case fitted first time", ["Parametric CAD", "Vacuum casting"]],
    "Water caloric irrigator": ["23–48 °C", "water held by a Peltier module", ["Thermal design", "Liquid cooling", "Sensors"]],
    "Air caloric irrigator": ["Quieter", "less pulsing sound in the ear", ["MJF printing", "BLDC pump"]],
    "BPPV headset": ["Foldable", "with self-tightening strap clips", ["Wearable", "IMU"]],
    "DVA and REN wearables": ["No screws", "one printed in a single piece", ["Wearable", "3D printing"]],
    "Wear guide and adapter plates": ["Fewer rejects", "after GD&T from machine-shop margins", ["GD&T", "Casting drawings"]],
    "Impeller welding fixture": ["97%", "accuracy, against 80% by hand", ["Creo", "Creo CAM", "Fixtures"]],
  };
  const items = [...list.children];
  items.forEach((li, i) => {
    const org = li.querySelector(".label"), h = li.querySelector("h4"), desc = li.querySelector("p:not(.label)");
    const d = D[h.textContent.trim()]; if (!d) return;
    li.classList.add("dev"); li.dataset.org = org.textContent.trim();
    const big = el("p", "dev__big"); big.append(el("span", "dev__n", d[0]), el("span", "dev__l", d[1]));
    const tags = el("ul", "dev__tags"); d[2].forEach((t) => tags.append(el("li", null, t)));
    const more = el("button", "dev__more", "Details"); more.type = "button"; more.setAttribute("aria-expanded", "false");
    desc.id = `dev-desc-${i}`; more.setAttribute("aria-controls", desc.id); desc.classList.add("dev__desc"); desc.hidden = true;
    more.addEventListener("click", () => {
      const open = desc.hidden; desc.hidden = !open; more.setAttribute("aria-expanded", open); more.textContent = open ? "Close" : "Details";
      li.classList.toggle("is-open", open);
      if (open && !reduce) desc.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE });
    });
    h.after(big); big.after(tags); li.append(more);
    li.addEventListener("pointermove", (e) => { const r = li.getBoundingClientRect(); li.style.setProperty("--mx", `${e.clientX - r.left}px`); li.style.setProperty("--my", `${e.clientY - r.top}px`); });
  });
  list.classList.add("is-cards");

  // company filter
  const orgs = [...new Set(items.map((li) => li.dataset.org))];
  const bar = el("div", "dev__filter"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Filter by company");
  const pick = (o) => {
    [...bar.children].forEach((b) => b.setAttribute("aria-pressed", b.dataset.org === o));
    const shown = items.filter((li) => { const on = o === "*" || li.dataset.org === o; li.hidden = !on; return on; });
    if (!reduce) shown.forEach((li, k) => li.animate([{ opacity: 0, filter: "blur(4px)", transform: "translateY(8px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], { duration: 420, delay: k * 40, easing: EASE }));
  };
  [["*", `All ${items.length}`], ...orgs.map((o) => [o, `${o} (${items.filter((li) => li.dataset.org === o).length})`])].forEach(([o, t]) => {
    const b = el("button", "dev__fb", t); b.type = "button"; b.dataset.org = o; b.addEventListener("click", () => pick(o)); bar.append(b);
  });
  list.before(bar);
  bar.firstChild.setAttribute("aria-pressed", "true");

  // blur fade the first time the cards are seen
  if (!reduce && "IntersectionObserver" in window && list.getBoundingClientRect().top > innerHeight) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      items.forEach((li, k) => { const a = li.animate([{ opacity: 0, filter: "blur(6px)", transform: "translateY(12px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], { duration: 600, delay: k * 60, easing: EASE, fill: "backwards" }); setTimeout(() => { try { a.finish(); } catch {} }, 2200); });
    }, { threshold: 0.15 });
    io.observe(list);
  }
})();
