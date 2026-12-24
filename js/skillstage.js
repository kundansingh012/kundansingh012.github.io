/* Skills: two skills at a time in large, readable panels (one on phones), with all nine listed beside them.
   The panels move to the next pair every 14 s (long enough to read it), holds while the pointer or focus is
   on the section, and only runs while it is on screen. "Hiring for" picks the order, so the most relevant
   skill comes first; it also follows the field chosen in the tailor bar at the top of the page.
   Without scripting the nine cells show as a plain grid. */
(() => {
  const section = document.getElementById("skills");
  const list = section && section.querySelector("[data-tools]");
  if (!list) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP = 14000;

  // Same orders as the tailor bar (visitor.js), so both pickers agree
  const ROLES = {
    all: { label: "Any role", order: ["cad", "embedded", "controls", "robotics", "automation", "quality", "software", "mfg", "lab"] },
    robotics: { label: "Robotics", name: "robotics", order: ["robotics", "embedded", "software", "controls", "cad", "automation", "lab", "mfg", "quality"] },
    mechanical: { label: "Mechanical", name: "mechanical design", order: ["cad", "mfg", "quality", "embedded", "controls", "automation", "robotics", "software", "lab"] },
    embedded: { label: "Embedded", name: "embedded software", order: ["embedded", "software", "lab", "controls", "robotics", "automation", "cad", "quality", "mfg"] },
    controls: { label: "Controls", name: "controls", order: ["controls", "embedded", "software", "robotics", "automation", "cad", "lab", "mfg", "quality"] },
    automation: { label: "PLC and automation", name: "PLC and automation", order: ["automation", "controls", "embedded", "robotics", "software", "cad", "lab", "quality", "mfg"] },
    product: { label: "Product development", name: "product development", order: ["quality", "cad", "mfg", "embedded", "lab", "controls", "software", "robotics", "automation"] },
  };
  const PIC = {
    cad: "images/work/lane/robot-cad-render.webp", embedded: "images/work/ball-beam/apparatus-labelled.webp",
    controls: "images/work/ball-beam/closed-loop-step-response.webp", robotics: "images/work/ros2/slam-map.webp",
    automation: "images/work/plc/pneumatic-rig.webp", software: "images/work/iiot/live-dashboard.webp",
    lab: "images/work/iiot/testbench.webp",
  };

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const tiles = () => [...list.querySelectorAll(":scope > .tile")];

  // Build: role picker, then a stage holding the feature panel and the list
  const head = section.querySelector(".tools__head");
  const roles = el("div", "tools__roles"); roles.setAttribute("role", "group"); roles.setAttribute("aria-label", "Hiring for");
  roles.append(el("span", "tools__roles-l", "Hiring for"));
  for (const [k, r] of Object.entries(ROLES)) { const b = el("button", "", r.label); b.type = "button"; b.dataset.role = k; b.setAttribute("aria-pressed", "false"); roles.append(b); }
  head.after(roles);
  const stage = el("div", "tools__stage");
  // Two panels side by side (one on phones), each with its own picture layer and timer bar
  const mkPanel = () => {
    const panel = el("div", "tools__feature");
    const pic = el("div", "tools__pic"); pic.setAttribute("aria-hidden", "true");
    const body = el("div", "tools__fbody");
    const bar = el("span", "tools__bar", "<span></span>"); bar.setAttribute("aria-hidden", "true");
    panel.append(pic, body, bar);
    return { panel, pic, body, bar, imgs: new Map() };
  };
  const panels = [mkPanel(), mkPanel()];
  panels[1].panel.classList.add("tools__feature--2");
  const duo = matchMedia("(min-width: 40.01rem)");
  const shown = () => (duo.matches ? 2 : 1);
  list.before(stage); stage.append(...panels.map((p) => p.panel), list);
  section.classList.add("is-feature");

  // Each list row gets a button that features its skill
  tiles().forEach((t) => {
    const b = el("button", "tile__pick"); b.type = "button";
    b.setAttribute("aria-label", "Show " + t.querySelector("h3").textContent.trim());
    b.addEventListener("click", () => { left = STEP; go(tiles().indexOf(t)); restart(); });
    t.append(b);
  });

  let role = "all", cur = 0;
  function fill(P, t, i, n, gap) {
    const g = t.dataset.g, r = ROLES[role];
    // The second panel keeps an empty line where the first shows "Most relevant", so both headings line up
    const fit = i === 0 && r.name ? `<p class="tools__fit">Most relevant for ${r.name} roles</p>` : gap ? `<p class="tools__fit tools__fit--gap" aria-hidden="true">Most relevant for ${r.name} roles</p>` : "";
    const used = t.querySelector(".tile__used").innerHTML.replace(/^\s*<span>Used in<\/span>\s*/, "");
    P.body.innerHTML = `<p class="tools__count">${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}</p>${fit}
      <h3 class="tools__fname">${t.querySelector("h3").textContent.trim()}</h3>
      <p class="tools__fwhat">${t.querySelector(".tile__what").innerHTML}</p>
      <ul class="tools__ftools" aria-label="Tools">${t.querySelector(".tile__tools").innerHTML}</ul>
      <p class="tools__fused"><span>Used in</span> ${used}</p>`;
    if (PIC[g] && !P.imgs.has(g)) { const im = new Image(); im.src = PIC[g]; im.alt = ""; im.decoding = "async"; P.pic.append(im); P.imgs.set(g, im); }
    for (const [k, im] of P.imgs) im.classList.toggle("is-on", k === g);
    if (!reduce) { P.body.classList.remove("is-in"); void P.body.offsetWidth; P.body.classList.add("is-in"); }
  }
  function render(i) {
    const ts = tiles(), n = ts.length; if (!ts[i]) return;
    const on = [];
    for (let k = 0; k < shown(); k++) { const j = (i + k) % n; on.push(j); fill(panels[k], ts[j], j, n, k > 0 && on[0] === 0 && !!ROLES[role].name); }
    ts.forEach((x, k) => { x.classList.toggle("is-on", on.includes(k)); x.querySelector(".tile__pick").setAttribute("aria-pressed", String(on.includes(k))); });
  }
  function go(i) { const n = tiles().length; cur = (i + n) % n; render(cur); }

  // Timer: advances only while on screen, not held, and the page is visible
  let t0 = 0, raf = 0, timer = 0, held = false, onScreen = false, left = STEP;
  const running = () => !reduce && !held && onScreen && !document.hidden;
  function paint() {
    cancelAnimationFrame(raf);
    const tick = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / STEP));
      panels.forEach((P) => { P.bar.firstChild.style.transform = `scaleX(${k.toFixed(4)})`; });
      if (running() && k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function restart() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    if (!running()) { if (left === STEP) panels.forEach((P) => { P.bar.firstChild.style.transform = "scaleX(0)"; }); return; }
    t0 = performance.now() - (STEP - left); paint();
    timer = setTimeout(() => { left = STEP; go(cur + shown()); restart(); }, left);
  }
  function hold(v) {
    if (v === held) return;
    if (v && running()) left = Math.max(1000, STEP - (performance.now() - t0));
    held = v; section.classList.toggle("is-held", v);
    restart();
  }
  stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold(true); });
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hold(false); });
  stage.addEventListener("focusin", () => hold(true));
  stage.addEventListener("focusout", (e) => { if (!stage.contains(e.relatedTarget)) hold(false); });
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; restart(); }, { threshold: 0.5 }).observe(stage);
  else onScreen = true;
  document.addEventListener("visibilitychange", restart);

  // Role: reorder the rows and feature the most relevant skill first
  // The industry from the first-visit questions moves its skills up, after the role's first pick (as in visitor.js)
  const IND = { medical: ["quality"], robotics: ["robotics"], industrial: ["automation", "mfg"] };
  const lead2 = (order, picks) => {
    if (!picks) return order;
    const first = order[0], ps = picks.filter((x) => x !== first);
    return [first, ...ps, ...order.filter((x) => x !== first && !ps.includes(x))];
  };
  function setRole(k, ind) {
    if (!ROLES[k]) k = "all";
    role = k;
    const order = lead2(ROLES[k].order, IND[ind]);
    tiles().sort((a, b) => order.indexOf(a.dataset.g) - order.indexOf(b.dataset.g)).forEach((t) => list.append(t));
    roles.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.role === k)));
    left = STEP; go(0); restart();
  }
  roles.addEventListener("click", (e) => { const b = e.target.closest("button[data-role]"); if (b) setRole(b.dataset.role); });
  const stored = () => { try { const s = JSON.parse(localStorage.getItem("ks-visitor")) || {}; if (s.field === "medical") { s.field = "product"; s.industry = s.industry || "medical"; } return s; } catch { return {}; } };
  const fromStore = () => { const s = stored(); setRole(ROLES[s.field] ? s.field : "all", s.industry); };
  document.addEventListener("ks:order", fromStore);

  duo.addEventListener("change", () => render(cur));
  fromStore();
})();
