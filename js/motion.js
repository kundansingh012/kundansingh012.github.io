// Site-wide motion on GSAP (ScrollTrigger, SplitText) and Lenis.
//  - Lenis: weighted, smooth wheel scrolling, so the scroll-driven pieces (the rover coming apart, the career
//    path filling) move evenly instead of in wheel-notch jumps. Touch scrolling stays native.
//  - Section headings rise into place line by line the first time they come into view.
// Everything is skipped with reduced motion; without scripting the page is complete and still.
(() => {
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  if (!gsap || !ScrollTrigger) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger, ...(SplitText ? [SplitText] : []));
  const EASE = "expo.out";

  // ---------- smooth scrolling ----------
  if (Lenis) {
    document.querySelectorAll("dialog, .nav__menu, .nav__sheet, [data-pdetail]").forEach((el) => el.setAttribute("data-lenis-prevent", ""));
    const navH = () => (document.querySelector(".nav")?.getBoundingClientRect().height || 68) + 12;
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: { offset: -navH() } });
    window.ksLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // pause while a dialog is open, so the page underneath stays put
    const sync = () => (document.querySelector("dialog[open]") ? lenis.stop() : lenis.start());
    new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  }

  // ---------- headings: lines rise out of a mask ----------
  const heads = [...document.querySelectorAll("#tools-title, #work-title, #recog-title, #bring-title, #exp-title, #certs-title, #contact-title, .devices > h3")]
    .filter((h) => !h.closest(".stage, dialog") && h.getBoundingClientRect().top > innerHeight * 0.9);
  const go = () => heads.forEach((h) => {
    if (!SplitText) return;
    const split = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "mo-line", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.09,
        scrollTrigger: { trigger: h, start: "top 88%", once: true } }) });
    h.dataset.split = "1"; return split;
  });
  (document.fonts?.ready || Promise.resolve()).then(go);

  // ---------- the lead paragraph under each heading follows a beat later ----------
  document.querySelectorAll("#tools-title + p, #work-title + p, #recog-title + p, #bring-title + p, #exp-title + p, #contact-title + p").forEach((p) => {
    if (p.closest(".stage") || p.getBoundingClientRect().top < innerHeight * 0.9) return;
    gsap.from(p, { opacity: 0, y: 16, duration: 0.9, ease: EASE, delay: 0.15, scrollTrigger: { trigger: p, start: "top 90%", once: true } });
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
