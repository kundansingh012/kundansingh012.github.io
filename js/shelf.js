// Project shelf: the projects stand like tapes on a curved shelf. The middle one turns to show its
// cover; open it and a sheet grows out of the cover with the short version and a link to the full page.
// Built from the shelf in vhs-archive.html. It reads the project cards already in the page, so without
// scripting those cards show instead, and it follows the visitor's chosen order (visitor.js).
(() => {
  const root = document.querySelector("[data-shelf]");
  const list = document.querySelector("[data-cards]");
  const dlg = document.querySelector("[data-pdetail]");
  if (!root || !list || !dlg || typeof dlg.showModal !== "function" || !Element.prototype.animate) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const q = (s, r = root) => r.querySelector(s);
  const view = q("[data-view]"), stage = q("[data-stage]"), index = q("[data-index]"), idot = q("[data-idot]");
  const capKind = q("[data-cap-kind]"), capTitle = q("[data-cap-title]"), capLine = q("[data-cap-line]");
  const openBtn = q("[data-open-project]");
  const COPIES = 4, P = 1400; // four copies so the wrap happens out of sight, also on wide screens; P matches the CSS perspective

  /* ---------- projects, read from the cards ---------- */
  let items = [], tapes = [], N = 0, TOT = 0;
  function read() {
    return [...list.querySelectorAll(":scope > .card")].map((c) => {
      const img = c.querySelector("img");
      return {
        card: c,
        short: c.dataset.short,
        kind: c.querySelector(".card__kind").textContent.trim(),
        field: c.querySelector(".card__kind").textContent.split(",")[0].trim(),
        title: c.querySelector("h3").textContent.trim(),
        line: c.querySelector(".card__line").textContent.trim(),
        src: img.getAttribute("src"), w: +img.getAttribute("width"), h: +img.getAttribute("height"),
        photos: (() => { try { return JSON.parse(c.dataset.photos || "[]"); } catch { return []; } })(),
      };
    });
  }

  // one colour per kind of work, so the shelf reads by discipline at a glance (tokens in tokens.css)
  const CAT = [[/control/i, "control"], [/robotics,|thesis|team of three/i, "robotics"], [/vision|machine learning|iiot/i, "vision"],
               [/electronics|biosignal/i, "electronics"], [/industrial/i, "industrial"]];
  const catOf = (it) => (CAT.find(([re]) => re.test(it.kind || it.field || "")) || [0, "control"])[1];
  function legend() { // the colour key, next to the heading; only the kinds this shelf actually holds
    const head = root.closest(".work")?.querySelector(".work__head"); if (!head) return;
    head.querySelector(".shelf__legend")?.remove();
    const NAMES = { control: "Control", robotics: "Robotics", vision: "Vision and ML", electronics: "Electronics", industrial: "Industrial" };
    const have = new Set(items.map(catOf)), ul = document.createElement("ul");
    ul.className = "shelf__legend"; ul.setAttribute("aria-label", "Show projects by kind");
    Object.keys(NAMES).filter((k) => have.has(k)).forEach((k) => {
      const li = document.createElement("li"), bt = document.createElement("button");
      li.dataset.cat = k; bt.type = "button"; bt.textContent = NAMES[k];
      // each press turns the shelf to the next project of this kind
      bt.addEventListener("click", () => {
        const from = active < 0 ? 0 : active;
        for (let j = 1; j <= N; j++) { const i = (from + j) % N; if (catOf(items[i]) === k) { jumpTo(i); break; } }
      });
      li.append(bt); ul.append(li);
    });
    head.append(ul);
  }
  function build() {
    items = read(); N = items.length; TOT = N * COPIES; legend();
    stage.textContent = ""; tapes = [];
    for (let c = 0; c < COPIES; c++) items.forEach((it, i) => {
      const el = document.createElement("div");
      el.className = "tape"; el.dataset.cat = catOf(it);
      el.innerHTML = `<div class="tape__face tape__spine tone-${i % 3}"><span class="tape__no">${String(i + 1).padStart(2, "0")}</span><span class="tape__name"></span><span class="tape__field"></span></div>
        <div class="tape__face tape__cover"><span class="tape__pic"><img alt="" decoding="async"><img alt="" decoding="async" class="is-back"></span><span class="tape__ct"><span class="tape__ctt"></span><span class="tape__n"></span></span></div>
        <div class="tape__face tape__side" aria-hidden="true"><span class="tape__pic"><img alt="" decoding="async"></span><span class="tape__ct"><span class="tape__ctt"></span></span></div>`;
      el.querySelector(".tape__name").textContent = it.short;
      el.querySelector(".tape__field").textContent = it.field;
      el.querySelector(".tape__ctt").textContent = it.title;
      const im = el.querySelector("img"); im.src = it.src; im.width = it.w; im.height = it.h;
      // books right of the open one turn their other side to the viewer: show the cover there too
      const sd = el.querySelector(".tape__side"); sd.querySelector(".tape__ctt").textContent = it.title;
      const si = sd.querySelector("img"); si.src = it.src; si.width = it.w; si.height = it.h;
      if (it.photos.length > 1) el.querySelector(".tape__n").textContent = `1 / ${it.photos.length}`;
      const v = c * N + i;
      stage.append(el);
      tapes.push({ el, sp: el.children[0], cv: el.children[1], v, i, lift: 0, ph: 0 });
    });
    // the index along the bottom, in the same order
    index.querySelectorAll("li:not([data-idot])").forEach((e) => e.remove());
    items.forEach((it, i) => {
      const li = document.createElement("li");
      li.style.left = (N > 1 ? (i / (N - 1)) * 100 : 0) + "%";
      li.innerHTML = `<button type="button"><span class="shelf__num">${String(i + 1).padStart(2, "0")}</span><span class="shelf__short"></span></button>`;
      li.querySelector(".shelf__short").textContent = it.short;
      li.querySelector("button").addEventListener("click", () => jumpTo(i));
      index.append(li);
    });
    s = T = N; active = -1; // first project, middle copy
    measure(); kick();
  }

  /* ---------- geometry (same arc as the reference) ---------- */
  let H, ws, d, gap, W, U; const XS = [];
  const scl = (u) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6));
  const xsc = (u) => { const i = Math.min(XS.length - 1, (Math.abs(u) / 2) | 0); return Math.sign(u) * XS[i]; };
  function measure() {
    const probe = document.createElement("div"); probe.style.cssText = "position:absolute;height:var(--H)";
    view.append(probe); H = probe.getBoundingClientRect().height; probe.remove();
    ws = H * 0.19; d = H * 0.74; gap = H * 0.035; W = view.clientWidth;
    // the arc spreads to about the width of the section on wide screens, not only with the height
    U = W < 768 ? H * 1.05 : Math.max(H * 1.3, W * 0.4);
    // each project shows once: only the nearest copy of each tape is drawn, so on wide screens the nine
    // spines spread further apart to fill the arc instead of repeating
    // screen x along the arc is the integral of the depth scale, so spines pack tighter as they recede
    XS.length = 0; let acc = 0;
    for (let u = 0; u <= U * 4; u += 2) { XS.push(acc); acc += 2 / (1 + Math.pow(u / U, 1.6)); }
    // all N spines must be on screen at once: pick the widest gap that still puts the outermost spine
    // inside the section (clear of the arrows and the edge fade)
    if (N > 1 && W >= 768) {
      const rMax = Math.floor(N / 2), lim = W / 2 - Math.max(ws, W * 0.07);
      let lo = 0, hi = ws * 0.6;
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; gap = m; if (xsc(F(rMax)) <= lim) lo = m; else hi = m; }
      gap = lo;
    }
    stage.style.setProperty("--ws", ws + "px"); stage.style.setProperty("--d", d + "px");
  }
  const rel = (v, x) => { let r = (((v - x) % TOT) + TOT) % TOT; if (r >= TOT / 2) r -= TOT; return r; };
  // arc offset: spines step by (ws + gap); the open cover adds (d - ws) spread smoothly over |r| < 1
  const B = (r) => (Math.abs(r) >= 1 ? Math.sign(r) * 0.5 : (r + Math.sin(Math.PI * r) / Math.PI) / 2);
  const F = (r) => r * (ws + gap) + (d - ws + gap * 1.4) * B(r);
  const ss = (x) => x * x * (3 - 2 * x);

  /* ---------- state ---------- */
  let s = 0, T = 0, hover = -1, active = -1, dotPos = 0, raf = 0, last = 0, onScreen = false;
  let mx = 0, my = 0, inside = false, tiltX = 0, tiltY = 0, isOpen = false;
  const go = (t) => { T = t; kick(); };
  function jumpTo(i) { const base = Math.round(T); let r = (((i - base) % N) + N) % N; if (r > N / 2) r -= N; go(base + r); }

  /* ---------- caption: lines slide through a mask ---------- */
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  function swap(el, text, dir) {
    const olds = [...el.children], nu = document.createElement("span");
    nu.textContent = text; el.append(nu);
    if (!olds.length || reduce) { olds.forEach((o) => o.remove()); return; }
    const k = { duration: 650, easing: EASE, fill: "both" };
    nu.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: "translateY(0)" }], k);
    olds.forEach((old) => {
      if (old.dataset.out) return; old.dataset.out = 1;
      const from = getComputedStyle(old).transform; old.getAnimations().forEach((a) => a.cancel());
      old.animate([{ transform: from === "none" ? "translateY(0)" : from }, { transform: `translateY(${-dir * 105}%)` }], k).onfinish = () => old.remove();
    });
  }
  function setActive(i, dir) {
    if (i === active) return; active = i; const it = items[i];
    root.dataset.cat = catOf(it);
    swap(capKind, it.kind, dir); swap(capTitle, it.title, dir); swap(capLine, it.line, dir);
    index.querySelectorAll("button").forEach((b, k) => b.toggleAttribute("aria-current", k === i));
  }

  /* ---------- the front cover cycles through the project's photos ---------- */
  const CYCLE_MS = 3200;
  function showPhoto(tp, k) {
    const list = items[tp.i].photos; if (list.length < 2) return;
    k = ((k % list.length) + list.length) % list.length; tp.ph = k;
    const pic = tp.cv.querySelector(".tape__pic"), [a, b] = pic.querySelectorAll("img");
    const front = a.classList.contains("is-back") ? b : a, back = front === a ? b : a, p = list[k];
    tp.cv.querySelector(".tape__n").textContent = `${k + 1} / ${list.length}`;
    if (front.getAttribute("src") === p.s) return;
    const swap = () => { back.classList.remove("is-back"); front.classList.add("is-back"); };
    back.width = p.w; back.height = p.h;
    if (back.getAttribute("src") === p.s && back.complete) swap();
    else { back.onload = swap; back.src = p.s; }
  }
  const front = () => tapes.filter((tp) => Math.abs(rel(tp.v, s)) < 0.5);
  let cycleTimer = 0;
  function cycle() {
    clearInterval(cycleTimer);
    if (reduce || !onScreen || document.hidden) return;
    cycleTimer = setInterval(() => {
      if (isOpen || dragging || Math.abs(T - s) > 0.05) return;
      front().forEach((tp) => showPhoto(tp, tp.ph + 1));
    }, CYCLE_MS);
  }
  // a cover that leaves the front goes back to its lead photo
  function resetOthers() { tapes.forEach((tp) => { if (tp.ph && Math.abs(rel(tp.v, s)) >= 0.5) showPhoto(tp, 0); }); }

  /* ---------- which tape is under the pointer: test the faces' on-screen boxes, front-most first ---------- */
  function tapeAt(x, y) {
    let best = null, bestZ = -Infinity;
    for (const tp of tapes) {
      if (tp.el.style.visibility === "hidden") continue;
      const z = +tp.el.style.zIndex || 0;
      if (z <= bestZ) continue;
      const r = Math.abs(rel(tp.v, s)) < 0.5 ? tp.cv.getBoundingClientRect() : tp.sp.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { best = tp; bestZ = z; }
    }
    return best;
  }
  view.addEventListener("click", (e) => {
    if (dragMoved) return;
    const tp = tapeAt(e.clientX, e.clientY); if (!tp) return;
    const r = rel(tp.v, s);
    if (Math.abs(r) < 0.5) openDetail(); else go(Math.round(T + r));
  });

  /* ---------- input: buttons, keys, drag, sideways wheel ---------- */
  q("[data-prev]").addEventListener("click", () => go(Math.round(T) - 1));
  q("[data-next]").addEventListener("click", () => go(Math.round(T) + 1));
  openBtn.addEventListener("click", () => openDetail());
  view.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(Math.round(T) + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(T) - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(); }
  });
  let dragging = false, dragMoved = false, dx0 = 0, T0 = 0, wheelTimer, pid = null;
  view.addEventListener("pointerdown", (e) => { if (e.button) return; dragging = true; dragMoved = false; dx0 = e.clientX; T0 = T; pid = e.pointerId; });
  const endDrag = () => { if (!dragging) return; dragging = false; T = Math.round(T); kick(); setTimeout(() => (dragMoved = false)); };
  addEventListener("pointerup", endDrag); view.addEventListener("pointercancel", endDrag);
  view.addEventListener("pointermove", (e) => {
    const r = view.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; inside = true;
    if (!dragging) { const tp = tapeAt(e.clientX, e.clientY); hover = tp ? tp.v : -1; view.classList.toggle("is-over-tape", !!tp); }
    if (dragging && e.pointerId === pid) {
      const dx = e.clientX - dx0;
      if (Math.abs(dx) > 5 && !dragMoved) { dragMoved = true; try { view.setPointerCapture(pid); } catch {} }
      if (dragMoved) T = T0 - dx / (ws + gap);
    }
    kick();
  });
  view.addEventListener("pointerleave", () => { inside = false; hover = -1; kick(); });
  // Only sideways scrolling turns the shelf, so the page still scrolls normally past it.
  view.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); T += (e.deltaX / (ws + gap)) * 0.5; kick();
    clearTimeout(wheelTimer); wheelTimer = setTimeout(() => go(Math.round(T)), 160);
  }, { passive: false });

  /* ---------- the loop: runs only while on screen and moving ---------- */
  function kick() { if (!raf && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; kick(); cycle(); }).observe(root);
  document.addEventListener("visibilitychange", () => { kick(); cycle(); });
  addEventListener("resize", () => { measure(); kick(); });

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = reduce ? 1 : 1 - Math.exp(-dt * (dragging ? 18 : 5.2));
    s += (T - s) * k; if (Math.abs(T - s) < 1e-4) s = T;
    if (s > TOT * 4 || s < -TOT * 4) { const sh = Math.round(s / TOT) * TOT; s -= sh; T -= sh; }
    const ai = ((Math.round(s) % N) + N) % N;
    if (ai !== active) { setActive(ai, Math.sign(T - s) || 1); resetOthers(); cycle(); }

    // index dot glides between projects, and jumps across on the wrap from last to first
    const i0 = Math.floor(s), fr = s - i0, a = ((i0 % N) + N) % N;
    const target = a === N - 1 ? (fr < 0.5 ? a : 0) : a + fr;
    dotPos = Math.abs(target - dotPos) > 2 || reduce ? target : dotPos + (target - dotPos) * (1 - Math.exp(-dt * 14));
    idot.style.left = (N > 1 ? (dotPos / (N - 1)) * 100 : 0) + "%";

    // the open cover leans toward the pointer
    const ka = reduce ? 1 : 1 - Math.exp(-dt * 7), cx = W / 2, cy = view.clientHeight / 2, half = d * 0.55;
    const onCover = !reduce && inside && !isOpen && Math.abs(mx - cx) < half && Math.abs(my - cy) < H * 0.55 && Math.abs(T - s) < 0.3;
    const wantY = onCover ? ((mx - cx) / half) * 8 : 0, wantX = onCover ? (-(my - cy) / (H / 2)) * 5 : 0;
    tiltY += (wantY - tiltY) * ka; tiltX += (wantX - tiltX) * ka;
    view.classList.toggle("is-over-cover", onCover);

    let moving = Math.abs(T - s) > 1e-4 || Math.abs(wantY - tiltY) > 0.01 || Math.abs(wantX - tiltX) > 0.01 || Math.abs(target - dotPos) > 1e-3;
    for (const tp of tapes) {
      const r = rel(tp.v, s), ar = Math.abs(r);
      const o = ss(Math.max(0, 1 - ar)); // 0 spine, 1 cover
      const u = F(r);
      if (ar > N / 2 + 0.01) { tp.el.style.visibility = "hidden"; continue; }
      tp.el.style.visibility = "";
      tp.el.style.opacity = Math.min(1, (N / 2 + 0.01 - ar) / 0.5).toFixed(3); // fades only while it wraps to the other end
      const lift = tp.v === hover && ar > 0.5 && !isOpen ? 1 : 0;
      tp.lift += (lift - tp.lift) * (reduce ? 1 : 1 - Math.exp(-dt * 12));
      if (Math.abs(lift - tp.lift) > 1e-3) moving = true;
      const sc = scl(u), kk = 1 / sc; // place it at the depth that gives this on-screen scale
      const z = P * (1 - kk) + o * H * 0.1;
      const x = xsc(u) * kk, y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - tp.lift * H * 0.05) * kk;
      const rotY = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + tiltY * o, rotX = tiltX * o;
      tp.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      tp.el.style.zIndex = Math.round(3000 + z);
      tp.sp.style.setProperty("--shade", Math.min(0.6, o * 0.55 + (1 - sc) * 0.32).toFixed(3));
      tp.cv.style.setProperty("--shade", ((1 - o) * 0.82).toFixed(3));
    }
    if (moving || dragging) raf = requestAnimationFrame(frame);
  }

  /* ---------- detail sheet: grows out of the cover; the picture bleeds in like ink ---------- */
  const pd = (s) => dlg.querySelector(s);
  const pdImg = pd("[data-pd-img]"), pdSvg = pd("[data-pd-svg]"), blobs = pd("[data-pd-blobs]"), mask = pd("[data-pd-mask]");
  const BLOBS = [[150, 330, 0], [340, 600, 120], [250, 120, 220], [90, 760, 300], [400, 250, 360], [260, 860, 420], [230, 470, 180]];
  let inkStart = 0, inkR = 720;
  const coverBox = () => tapes.reduce((a, b) => (Math.abs(rel(b.v, s)) < Math.abs(rel(a.v, s)) ? b : a)).cv.getBoundingClientRect();
  const clipFrom = (r) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 4px)`;

  function openDetail() {
    if (isOpen || !N) return; isOpen = true; T = Math.round(T);
    const it = items[active], c = it.card;
    pd("[data-pd-kind]").textContent = it.kind;
    pd("[data-pd-title]").textContent = it.title;
    pd("[data-pd-line]").textContent = it.line;
    const copy = (sel, from) => { const src = c.querySelector(from); pd(sel).replaceChildren(...(src ? [...src.childNodes].map((n) => n.cloneNode(true)) : [])); };
    copy("[data-pd-part]", ".card__part");
    copy("[data-pd-skills]", ".card__skills");
    pd("[data-pd-nums]").replaceChildren(...[...c.querySelectorAll(".card__nums li")].map((li) => li.cloneNode(true)));
    const links = pd("[data-pd-links]"); links.replaceChildren(...[...c.querySelector(".card__links").children].map((a) => a.cloneNode(true)));
    links.querySelectorAll("a").forEach((a) => a.removeAttribute("tabindex"));
    // start on the photo the cover was showing
    pdItem = it; pdIx = (front()[0] || { ph: 0 }).ph || 0;
    setSheetPhoto(pdIx, false);
    const cr = coverBox();
    dlg.showModal();
    dlg.scrollTop = 0; pd("[data-pd-close]").focus({ preventScroll: true });
    dlg.animate([{ clipPath: clipFrom(cr) }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }],
      { duration: reduce ? 1 : 1000, easing: "cubic-bezier(.76,0,.18,1)", fill: "both" });
    dlg.querySelectorAll(".shelf__ln > span, .pdetail__nums li").forEach((el, i) =>
      el.animate([{ transform: "translateY(110%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
        { duration: reduce ? 1 : 800, delay: reduce ? 0 : 560 + i * 70, easing: EASE, fill: "both" }));
    inkStart = performance.now() + (reduce ? -5000 : 480);
    requestAnimationFrame(ink);
  }
  let pdItem = null, pdIx = 0;
  // picture at its own shape, never cropped; the ink reveal plays on opening, later photos fade in
  function setSheetPhoto(k, fade) {
    const list = pdItem.photos.length ? pdItem.photos : [{ s: pdItem.src, w: pdItem.w, h: pdItem.h, c: "" }];
    pdIx = ((k % list.length) + list.length) % list.length;
    const p = list[pdIx], sx = p.w / 474, sy = p.h / 900;
    pdSvg.setAttribute("viewBox", `0 0 ${p.w} ${p.h}`);
    pdImg.setAttribute("href", p.s); pdImg.setAttribute("width", p.w); pdImg.setAttribute("height", p.h);
    mask.setAttribute("x", -p.w * 0.4); mask.setAttribute("y", -p.h * 0.4); mask.setAttribute("width", p.w * 1.8); mask.setAttribute("height", p.h * 1.8);
    pd("[data-pd-disp]").setAttribute("scale", (120 * Math.max(sx, sy)).toFixed(0));
    inkR = Math.hypot(p.w, p.h) * 0.75;
    blobs.innerHTML = BLOBS.map(([x, y]) => `<circle cx="${(x * sx).toFixed(0)}" cy="${(y * sy).toFixed(0)}" r="${fade ? inkR.toFixed(0) : 0}" fill="#fff"/>`).join("");
    pd("[data-pd-cap]").textContent = p.c || "";
    pd("[data-pd-count]").textContent = list.length > 1 ? `Photo ${pdIx + 1} of ${list.length}` : "";
    dlg.querySelector(".pdetail__photo-bar").hidden = list.length < 2;
    if (fade && !reduce) pdSvg.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 380, easing: EASE });
  }
  pd("[data-pd-prev]").addEventListener("click", () => setSheetPhoto(pdIx - 1, true));
  pd("[data-pd-next]").addEventListener("click", () => setSheetPhoto(pdIx + 1, true));
  dlg.addEventListener("keydown", (e) => {
    if (e.target.closest("a")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); setSheetPhoto(pdIx + 1, true); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setSheetPhoto(pdIx - 1, true); }
  });

  function ink(now) {
    const t = now - inkStart;
    [...blobs.children].forEach((c, i) => {
      const p = Math.min(1, Math.max(0, (t - BLOBS[i][2]) / 1250));
      c.setAttribute("r", (inkR * (1 - Math.pow(1 - p, 3))).toFixed(1));
    });
    if (isOpen && t < 2400) requestAnimationFrame(ink);
  }
  function closeDetail() {
    if (!isOpen) return; isOpen = false;
    const a = dlg.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)" }, { clipPath: clipFrom(coverBox()) }],
      { duration: reduce ? 1 : 800, easing: "cubic-bezier(.76,0,.18,1)", fill: "both" });
    a.onfinish = () => {
      dlg.close();
      dlg.getAnimations().forEach((x) => x.cancel());
      dlg.querySelectorAll(".shelf__ln > span, .pdetail__nums li").forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
      openBtn.focus({ preventScroll: true });
      kick();
    };
  }
  pd("[data-pd-close]").addEventListener("click", closeDetail);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeDetail(); }); // Esc plays the close too

  /* ---------- start, and rebuild when the visitor's order changes ---------- */
  root.hidden = false;
  root.closest(".work").classList.add("has-shelf");
  build();
  document.addEventListener("ks:order", build);
})();
