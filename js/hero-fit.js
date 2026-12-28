// Keeps the hero intro (photo, headline, lead, button) fully on screen below the top bar.
// The intro is centred in the screen; a long role headline or a short screen could push the photo under the
// bar. This measures it and, if needed, scales it down a little (CSS zoom) and moves it below the bar.
(() => {
  const ch = document.querySelector(".ch--intro"), nav = document.querySelector(".nav");
  if (!ch || !nav) return;
  const GAP = 14;
  let raf = 0;
  function fit() {
    raf = 0;
    if (!document.documentElement.classList.contains("has-3d")) { ch.style.zoom = ""; ch.style.marginTop = ""; return; }
    ch.style.zoom = ""; ch.style.marginTop = "";
    const top = nav.getBoundingClientRect().bottom + GAP;
    const phone = getComputedStyle(ch).bottom !== "auto" && getComputedStyle(ch).top === "auto";
    let bottom = innerHeight - (phone ? parseFloat(getComputedStyle(ch).bottom) || 40 : GAP);
    // stay clear of the chapter names along the bottom when they sit under the intro
    const rail = document.querySelector(".stage__rail");
    if (rail) { const rr = rail.getBoundingClientRect(), cr = ch.getBoundingClientRect();
      if (rr.height && rr.left < cr.right && rr.right > cr.left && rr.top > top) bottom = Math.min(bottom, rr.top - GAP); }
    const room = bottom - top;
    const h = ch.getBoundingClientRect().height;
    let z = 1;
    if (h > room) { z = Math.max(0.62, room / h); ch.style.zoom = z.toFixed(3); }
    // still above the bar (centred and tall): push it down so the photo clears the bar
    const r = ch.getBoundingClientRect();
    if (r.top < top) ch.style.marginTop = `${((top - r.top) / z).toFixed(1)}px`;
    else if (r.bottom > bottom) ch.style.marginTop = `${(-(Math.min(r.bottom - bottom, r.top - top)) / z).toFixed(1)}px`;
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
  addEventListener("resize", later);
  document.addEventListener("ks:order", later); document.addEventListener("ks:hero", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  ch.querySelector("img")?.addEventListener("load", later);
  if ("ResizeObserver" in window) new ResizeObserver(later).observe(ch);
  // the 3D stage switches on (has-3d) and swaps its model after loading: refit when either happens
  const mo = new MutationObserver(later);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const stage = document.querySelector(".stage"); if (stage) mo.observe(stage, { attributes: true, attributeFilter: ["data-model", "class"] });
  later(); [400, 1200, 2500, 5000, 9000].forEach((t) => setTimeout(later, t));
})();
