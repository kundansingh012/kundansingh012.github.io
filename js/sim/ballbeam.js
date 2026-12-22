(function () {
const { createSim, GAINS, PARAMS, MEASURED_STEP, MEASURED_DT, MEASURED_STEP_AT } = window.BallBeam;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/* ── the live rig ───────────────────────────────────── */
const canvas = document.getElementById('rig');
let ctx = null, view = null, held = null;
const sim = createSim();
const s = sim.state;
const out = { x: document.getElementById('r-x'), t: document.getElementById('r-t'), th: document.getElementById('r-th'), pwm: document.getElementById('r-pwm') };
const BEAM_MM = 175, TRAVEL_MM = PARAMS.halfBeam * 1000, BALL_R_MM = 13.5;
let colours, geom, running = false, visible = false, last = 0, quietFor = 0, demoDone = false;

function readColours() {
  colours = { ink: css('--color-ink'), ink2: css('--color-ink-2'), muted: css('--color-muted'), rule: css('--color-rule'), rule2: css('--color-rule-2'), paper: css('--color-paper-3'), amber: css('--color-accent'), mono: `500 13px ${css('--font-outlier')}` };
}

function resize() {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pxPerMm = (r.width * 0.74) / BEAM_MM;
  geom = { w: r.width, h: r.height, cx: r.width / 2, cy: r.height * 0.46, k: pxPerMm };
  draw();
}

function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function draw() {
  if (!geom) return;
  const { w, h, cx, cy, k } = geom, th = s.th;
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'square';

  // stand and motor shaft
  ctx.strokeStyle = colours.rule2; ctx.lineWidth = 1;
  line(cx, cy, cx, h * 0.8); line(cx - 60, h * 0.8, cx + 60, h * 0.8);
  ctx.strokeStyle = colours.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.stroke();

  // the beam, rotated by the simulated angle
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(th);
  const half = (BEAM_MM / 2) * k;
  ctx.strokeStyle = colours.ink; ctx.lineWidth = 2;
  ctx.strokeRect(-half, -6, half * 2, 8);
  line(-half, -6, -half, -22); line(half, -6, half, -22);
  // target mark on the beam
  const tx = s.target * k;
  ctx.fillStyle = colours.ink2; ctx.beginPath(); ctx.moveTo(tx, 4); ctx.lineTo(tx - 6, 14); ctx.lineTo(tx + 6, 14); ctx.closePath(); ctx.fill();
  // the ball
  const bx = s.x * 1000 * k, br = BALL_R_MM * k;
  ctx.fillStyle = colours.amber; ctx.shadowColor = colours.amber; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(bx, -6 - br, br, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = colours.paper; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, -6 - br, br * 0.55, -2.4, -1.2); ctx.stroke();
  ctx.restore();

  // angle annotation
  ctx.strokeStyle = colours.rule2; ctx.lineWidth = 1;
  line(cx + 24, cy, cx + half + 24, cy);
  ctx.strokeStyle = colours.muted; ctx.beginPath(); ctx.arc(cx, cy, half * 0.55, 0, th, th < 0); ctx.stroke();
  ctx.fillStyle = colours.ink2; ctx.font = colours.mono; ctx.textBaseline = 'middle';
  ctx.fillText(`θ ${(th * 180 / Math.PI).toFixed(1)}°`, cx + half * 0.55 + 10, cy + (th >= 0 ? 14 : -14));

  // dimension string: the ball's travel
  const dy = h * 0.88, x0 = cx - TRAVEL_MM * k, x1 = cx + TRAVEL_MM * k;
  ctx.strokeStyle = colours.rule; ctx.lineWidth = 1;
  line(x0, dy, x1, dy);
  [x0, x1].forEach((x) => { line(x - 5, dy + 5, x + 5, dy - 5); line(x, dy - 12, x, dy + 6); });
  ctx.fillStyle = colours.ink2; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(`${(TRAVEL_MM * 2).toFixed(0)} mm of travel`, cx, dy - 6);
  ctx.textAlign = 'left'; ctx.fillText('−68.5', x0 + 8, dy - 6);
  ctx.textAlign = 'right'; ctx.fillText('+68.5', x1 - 8, dy - 6);
  ctx.textAlign = 'start';
}

function readout() {
  out.x.textContent = `${(s.x * 1000).toFixed(1)} mm`;
  out.t.textContent = `${s.target} mm`;
  out.th.textContent = `${(s.th * 180 / Math.PI).toFixed(1)}°`;
  out.pwm.textContent = `${Math.round(s.pwm)} PWM`;
}

function frame(now) {
  if (!running) return;
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  sim.advance(dt);
  draw(); readout();
  const calm = Math.abs(s.v) < 0.002 && Math.abs(s.w) < 0.01 && Math.abs(s.x * 1000 - s.target) < 6;
  quietFor = calm ? quietFor + dt : 0;
  if (quietFor > 1.5 || !visible) { running = false; return; }
  requestAnimationFrame(frame);
}

function kick() {
  if (reduce.matches) { sim.advance(6); readout(); if (view) view.wake(); else draw(); return; }
  quietFor = 0;
  if (view) { view.wake(); return; }
  if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}

function setTarget(mm, fromCard) {
  s.target = Math.max(-60, Math.min(60, Math.round(mm)));
  if (!fromCard) document.querySelectorAll('input[name="card"]').forEach((r) => { r.checked = false; });
  readout(); kick();
}

document.querySelectorAll('input[name="card"]').forEach((r) => r.addEventListener('change', () => setTarget(Number(r.value), true)));
document.getElementById('nudge').addEventListener('click', () => { s.v += (s.x > 0 ? -1 : 1) * 0.25; kick(); });

// the rig rendered from its CAD where WebGL runs, the line drawing where it does not
if (window.Rig3D && window.BallBeamCAD) {
  view = window.Rig3D.mount(canvas, {
    mode: 'case', state: s,
    step(dt) {
      if (reduce.matches && held == null) return false;
      if (held != null) { s.x = held / 1000; s.v = 0; }
      sim.advance(dt);
      if (held != null) { s.x = held / 1000; s.v = 0; }
      readout();
      return held != null || Math.abs(s.v) > 0.002 || Math.abs(s.w) > 0.01;
    },
    setTarget: (mm) => setTarget(mm),
    hold(mm) { held = mm; },
    fling(v) { s.v = v; },
  });
}
if (!view) {
  ctx = canvas.getContext('2d');
  let dragging = false;
  const toMm = (e) => (e.clientX - canvas.getBoundingClientRect().left - geom.cx) / geom.k;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); setTarget(toMm(e)); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) setTarget(toMm(e)); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  readColours();
  new ResizeObserver(resize).observe(canvas);
}
canvas.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setTarget(s.target + (e.key === 'ArrowRight' ? 5 : -5)); }
});

