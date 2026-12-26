// Less reading, more seeing: turns "What I bring" and Experience into numbers first, words on request.
//  - Each skill opens with its headline results (they count up), then one chip per place it was used;
//    picking a chip shows only that place's points.
//  - Each role opens with three results and the tools used; the full sentences sit behind "Read the details".
//  - Timeline bars grow in the first time the timeline is seen.
// Every figure here is taken from the text already on the page. Without scripting the full text shows.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // figure: [prefix, number or text, suffix, label]
  const SKILL_FIGS = {
    mechanical: [["", 30, "%", "lighter medical enclosures, using FEA"], ["", 40, "%", "lower production cost for a medical trolley"], [">", 30, " kg", "load rating of the K9 robot’s sensor rig"], ["", 200, " N", "load from a fully 3D-printed foam test jig"]],
    controls: [["", 72.9, "%", "overshoot modelled, against 72.4% measured on the rig"], ["", 200, " Hz", "inner beam-angle loop inside a 50 Hz ball loop"], ["", 0, "%", "steady-state wheel speed error after re-tuning"]],
    robotics: [["", 0.4, " cm", "odometry error after a 4 m square"], ["", 1.4, " cm", "final error on waypoint missions"], ["", 5.0, " cm", "homing error over 8 legs"]],
    embedded: [["", 400, " ms", "radio watchdog that stops the robot"], ["", 4, "", "microcontroller boards: Teensy, Mega, Nano 33 IoT, ESP32"], ["", 20, " s", "vibration features computed on the node"]],
    vision: [["", 95.0, "%", "fault classifier accuracy, against 90.6% for logistic regression"], ["", 14.9, " ms", "per image for the YOLO sign model on a Jetson Nano"], ["", 22.4, " fps", "for the whole lane program, web app streaming"]],
    automation: [["", 16, "", "PLC inputs from 4 pushbuttons, with interlocks"], ["", "IRB120", "", "real ABB robot, programmed offline in RAPID"], ["", 2, "", "HMI screens with alarm logging"]],
    medical: [["", "ISO 13485", "", "audit passed without issues"], ["", 30, "%", "lighter Class I and II enclosures"], ["", "TGA", "", "risk file, design history file, V&V protocols"]],
  };
  const ROLE_FIGS = {
    "exp-prenten": { figs: [[">", 30, " kg", "sensor rig load rating at 5 m/s"], ["<", 5, " min", "to mount the rig for travel"], ["", 5, "", "systems integrated on a K9 quadruped"]],
      tags: ["3D-printed rig", "LiDAR", "Cameras", "Robot networking", "Localisation", "CVAT"] },
    "exp-nsw": { figs: [["", 200, " N", "load from the 3D-printed foam test jig"], ["", "75 → 25", " mm", "foam compression the jig measures"], ["", "TGA", "", "risk file, design history file, V&V"]],
      tags: ["Test jig design", "Arduino Nano 33 IoT", "Posture monitoring", "Wheelchair seating", "TGA documentation"] },
    "exp-robothink": { figs: [["", 3, "", "ways of coding taught: Arduino, blocks, Python"], ["", "EEG", "", "and EMG rover build and lesson plan I designed"]],
      tags: ["Arduino", "Python", "Block coding", "Sensors", "Workshops"] },
    "exp-syrma": { figs: [["", 40, "%", "lower production cost for a medical trolley"], ["", "T1", "", "samples reached on fundus-camera parts"], ["", "ISO 13485", "", "audit passed without issues"]],
      tags: ["DFM", "DFMEA", "ISO 14971", "Thermoforming", "FAI and QCP", "ECN"] },
    "exp-neuro": { figs: [["", 30, "%", "lighter Class I and II enclosures, using FEA"], ["", "ENT", "", "surgeons in the clinical trials"], ["", "TPU", "", "handpiece grip for grip and heat"]],
      tags: ["SolidWorks", "FEA", "Industrial design", "Clinical trials", "ISO 13485"] },
    "exp-metal": { figs: [["", 3, "", "machine types: acoustic chambers, blast rooms, spray booths"], ["", "Cobot", "", "mounting fixture designed"], ["", "BOM", "", "materials, gearboxes and motors specified"]],
      tags: ["AutoCAD", "SolidWorks", "GA drawings", "Ventilation design", "Motor and gearbox sizing"] },
  };

  /* ---------- figures that count up ---------- */
  function figures(list) {
    const wrap = el("div", "figs");
    list.forEach(([pre, val, suf, label]) => {
      const f = el("div", "fig"), n = el("p", "fig__n"), l = el("p", "fig__l", label);
      if (pre) n.append(el("span", "fig__pre", pre));
      const v = el("span", "fig__v", typeof val === "number" ? fmt(val, val) : val);
      if (typeof val === "number") v.dataset.count = val;
      n.append(v); if (suf) n.append(el("span", "fig__suf", suf));
      f.append(n, l); wrap.append(f);
    });
    return wrap;
  }
  const dec = (x) => (String(x).split(".")[1] || "").length;
  const fmt = (x, like) => x.toFixed(dec(like));
  function play(root) {
    root.querySelectorAll("[data-count]").forEach((v, i) => {
      const end = +v.dataset.count;
      if (reduce) { v.textContent = fmt(end, v.dataset.count); return; }
      const t0 = performance.now() + i * 90, D = 900, done = () => { v.textContent = fmt(end, v.dataset.count); };
      const tick = () => {
        const k = Math.min(1, Math.max(0, (performance.now() - t0) / D)), e = 1 - Math.pow(1 - k, 3);
        v.textContent = fmt(end * e, v.dataset.count);
        if (k < 1) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
      setTimeout(done, D + i * 90 + 400); // always land on the real figure, even if frames are throttled
    });
    if (!reduce) root.querySelectorAll(".fig").forEach((f, i) =>
      f.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: i * 70, easing: EASE, fill: "backwards" }));
  }
  // play a block the first time it is on screen, and again whenever it is shown
  const seen = new WeakSet();
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !seen.has(e.target) && e.target.offsetParent) { seen.add(e.target); play(e.target); }
  }), { threshold: 0.3 }) : null;
  const watch = (n) => { if (io) io.observe(n); else play(n); };
  const replay = (n) => { seen.add(n); play(n); };

  /* ---------- What I bring ---------- */
  const skills = document.querySelector("[data-skills]");
  if (skills && skills.classList.contains("is-explore")) {
    skills.classList.add("is-show");
    skills.querySelectorAll(":scope > .skill").forEach((sk) => {
      const ul = sk.querySelector("ul"), panel = el("div", "skp");
      panel.id = `skp-${sk.dataset.skill}`;
      const figs = SKILL_FIGS[sk.dataset.skill];
      if (figs) panel.append(figures(figs));
      const chips = el("div", "skp__chips"); chips.setAttribute("role", "tablist"); chips.setAttribute("aria-label", "Where I used it");
      const card = el("div", "skp__card"); card.setAttribute("role", "tabpanel");
      const lis = [...ul.children];
      lis.forEach((li, i) => {
        const a = li.querySelector("a"), b = el("button", "skp__chip", a.textContent);
        b.type = "button"; b.setAttribute("role", "tab");
        b.dataset.kind = /^#exp-/.test(a.getAttribute("href")) ? "job" : "project";
        b.addEventListener("click", () => show(i, true));
        b.addEventListener("keydown", (e) => {
          const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
          e.preventDefault(); const j = (i + k + lis.length) % lis.length; chips.children[j].focus(); show(j, true);
        });
        chips.append(b);
      });
      function show(i, animate) {
        [...chips.children].forEach((c, j) => { c.setAttribute("aria-selected", j === i); c.tabIndex = j === i ? 0 : -1; });
        const li = lis[i], a = li.querySelector("a");
        const head = el("p", "skp__where"), go = el("a", "skp__go", /^#exp-/.test(a.getAttribute("href")) ? "See the role" : "See the project");
        go.href = a.getAttribute("href");
        head.append(el("span", "skp__place", a.textContent), go);
        const pts = el("div", "skp__pts");
        li.querySelectorAll(".skill__pts p").forEach((p) => { const x = el("p", "skp__pt"); x.innerHTML = p.innerHTML; pts.append(x); });
        card.replaceChildren(head, pts);
        if (animate && !reduce) [...card.children, ...pts.children].forEach((n, k) =>
          n.animate([{ opacity: 0, transform: "translateX(12px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: k * 50, easing: EASE, fill: "backwards" }));
      }
      const ask = el("p", "skp__ask label", "Where I used it");
      ask.append(el("span", "skp__key skp__key--job", "job"), el("span", "skp__key", "project"));
      panel.append(ask, chips, card);
      ul.after(panel);
      show(0, false);
      watch(panel);
    });
    // replay the figures when a skill is picked
    const repaint = () => { const on = skills.querySelector(":scope > .skill.is-on .skp"); if (on) replay(on); };
    skills.addEventListener("click", (e) => { if (e.target.closest(".skill__pick")) requestAnimationFrame(repaint); });
    skills.addEventListener("keydown", (e) => { if (/Arrow(Up|Down)/.test(e.key) && e.target.closest(".skill__pick")) requestAnimationFrame(repaint); });
  }

  /* ---------- Experience ---------- */
  const roles = document.querySelector(".roles"), gantt = document.querySelector(".gantt");
  if (roles) {
    roles.classList.add("is-show");
    const order = [...roles.querySelectorAll(":scope > .role")];
    order.forEach((r, idx) => {
      const d = ROLE_FIGS[r.id], ticks = r.querySelector(".ticks");
      const body = el("div", "role__body");
      if (d) {
        body.append(figures(d.figs));
        const tags = el("ul", "role__tags"); d.tags.forEach((t) => tags.append(el("li", null, t))); body.append(tags);
      }
      const more = el("button", "linkbtn role__more", `Read the details (${ticks.children.length} points)`);
      more.type = "button"; more.setAttribute("aria-expanded", "false");
      ticks.id = ticks.id || `${r.id}-ticks`; more.setAttribute("aria-controls", ticks.id);
      ticks.hidden = true;
      more.addEventListener("click", () => {
        const open = ticks.hidden; ticks.hidden = !open; more.setAttribute("aria-expanded", open);
        more.textContent = open ? "Hide the details" : `Read the details (${ticks.children.length} points)`;
        if (open && !reduce) [...ticks.children].forEach((n, k) => n.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: k * 50, easing: EASE, fill: "backwards" }));
      });
      // step to the next or previous role without going back up to the timeline
      const nav = el("div", "role__nav");
      const step = (k, label) => {
        const to = order[idx + k]; if (!to) return null;
        const b = el("button", "role__step", label); b.type = "button";
        const name = to.querySelector(".role__org").textContent.split(",")[0];
        b.append(el("span", "role__stepname", name));
        b.addEventListener("click", () => {
          const pick = gantt && gantt.querySelector(`[data-role="${to.id}"] .gantt__pick`);
          if (pick) pick.click();
          to.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
        });
        return b;
      };
      const later = step(-1, "← Later role"), earlier = step(1, "Earlier role →");
      if (later) nav.append(later); if (earlier) nav.append(earlier);
      ticks.before(body); ticks.after(more); more.after(nav);
      if (d) watch(body);
    });
    // replay the figures when a role is picked on the timeline
    if (gantt) gantt.addEventListener("click", () => requestAnimationFrame(() => {
      const on = roles.querySelector(":scope > .role.is-on .role__body"); if (on) replay(on);
    }));
  }

  /* ---------- the timeline draws itself ---------- */
  if (gantt && !reduce && io) {
    const bars = [...gantt.querySelectorAll(".gantt__bar")];
    const g = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; g.disconnect();
      const an = bars.map((b, i) => b.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 700, delay: 150 + i * 90, easing: EASE, fill: "backwards" }));
      setTimeout(() => an.forEach((a) => { try { a.finish(); } catch {} }), 2600); // never leave a bar undrawn
    }, { threshold: 0.35 });
    g.observe(gantt);
  }
})();
