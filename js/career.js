// Experience as a career path: a vertical line of stops, newest at the top, beside the chosen role's card.
// Motion adapted from Magic UI (magicui.design), rewritten without React:
//  - animated beam: a soft light travels down the line; the line also fills as the section scrolls past
//  - border beam: a light runs round the open role's card
//  - magic card: a spotlight follows the pointer over the card
//  - blur fade: stops arrive out of a blur the first time they are seen
// The old bar timeline stays in the page (it is what shows without scripting) and keeps doing the picking:
// a stop presses that row's button, so explore.js and showcase.js work unchanged.
(() => {
  const gantt = document.querySelector(".gantt"), roles = document.querySelector(".roles");
  if (!gantt || !roles || !gantt.classList.contains("is-explore")) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // one result per role for the stop itself (from the text on the page)
  const CHIP = {
    "exp-prenten": ">30 kg sensor rig", "exp-nsw": "200 N foam test jig", "exp-robothink": "EEG rover lesson",
    "exp-syrma": "40% lower trolley cost", "exp-neuro": "30% lighter enclosures", "exp-metal": "Cobot fixture",
  };
  const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const now = new Date();
  const parse = (s) => {
    const m = /(\w{3}) (\d{4})/.exec(s); if (!m) return null;
    return { y: +m[2], m: MON[m[1]] };
  };
  const span = (txt) => {
    const [a, b] = txt.split(/\s+to\s+/);
    // "Sep to Oct 2025" style is not used here; every range has a year on each side or "now"
    const s = parse(a), e = /now/.test(b || "") ? { y: now.getFullYear(), m: now.getMonth() } : parse(b || "");
    if (!s || !e) return { start: s, months: 0 };
    return { start: s, months: (e.y - s.y) * 12 + (e.m - s.m) + 1 };
  };
  const howLong = (n) => { const y = Math.floor(n / 12), m = n % 12; return [y ? `${y} yr` : "", m ? `${m} mo` : ""].filter(Boolean).join(" ") || "1 mo"; };

  // read the bar timeline
  const rows = [...gantt.querySelectorAll(".gantt__row:not(.gantt__row--ruler)")].map((row) => {
    const name = row.querySelector(".gantt__name"), dates = name.querySelector("span")?.textContent.trim() || "";
    const org = (name.querySelector(".gantt__pick")?.childNodes[0] || name.childNodes[0]).textContent.trim();
    const bar = row.querySelector(".gantt__bar");
    const kind = bar.classList.contains("gantt__bar--now") ? "now" : bar.classList.contains("gantt__bar--study") ? "study"
      : bar.classList.contains("gantt__bar--side") ? "side" : "work";
    const id = row.dataset.role || "", role = id && document.getElementById(id);
    return { row, id, org, dates, kind, title: role ? role.querySelector("h3").textContent : kind === "study" ? "Master of Engineering, Mechatronics" : "Campus ambassador", ...span(dates) };
  }).filter((r) => r.kind === "work" || r.kind === "now") // only jobs: study and volunteering are not on the path
    .sort((a, b) => (b.start.y * 12 + b.start.m) - (a.start.y * 12 + a.start.m));

  /* ---------- the path ---------- */
  const path = el("div", "path"), rail = el("div", "path__rail"), fill = el("div", "path__fill"), beam = el("div", "path__beam");
  rail.append(fill, beam); path.append(rail);
  const list = el("ol", "path__stops"); path.append(list);
  let lastYear = null;
  rows.forEach((r, i) => {
    const li = el("li", `stop stop--${r.kind}`); li.style.setProperty("--i", i);
    const inner = r.id ? el("button", "stop__btn") : el("div", "stop__btn");
    if (r.id) { inner.type = "button"; inner.setAttribute("aria-controls", r.id); }
    inner.append(el("span", "stop__dot"));
    const txt = el("span", "stop__txt");
    // compact: company and its result on one line, dates and length under it (the title is on the card)
    const top = el("span", "stop__top"); top.append(el("span", "stop__org", r.org));
    if (CHIP[r.id]) top.append(el("span", "stop__chip", CHIP[r.id]));
    txt.append(top, el("span", "stop__when", `${r.dates.replace(" to ", " – ")} · ${howLong(r.months)}`));
    if (r.kind === "study" || r.kind === "side") txt.append(el("span", "stop__tag", r.kind === "study" ? "Study" : "Volunteering"));
    inner.append(txt); li.append(inner); list.append(li);
    if (r.id) inner.addEventListener("click", () => {
      r.row.querySelector(".gantt__pick")?.click();
      if (matchMedia("(max-width: 64rem)").matches) document.getElementById(r.id).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    r.li = li;
  });

  // lay out: path on the left, the role card on the right; the bars and the "show all" switch step aside
  const grid = el("div", "exp__grid");
  gantt.before(grid); grid.append(path, roles);
  gantt.classList.add("is-replaced");
  document.querySelector(".roles__all")?.classList.add("is-replaced");
  roles.classList.add("is-path");

  /* ---------- keep the path in step with the chosen role ---------- */
  const beamCard = (role) => {
    if (!role || role.querySelector(":scope > .bb")) return;
    const bb = el("div", "bb"); bb.setAttribute("aria-hidden", "true"); bb.append(el("div", "bb__dot")); role.append(bb);
  };
  let sync = () => {
    const on = gantt.querySelector(".gantt__row.is-on")?.dataset.role;
    rows.forEach((r) => r.li.classList.toggle("is-on", r.id === on));
    beamCard(on && document.getElementById(on));
  };
  // the card lines up with the chosen stop, so it sits next to the company name instead of at the top
  const wide = matchMedia("(min-width: 64.01rem)");
  const place = () => {
    const stop = rows.find((r) => r.li.classList.contains("is-on"))?.li, card = roles.querySelector(":scope > .role.is-on");
    if (!wide.matches || !stop || !card) { roles.style.transform = ""; return; }
    const top = stop.getBoundingClientRect().top - path.getBoundingClientRect().top;
    const room = Math.max(0, path.offsetHeight - card.offsetHeight);
    roles.style.transform = `translateY(${Math.round(Math.max(0, Math.min(top - 8, room)))}px)`;
  };
  const sync0 = sync;
  sync = () => { sync0(); place(); };
  if ("ResizeObserver" in window) new ResizeObserver(place).observe(roles);
  addEventListener("resize", place); wide.addEventListener?.("change", place);
  new MutationObserver(sync).observe(gantt, { subtree: true, attributes: true, attributeFilter: ["class"] });
  sync();
  // if a role is shown on its own ("show all" is hidden), make sure one is always picked
  if (!roles.classList.contains("is-picked")) gantt.querySelector("[data-role] .gantt__pick")?.click();

  /* ---------- magic card: spotlight follows the pointer ---------- */
  roles.addEventListener("pointermove", (e) => {
    const card = e.target.closest(".role"); if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`); card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------- the line fills as the path scrolls past ---------- */
  let ticking = false;
  const paint = () => {
    ticking = false;
    const r = path.getBoundingClientRect(), mid = innerHeight * 0.55;
    const k = Math.max(0, Math.min(1, (mid - r.top) / Math.max(1, r.height)));
    fill.style.transform = `scaleY(${k.toFixed(4)})`;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener("resize", paint); paint();

  /* ---------- blur fade: stops arrive the first time they are seen ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const items = [...list.children];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const k = items.indexOf(e.target);
      const a = e.target.animate([{ opacity: 0, filter: "blur(6px)", transform: "translateY(10px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }],
        { duration: 600, delay: Math.min(k, 8) * 60, easing: EASE, fill: "backwards" });
      setTimeout(() => { try { a.finish(); } catch {} }, 2000);
    }), { rootMargin: "0px 0px -6% 0px" });
    items.forEach((x) => { if (x.getBoundingClientRect().top > innerHeight) io.observe(x); });
  }
})();
