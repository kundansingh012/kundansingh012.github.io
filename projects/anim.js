// Opening animation on each project page: a short animated diagram of what the project does.
// Loops while it is on screen, with a Pause button; people who reduce motion see the last frame and can press Play.
(() => {
  const fig = document.querySelector("[data-anim]");
  if (!fig) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 600 400");
  svg.setAttribute("class", "anim__svg");
  svg.setAttribute("aria-hidden", "true");
  fig.querySelector(".anim__stage").append(svg);

  const el = (tag, attrs = {}, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.append(e);
    return e;
  };
  const txt = (x, y, s, cls = "a-label", anchor = "start", parent = svg) => { const t = el("text", { x, y, class: cls, "text-anchor": anchor }, parent); t.textContent = s; return t; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a)); // progress of t inside [a, b]
  const lerp = (a, b, t) => a + (b - a) * t;
  const pathLen = (pts) => { let L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; };
  const along = (pts, L, f) => { // point and heading at fraction f of a polyline
    const d = f * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++;
    const s = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), a = pts[i - 1], b = pts[i];
    return { x: lerp(a[0], b[0], s), y: lerp(a[1], b[1], s), h: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  const pts2d = (pts) => pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");

  const SCENES = {
    // Ball on a beam: the measured 0 to 40 mm step, 72% overshoot, settling in about 3 s
    "ball-beam"(D) {
      const cx = 300, cy = 170, half = 230; // beam half-length on screen = 87.5 mm
      const s = half / 87.5;
      el("path", { d: `M${cx - 18} ${cy + 70} L${cx} ${cy + 8} L${cx + 18} ${cy + 70} Z`, class: "a-fill-dim" });
      const beam = el("g");
      el("rect", { x: cx - half, y: cy - 4, width: half * 2, height: 8, rx: 2, class: "a-solid" }, beam);
      const target = el("line", { x1: cx + 40 * s, x2: cx + 40 * s, y1: cy - 50, y2: cy - 6, class: "a-accent" }, beam);
      txt(cx + 40 * s, cy - 58, "setpoint 40 mm", "a-label a-acc", "middle", beam);
      const ball = el("circle", { r: 13.5 * s * 0.6, cy: cy - 4 - 13.5 * s * 0.6, class: "a-ball" }, beam);
      // live trace of position against time
      const px = 70, py = 345, pw = 460, ph = 70;
      el("line", { x1: px, y1: py, x2: px + pw, y2: py, class: "a-rule" });
      el("line", { x1: px, y1: py - ph * (40 / 70), x2: px + pw, y2: py - ph * (40 / 70), class: "a-dash" });
      txt(px, py + 22, "ball position over 3 s", "a-label");
      const trace = el("polyline", { class: "a-trace", points: "" });
      const zeta = 0.104, wn = 13.2, wd = wn * Math.sqrt(1 - zeta * zeta);
      const x = (t) => 40 * (1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t)));
      const xdd = (t) => { const h = 1e-3; return (x(t + h) - 2 * x(t) + x(t - h)) / (h * h); };
      const peak = txt(px + pw, py - ph * (70 / 70) - 6, "overshoot 72%", "a-label a-acc", "end");
      return (t) => {
        const T = Math.min(3, t);
        const pos = x(T), theta = clamp(-xdd(T) / 1000 / 7.0 * 180 / Math.PI, -10, 10);
        beam.setAttribute("transform", `rotate(${(-theta).toFixed(2)} ${cx} ${cy})`);
        ball.setAttribute("cx", (cx + pos * s).toFixed(1));
        const pts = []; for (let k = 0; k <= 120; k++) { const tk = (k / 120) * T; pts.push([px + (tk / 3) * pw, py - (x(tk) / 70) * ph]); }
        trace.setAttribute("points", pts2d(pts));
        peak.style.opacity = T > 0.35 ? 1 : 0;
      };
    },

    // 4 m square: IMU-fused estimate stays on the square, wheel-only estimate drifts at each turn
    thesis(D) {
      const o = [170, 330], L = 260;
      const sq = [o, [o[0] + L, o[1]], [o[0] + L, o[1] - L], [o[0], o[1] - L], o];
      el("polyline", { points: pts2d(sq), class: "a-dash" });
      txt(o[0], o[1] + 26, "commanded square, 1 m sides", "a-label");
      // wheel-only: heading error grows by a few degrees at each turn
      const wheel = [o]; let p = [...o], h = 0;
      for (let i = 0; i < 4; i++) { h += -Math.PI / 2 * (i ? 1 : 0) - (i ? 0.09 : 0); p = [p[0] + L * Math.cos(h), p[1] + L * Math.sin(h)]; wheel.push(p); }
      const wL = pathLen(wheel), sL = pathLen(sq);
      const wLine = el("polyline", { class: "a-trace-dim", points: "" });
      const iLine = el("polyline", { class: "a-trace", points: "" });
      const bot = el("g");
      el("rect", { x: -11, y: -9, width: 22, height: 18, rx: 3, class: "a-solid" }, bot);
      el("path", { d: "M4 -5 L11 0 L4 5 Z", class: "a-acc-fill" }, bot);
      txt(46, 34, "IMU-fused estimate", "a-label a-acc");
      txt(46, 54, "wheel-only estimate", "a-label");
      el("line", { x1: 20, y1: 30, x2: 38, y2: 30, class: "a-trace" });
      el("line", { x1: 20, y1: 50, x2: 38, y2: 50, class: "a-trace-dim" });
      const res = txt(o[0] + L / 2, o[1] - L / 2 + 5, "", "a-big", "middle");
      return (t) => {
        const f = ease(seg(t, 0.2, D - 1.2));
        const draw = (pts, Ls, line) => { const q = []; for (let i = 0; i < pts.length; i++) { if (Ls[i] <= f * Ls[Ls.length - 1]) q.push(pts[i]); } const a = along(pts, Ls, f); q.push([a.x, a.y]); line.setAttribute("points", pts2d(q)); return a; };
        draw(wheel, wL, wLine);
        const a = draw(sq, sL, iLine);
        bot.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${(a.h * 180 / Math.PI).toFixed(1)})`);
        res.textContent = f >= 1 ? "0.4 cm error" : "";
      };
    },

    // Lane following: centre path between two taped lanes, pure pursuit to a look-ahead point
    lane(D) {
      const C = []; for (let i = 0; i <= 200; i++) { const u = i / 200; C.push([60 + u * 480, 200 + 70 * Math.sin(u * Math.PI * 2) * (0.6 + 0.4 * u)]); }
      const off = (k) => C.map((p, i) => { const q = C[Math.min(i + 1, C.length - 1)], r = C[Math.max(i - 1, 0)]; const dx = q[0] - r[0], dy = q[1] - r[1], n = Math.hypot(dx, dy) || 1; return [p[0] - (dy / n) * k, p[1] + (dx / n) * k]; });
      el("polyline", { points: pts2d(off(-42)), class: "a-tape" });
      el("polyline", { points: pts2d(off(42)), class: "a-tape" });
      txt(60, 100, "blue tape lanes", "a-label");
      const CL = pathLen(C);
      const done = el("polyline", { class: "a-trace", points: "" });
      const look = el("line", { class: "a-accent" });
      const lp = el("circle", { r: 4, class: "a-acc-fill" });
      const bot = el("g");
      el("rect", { x: -16, y: -13, width: 32, height: 26, rx: 4, class: "a-solid" }, bot);
      for (const [x, y] of [[-12, -15], [12, -15], [-12, 15], [12, 15]]) el("rect", { x: x - 6, y: y - 3, width: 12, height: 6, rx: 2, class: "a-fill-dim" }, bot);
      el("path", { d: "M8 -6 L16 0 L8 6 Z", class: "a-acc-fill" }, bot);
      txt(540, 340, "look-ahead 45 cm", "a-label a-acc", "end");
      return (t) => {
        const f = seg(t, 0.2, D - 0.4) * 0.92;
        const a = along(C, CL, f), b = along(C, CL, Math.min(1, f + 0.08));
        const q = []; for (let i = 0; i < C.length; i++) if (CL[i] <= f * CL[CL.length - 1]) q.push(C[i]); q.push([a.x, a.y]);
        done.setAttribute("points", pts2d(q));
        bot.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${(a.h * 180 / Math.PI).toFixed(1)})`);
        look.setAttribute("x1", a.x); look.setAttribute("y1", a.y); look.setAttribute("x2", b.x); look.setAttribute("y2", b.y);
        lp.setAttribute("cx", b.x); lp.setAttribute("cy", b.y);
      };
    },

    // ROS 2 mission: home, pickup, wait at the boom gate, drop, return through the gate, home
    ros2(D) {
      for (let x = 40; x <= 560; x += 40) el("line", { x1: x, y1: 40, x2: x, y2: 360, class: "a-grid" });
      for (let y = 40; y <= 360; y += 40) el("line", { x1: 40, y1: y, x2: 560, y2: y, class: "a-grid" });
      el("rect", { x: 40, y: 40, width: 520, height: 320, class: "a-wall" });
      el("line", { x1: 300, y1: 40, x2: 300, y2: 170, class: "a-wall" }); el("line", { x1: 300, y1: 230, x2: 300, y2: 360, class: "a-wall" });
      const W = { home: [90, 310], pick: [150, 100], gate: [270, 200], past: [340, 200], drop: [480, 110], back: [340, 200], before: [270, 200], end: [90, 310] };
      for (const [k, s] of [["home", "home"], ["pick", "pickup"], ["drop", "drop-off"]]) { el("circle", { cx: W[k][0], cy: W[k][1], r: 7, class: "a-way" }); txt(W[k][0] + 12, W[k][1] - 10, s, "a-label"); }
      const gate = el("line", { x1: 300, y1: 170, x2: 300, y2: 230, class: "a-gate" });
      txt(310, 160, "boom gate", "a-label a-acc");
      const route = [W.home, W.pick, W.gate, W.past, W.drop, W.back, W.before, W.end];
      const RL = pathLen(route);
      const beam = el("line", { class: "a-beam" });
      const bot = el("g");
      el("rect", { x: -13, y: -11, width: 26, height: 22, rx: 4, class: "a-solid" }, bot);
      el("path", { d: "M6 -5 L13 0 L6 5 Z", class: "a-acc-fill" }, bot);
      const status = txt(300, 388, "", "a-label", "middle");
      // time plan: move, pause at pickup, wait at gate, pause at drop, wait at gate, home
      const plan = [[0, 0], [1.4, RL[1]], [2.0, RL[1]], [3.0, RL[2]], [3.6, RL[2]], [4.1, RL[3]], [5.1, RL[4]], [5.6, RL[4]], [6.4, RL[5]], [6.9, RL[5]], [7.2, RL[6]], [8.3, RL[7]]];
      const sayAt = [[0, "navigating with Nav2"], [1.4, "picking up the block"], [2.0, "to the gate"], [3.0, "LiDAR: gate closed, waiting"], [3.4, "gate open, driving through"], [5.1, "placing the block"], [5.6, "back to the gate"], [6.4, "waiting for the gate"], [6.9, "returning home"], [8.3, "mission complete"]];
      return (t) => {
        let d = RL[7]; for (let i = 1; i < plan.length; i++) if (t < plan[i][0]) { const [t0, d0] = plan[i - 1], [t1, d1] = plan[i]; d = lerp(d0, d1, ease((t - t0) / (t1 - t0))); break; }
        const a = along(route, RL, d / RL[7]);
        bot.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${(a.h * 180 / Math.PI).toFixed(1)})`);
        const near = Math.abs(a.x - 300) < 70 && Math.abs(a.y - 200) < 40;
        const open = (t > 3.4 && t < 4.6) || (t > 6.75 && t < 7.6);
        gate.setAttribute("x2", open ? 350 : 300); gate.setAttribute("y2", open ? 175 : 230);
        beam.style.opacity = near ? 1 : 0;
        beam.setAttribute("x1", a.x); beam.setAttribute("y1", a.y); beam.setAttribute("x2", a.x + 28 * Math.cos(a.h)); beam.setAttribute("y2", a.y + 28 * Math.sin(a.h));
        let say = ""; for (const [t0, s] of sayAt) if (t >= t0) say = s; status.textContent = say;
      };
    },

    // Motor monitoring: vibration for each condition, RMS and crest factor, and the SVM's call
    iiot(D) {
      const CONDS = [["Healthy", 0.35, 0.05], ["Soft foot", 0.7, 0.35], ["Misalignment", 0.9, 0.12]];
      el("line", { x1: 40, y1: 150, x2: 560, y2: 150, class: "a-rule" });
      txt(40, 50, "vibration, one axis", "a-label");
      const wave = el("polyline", { class: "a-trace", points: "" });
      txt(40, 230, "RMS", "a-label"); txt(40, 280, "crest factor", "a-label");
      const rms = el("rect", { x: 40, y: 240, height: 14, width: 0, class: "a-acc-fill" });
      const crest = el("rect", { x: 40, y: 290, height: 14, width: 0, class: "a-fill-dim" });
      const call = txt(40, 370, "", "a-big");
      txt(560, 370, "SVM, 95.0% test accuracy", "a-label", "end");
      return (t) => {
        const i = Math.min(2, Math.floor(t / (D / 3))), [name, amp, spike] = CONDS[i];
        const ph = t * 9, pts = [];
        for (let k = 0; k <= 260; k++) {
          const x = k / 260, u = x * 40 + ph;
          let y = Math.sin(u) * amp * 0.6 + Math.sin(u * 2.03) * amp * (i === 2 ? 0.5 : 0.15);
          if (i === 1 && (Math.floor(u / 6.28) % 3 === 0) && (u % 6.28) < 0.5) y += spike * 3 * Math.sin(u * 13);
          y += Math.sin(u * 7.7 + k) * 0.05;
          pts.push([40 + x * 520, 150 - y * 70]);
        }
        wave.setAttribute("points", pts2d(pts));
        rms.setAttribute("width", (amp * 380).toFixed(0));
        crest.setAttribute("width", ((1.4 + spike * 3) * 120).toFixed(0));
        call.textContent = name;
      };
    },

    // Stormwater plant: fill, filter, UV, then irrigation or drain (never both)
    plc(D) {
      const tank = (x, label) => { el("rect", { x, y: 140, width: 90, height: 130, rx: 4, class: "a-wall" }); txt(x + 45, 295, label, "a-label", "middle"); return el("rect", { x: x + 3, y: 267, width: 84, height: 0, class: "a-water" }); };
      const t1 = tank(40, "Tank 1"), t2 = tank(190, "Tank 2, filter"), t3 = tank(400, "Tank 3");
      el("polyline", { points: "130,250 190,250", class: "a-pipe" });
      el("polyline", { points: "280,250 320,250 320,200 360,200 360,250 400,250", class: "a-pipe" });
      el("polyline", { points: "490,170 560,170", class: "a-pipe" }); el("polyline", { points: "490,255 560,255", class: "a-pipe" });
      const uv = el("circle", { cx: 340, cy: 200, r: 14, class: "a-uv" }); txt(340, 175, "UV", "a-label", "middle");
      const pump = el("circle", { cx: 160, cy: 250, r: 10, class: "a-valve" }); txt(160, 232, "pump", "a-label", "middle");
      const v3 = el("rect", { x: 515, y: 162, width: 16, height: 16, class: "a-valve" }); txt(560, 128, "irrigation", "a-label", "end");
      const v4 = el("rect", { x: 515, y: 247, width: 16, height: 16, class: "a-valve" }); txt(560, 288, "drain", "a-label", "end");
      const note = txt(300, 360, "", "a-label a-acc", "middle");
      el("polyline", { points: "40,110 130,110", class: "a-pipe" }); txt(40, 100, "stormwater in", "a-label");
      return (t) => {
        const L1 = ease(seg(t, 0.2, 2.2)) - 0.4 * ease(seg(t, 2.2, 4.0));
        const L2 = 0.7 * ease(seg(t, 2.2, 3.4)) - 0.4 * ease(seg(t, 3.6, 5.0));
        const L3 = ease(seg(t, 3.6, 6.0));
        for (const [r, L] of [[t1, L1], [t2, L2], [t3, L3]]) { const h = 124 * clamp(L); r.setAttribute("y", (267 - h).toFixed(1)); r.setAttribute("height", h.toFixed(1)); }
        const on = (c, b) => c.classList.toggle("is-on", b);
        on(pump, t > 2.2 && t < 5.2); on(uv, t > 3.4);
        const full = L3 > 0.95;
        on(v3, t > 3.6 && !full); on(v4, full);
        note.textContent = full ? "Tank 3 full: drain open, irrigation shut" : t > 3.4 ? "UV on: water to irrigation" : t > 2.2 ? "pump on: through the filter" : "Tank 1 filling";
      };
    },

    // ABB arm: a two-link sketch of the arm writing my name with the pen tool
    abb(D) {
      const G = { // letters as polylines in a 1 x 1.4 box
        K: [[[0, 0], [0, 1.4]], [[0.8, 0], [0, 0.8]], [[0.3, 0.55], [0.85, 1.4]]],
        U: [[[0, 0], [0, 1.0], [0.15, 1.3], [0.4, 1.4], [0.65, 1.3], [0.8, 1.0], [0.8, 0]]],
        N: [[[0, 1.4], [0, 0], [0.8, 1.4], [0.8, 0]]],
        D: [[[0, 0], [0, 1.4], [0.4, 1.4], [0.7, 1.25], [0.85, 0.7], [0.7, 0.15], [0.4, 0], [0, 0]]],
        A: [[[0, 1.4], [0.42, 0], [0.84, 1.4]], [[0.17, 0.85], [0.67, 0.85]]],
      };
      const word = "KUNDAN", sc = 44, x0 = 140, y0 = 70, gap = 20;
      const strokes = []; let x = x0;
      for (const ch of word) { for (const s of G[ch]) strokes.push(s.map(([u, v]) => [x + u * sc, y0 + v * sc])); x += 0.85 * sc + gap; }
      txt(120, 38, "pen path, synced to RAPID", "a-label");
      el("rect", { x: 120, y: 50, width: 400, height: 100, class: "a-dash" });
      const ink = strokes.map(() => el("polyline", { class: "a-ink", points: "" }));
      const base = [330, 360], l1 = 150, l2 = 140;
      el("circle", { cx: base[0], cy: base[1], r: 18, class: "a-solid" });
      const arm1 = el("line", { class: "a-arm" }), arm2 = el("line", { class: "a-arm" });
      const j = el("circle", { r: 8, class: "a-fill-dim" }), tip = el("circle", { r: 5, class: "a-acc-fill" });
      const lens = strokes.map((s) => pathLen(s)); const total = lens.reduce((a, L) => a + L[L.length - 1], 0);
      return (t) => {
        let d = seg(t, 0.3, D - 0.5) * total, pen = strokes[0][0];
        strokes.forEach((s, i) => {
          const L = lens[i], len = L[L.length - 1];
          if (d >= len) { ink[i].setAttribute("points", pts2d(s)); if (d < len + 1e-6) pen = s[s.length - 1]; }
          else if (d > 0) { const f = d / len, a = along(s, L, f); const q = s.filter((_, k) => L[k] <= d); q.push([a.x, a.y]); ink[i].setAttribute("points", pts2d(q)); pen = [a.x, a.y]; }
          else ink[i].setAttribute("points", "");
          if (d >= len) pen = s[s.length - 1];
          d -= len;
        });
        // two-link inverse kinematics to the pen tip
        const dx = pen[0] - base[0], dy = pen[1] - base[1], r = Math.min(l1 + l2 - 1, Math.hypot(dx, dy));
        const c2 = (r * r - l1 * l1 - l2 * l2) / (2 * l1 * l2), q2 = Math.acos(clamp(c2, -1, 1));
        const q1 = Math.atan2(dy, dx) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2));
        const jx = base[0] + l1 * Math.cos(q1), jy = base[1] + l1 * Math.sin(q1);
        arm1.setAttribute("x1", base[0]); arm1.setAttribute("y1", base[1]); arm1.setAttribute("x2", jx); arm1.setAttribute("y2", jy);
        arm2.setAttribute("x1", jx); arm2.setAttribute("y1", jy); arm2.setAttribute("x2", pen[0]); arm2.setAttribute("y2", pen[1]);
        j.setAttribute("cx", jx); j.setAttribute("cy", jy); tip.setAttribute("cx", pen[0]); tip.setAttribute("cy", pen[1]);
      };
    },

    // EEG and EMG: focus drives forward, one arm turns, both arms reverse
    eeg(D) {
      txt(40, 40, "EEG, beta band", "a-label"); txt(40, 130, "EMG, left arm", "a-label"); txt(40, 205, "EMG, right arm", "a-label");
      const e1 = el("polyline", { class: "a-trace", points: "" }), e2 = el("polyline", { class: "a-trace-dim", points: "" }), e3 = el("polyline", { class: "a-trace-dim", points: "" });
      el("rect", { x: 40, y: 300, width: 220, height: 14, class: "a-wall" });
      const beta = el("rect", { x: 40, y: 300, width: 0, height: 14, class: "a-acc-fill" });
      el("line", { x1: 150, x2: 150, y1: 294, y2: 320, class: "a-rule" }); txt(40, 290, "beta power, threshold 5%", "a-label");
      el("rect", { x: 330, y: 40, width: 230, height: 320, class: "a-dash" });
      const bot = el("g");
      el("rect", { x: -16, y: -14, width: 32, height: 28, rx: 5, class: "a-solid" }, bot);
      el("rect", { x: -20, y: -10, width: 5, height: 20, class: "a-fill-dim" }, bot); el("rect", { x: 15, y: -10, width: 5, height: 20, class: "a-fill-dim" }, bot);
      el("path", { d: "M-6 -10 L0 -18 L6 -10 Z", class: "a-acc-fill" }, bot);
      const cmd = txt(445, 30, "", "a-label a-acc", "middle");
      // phases: [start, end, command]
      const P = [[0, 0.8, "stop"], [0.8, 3.2, "forward"], [3.2, 4.4, "turn"], [4.4, 5.6, "forward"], [5.6, 6.6, "reverse"], [6.6, 99, "stop"]];
      return (t) => {
        const ph = (P.find((p) => t >= p[0] && t < p[1]) || P[P.length - 1])[2];
        const wave = (line, y, amp, freq, burst) => { const q = []; for (let k = 0; k <= 200; k++) { const u = k / 200; const b = burst ? 1 : 0.25; q.push([40 + u * 240, y + Math.sin(u * freq + t * 12) * amp * b + Math.sin(u * 61 + t * 30) * 3 * b]); } line.setAttribute("points", pts2d(q)); };
        wave(e1, 80, ph === "forward" ? 22 : 8, 70, true);
        wave(e2, 165, 18, 140, ph === "turn" || ph === "reverse");
        wave(e3, 240, 18, 150, ph === "reverse");
        beta.setAttribute("width", ph === "forward" ? 180 : 60);
        // integrate the rover's pose from the phases
        let x = 445, y = 300, h = -Math.PI / 2, tt = 0;
        const step = 1 / 60;
        while (tt < Math.min(t, 7)) { const p = (P.find((q) => tt >= q[0] && tt < q[1]) || P[P.length - 1])[2];
          if (p === "forward") { x += Math.cos(h) * 45 * step; y += Math.sin(h) * 45 * step; }
          if (p === "turn") h += (Math.PI / 2) / 1.2 * step;
          if (p === "reverse") { x -= Math.cos(h) * 35 * step; y -= Math.sin(h) * 35 * step; }
          tt += step; }
        bot.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((h + Math.PI / 2) * 180 / Math.PI).toFixed(1)})`);
        cmd.textContent = { stop: "command 0: stop", forward: "focus: command 3, forward", turn: "left arm flex: turn", reverse: "both arms: reverse" }[ph];
      };
    },
    // Jetty control board: the power tree, drawn rail by rail as the board comes up from the battery
    pcb(D) {
      const box = (x, y, w, h, a, b) => { const r = el("rect", { x, y, width: w, height: h, rx: 6, class: "a-dash" }); const t1 = txt(x + w / 2, y + h / 2 - 3, a, "a-label", "middle"); const t2 = txt(x + w / 2, y + h / 2 + 15, b, "a-label a-acc", "middle"); return [r, t1, t2]; };
      const N = [
        { at: 0.0, parts: box(20, 170, 104, 60, "4S battery", "12.8 to 16.8 V") },
        { at: 0.5, parts: box(144, 170, 132, 60, "Fuse, P-FET, TVS", "reverse-proof") },
        { at: 1.4, parts: box(320, 40, 124, 56, "Jetson buck", "5 V, 5 A") },
        { at: 1.9, parts: box(320, 130, 124, 56, "Logic buck", "5 V, 3 A") },
        { at: 2.6, parts: box(470, 130, 110, 56, "LDO", "3.3 V") },
        { at: 1.6, parts: box(320, 330, 124, 50, "4 x DRV8874", "motor bridges") },
        { at: 2.9, parts: box(320, 240, 124, 56, "ATmega2560", "MCU 5 V, USB-C") },
        { at: 3.3, parts: box(470, 222, 110, 56, "BMI088 IMU", "3.3 V, I2C") },
      ];
      const W = [
        { at: 0.3, pts: [[124, 200], [144, 200]] },
        { at: 1.0, pts: [[276, 200], [296, 200], [296, 68], [320, 68]] },
        { at: 1.4, pts: [[296, 158], [320, 158]] },
        { at: 1.2, pts: [[296, 200], [296, 355], [320, 355]] },
        { at: 2.3, pts: [[444, 158], [470, 158]] },
        { at: 2.5, pts: [[382, 186], [382, 240]] },
        { at: 3.0, pts: [[525, 186], [525, 222]] },
      ].map((w) => ({ ...w, L: pathLen(w.pts), line: el("polyline", { class: "a-trace", points: "" }) }));
      const dots = W.map(() => el("circle", { r: 3.5, class: "a-acc-fill" }));
      const out = txt(300, 22, "", "a-label a-acc", "middle");
      return (t) => {
        N.forEach((n) => n.parts.forEach((e) => e.setAttribute("opacity", ease(seg(t, n.at, n.at + 0.4)).toFixed(3))));
        W.forEach((w, i) => {
          const f = ease(seg(t, w.at, w.at + 0.5));
          const L = w.L, d = f * L[L.length - 1];
          const q = w.pts.filter((_, k) => L[k] <= d); if (f > 0) { const a = along(w.pts, L, f); q.push([a.x, a.y]); }
          w.line.setAttribute("points", f > 0 ? pts2d(q) : "");
          // a pulse keeps running along each powered rail
          const on = f >= 1, a = along(w.pts, L, (t * 0.6 + i * 0.17) % 1);
          dots[i].setAttribute("cx", a.x.toFixed(1)); dots[i].setAttribute("cy", a.y.toFixed(1));
          dots[i].setAttribute("opacity", on ? 1 : 0);
        });
        out.textContent = t < 1.2 ? "battery in, protected" : t < 2.4 ? "two 5 V rails, one for the Jetson" : t < 3.4 ? "3.3 V for the IMU" : "every rail has a test point";
      };
    },
  };

  const name = fig.dataset.anim, DUR = { "ball-beam": 3.4, thesis: 6, lane: 6, ros2: 8.6, iiot: 6, plc: 6.6, abb: 6, eeg: 7.2, pcb: 4.2 }[name] || 5;
  if (!SCENES[name]) return;
  const draw = SCENES[name](DUR);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const btn = fig.querySelector("[data-replay]");
  const HOLD = 2.5; // seconds the finished diagram stays up before it plays again
  let start = 0, raf = 0, paused = reduce, shown = false;
  function tick(now) {
    if (!start) start = now;
    let t = (now - start) / 1000;
    if (t > DUR + HOLD) { start = now; t = 0; }
    draw(Math.min(t, DUR));
    raf = requestAnimationFrame(tick);
  }
  const run = () => { if (!raf && !paused && shown && !document.hidden) { start = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  draw(reduce ? DUR : 0);
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; if (shown) run(); else stop(); }, { threshold: 0.25 }).observe(fig);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : run()));
  if (btn) {
    const label = () => { btn.textContent = paused ? "Play" : "Pause"; btn.setAttribute("aria-pressed", String(paused)); };
    btn.hidden = false; label();
    btn.addEventListener("click", () => { paused = !paused; label(); paused ? stop() : run(); });
  }
  fig.classList.add("is-live");
})();