new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (!visible) return;
  if (!demoDone) {
    demoDone = true;
    // first view: show the NRMA card, the way the webcam would
    setTimeout(() => { const c = document.getElementById('c2'); c.checked = true; setTarget(30, true); }, reduce.matches ? 0 : 500);
  } else kick();
}, { threshold: 0.4 }).observe(canvas);
readout();

/* ── the step tuner ─────────────────────────────────── */
const svg = document.getElementById('chart');
const NS = 'http://www.w3.org/2000/svg';
const W = 800, H = 440, PAD = { l: 52, r: 70, t: 16, b: 36 }, T_END = 8, Y = [-20, 80];
const sx = (t) => PAD.l + (t / T_END) * (W - PAD.l - PAD.r);
const sy = (mm) => PAD.t + (1 - (mm - Y[0]) / (Y[1] - Y[0])) * (H - PAD.t - PAD.b);
const el = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
const path = (pts) => pts.map(([t, x], i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)},${sy(x).toFixed(1)}`).join('');

function runStep(gains) {
  const m = createSim(); Object.assign(m.state.gains, gains); m.state.target = 40;
  const pts = [[0, 0]];
  for (let i = 1; i <= T_END / MEASURED_DT; i++) { m.advance(MEASURED_DT); pts.push([i * MEASURED_DT, m.state.x * 1000]); }
  return pts;
}

const measured = MEASURED_STEP.slice(MEASURED_STEP_AT).map((x, i) => [i * MEASURED_DT, x]).filter(([t]) => t <= T_END);

function axes() {
  svg.replaceChildren();
  for (let mm = Y[0]; mm <= Y[1]; mm += 20) {
    svg.append(el('line', { class: 'axis', x1: PAD.l, x2: W - PAD.r, y1: sy(mm), y2: sy(mm) }));
    svg.append(el('text', { class: 'tick-label', x: PAD.l - 10, y: sy(mm) + 4, 'text-anchor': 'end' }, `${mm}`));
  }
  for (let t = 0; t <= T_END; t += 1) svg.append(el('text', { class: 'tick-label', x: sx(t), y: H - 10, 'text-anchor': 'middle' }, `${t} s`));
  svg.append(el('text', { class: 'tick-label', x: PAD.l - 10, y: PAD.t - 2, 'text-anchor': 'end' }, 'mm'));
  svg.append(el('line', { class: 'setpoint', x1: PAD.l, x2: W - PAD.r, y1: sy(40), y2: sy(40) }));
  svg.append(el('path', { class: 'measured', d: path(measured) }));
  const lastM = measured.at(-1);
  svg.append(el('text', { class: 'series-label series-label--measured', x: sx(lastM[0]) + 8, y: sy(lastM[1]) - 8 }, 'Rig'));
}

let modelPath, modelLabel;
function update() {
  const gains = { KpOut: +kp.value, KdOut: +kd.value, KpIn: +kpi.value };
  document.getElementById('o-kp').textContent = gains.KpOut.toFixed(2);
  document.getElementById('o-kd').textContent = gains.KdOut.toFixed(3);
  document.getElementById('o-kpi').textContent = gains.KpIn.toFixed(0);
  const pts = runStep(gains);
  const xs = pts.map((p) => p[1]);
  const peak = Math.max(...xs), tail = xs.slice(-20), final = tail.reduce((a, b) => a + b, 0) / tail.length;
  document.getElementById('m-peak').textContent = `${peak.toFixed(1)} mm`;
  document.getElementById('m-os').textContent = `${Math.max(0, (peak - 40) / 40 * 100).toFixed(1)} %`;
  document.getElementById('m-final').textContent = `${final.toFixed(1)} mm`;
  const clipped = pts.map(([t, x]) => [t, Math.max(Y[0], Math.min(Y[1], x))]);
  modelPath?.remove(); modelLabel?.remove();
  modelPath = el('path', { class: 'model', d: path(clipped) });
  const end = clipped.at(-1);
  modelLabel = el('text', { class: 'series-label series-label--model', x: sx(end[0]) + 8, y: sy(end[1]) + 18 }, 'Model');
  svg.append(modelPath, modelLabel);
}

const kp = document.getElementById('g-kp'), kd = document.getElementById('g-kd'), kpi = document.getElementById('g-kpi');
let queued = false;
const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; update(); }); };
[kp, kd, kpi].forEach((i) => i.addEventListener('input', () => { schedule(); Object.assign(s.gains, { KpOut: +kp.value, KdOut: +kd.value, KpIn: +kpi.value }); }));
document.getElementById('g-reset').addEventListener('click', () => {
  kp.value = GAINS.KpOut; kd.value = GAINS.KdOut; kpi.value = GAINS.KpIn;
  Object.assign(s.gains, GAINS); update();
});

axes(); update();
})();
