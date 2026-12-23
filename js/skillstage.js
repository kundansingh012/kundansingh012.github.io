/* Skills cluster: hovering or focusing a skill fades a picture of the work behind it into the background,
   and each readout counts up once when the cluster comes into view. Everything is readable without this. */
(() => {
  const section = document.getElementById("skills");
  const list = section && section.querySelector("[data-tools]");
  if (!list) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tiles = () => [...list.querySelectorAll(":scope > .tile")];

  // A picture per project; a skill shows the project behind its first linked result, or its own fallback.
  const PIC = {
    "ball-beam": "images/work/ball-beam/apparatus-labelled.webp", thesis: "images/work/thesis/rover-nrf-link.webp", lane: "images/work/lane/robot-cad-render.webp",
    ros2: "images/work/ros2/slam-map.webp", iiot: "images/work/iiot/testbench.webp", plc: "images/work/plc/pneumatic-rig.webp", abb: "images/work/abb/workstation.webp", eeg: "images/work/eeg/rover.webp",
  };
  const FALLBACK = { cad: "lane", quality: null, mfg: null };
  const bg = document.createElement("div"); bg.className = "tools__bg"; bg.setAttribute("aria-hidden", "true");
  section.prepend(bg);
  const imgs = new Map();
  const pick = (t) => {
    const g = t.dataset.g;
    if (g in FALLBACK) return FALLBACK[g];
    for (const a of t.querySelectorAll("a")) { const m = (a.getAttribute("href") || "").match(/projects\/([a-z0-9-]+)\.html/); if (m && PIC[m[1]]) return m[1]; }
    return null;
  };
  const show = (key) => {
    if (key && !imgs.has(key)) { const i = new Image(); i.src = PIC[key]; i.alt = ""; i.decoding = "async"; bg.append(i); imgs.set(key, i); }
    for (const [k, i] of imgs) i.classList.toggle("is-on", k === key);
  };
  if (matchMedia("(hover: hover)").matches) {
    list.addEventListener("pointerover", (e) => { const t = e.target.closest(".tile"); if (t) show(pick(t)); });
    list.addEventListener("pointerleave", () => show(null));
  }
  list.addEventListener("focusin", (e) => { const t = e.target.closest(".tile"); if (t) show(pick(t)); });
  list.addEventListener("focusout", () => show(null));

  if (reduce || !("IntersectionObserver" in window)) return;
  const count = (el) => {
    const n = el.firstChild; if (!n || n.nodeType !== 3) return;
    const v = n.textContent.trim(), target = parseFloat(v), dec = (v.split(".")[1] || "").length;
    if (!isFinite(target) || target === 0) return;
    const t0 = performance.now(), D = 900;
    const step = (now) => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); n.textContent = k < 1 ? (target * e).toFixed(dec) : v; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) return; io.disconnect();
    tiles().forEach((t, i) => t.querySelectorAll(".tile__num").forEach((n) => setTimeout(() => count(n), i * 80))); }, { threshold: 0.35 });
  io.observe(list);
})();
