// Work-story hero for medical-device roles (<html data-hero="story">): instead of the robot, the first screen
// shows what I did on a project, chapter by chapter, around a 3D model of the device.
// Diagrams show the engineering idea, never employer geometry. Facts come from the Experience section.
(() => {
  const stage = document.querySelector("[data-stage]");
  if (!stage) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";

  const STORIES = [{
    id: "fundus", org: "Syrma Johari Medtech", device: "Handheld fundus camera", link: "#exp-syrma",
    steps: [
      { k: "Prototype DFM", t: "At prototype stage I ran full DFM on every plastic and machined part: tolerances, wall thickness, shrinkage marks, filling and material flow." },
      { k: "T1 and FAI", t: "After T1 samples I ran the FAI, worked with vendors on burn spots, flow and discolouration, weighed each fix against mould cost and took the changes to the client for approval." },
      { k: "Documentation", t: "I wrote the IIP, QCP and BOMs, work instructions, pre-QC and FQC plans, V&V for the device and its jigs and fixtures, the risk management plan, risk assessment and a PFMEA." },
      { k: "Cleanroom build", t: "I assembled the prototypes in the cleanroom and trained the production team to build the device." },
      { k: "Lens failures", t: "In production, 30% of units failed FQC. I traced it to the lenses, found the root cause at the vendor (a machinery and process change, undertrained staff), returned the batch and moved to the backup lens maker validated at pilot." },
    ],
  }];

  // ---------- markup ----------
  const sec = document.createElement("section");
  sec.className = "mhero"; sec.setAttribute("aria-labelledby", "mhero-title");
  const s = STORIES[0];
  sec.innerHTML = `
  <div class="container mhero__grid">
    <div class="mhero__intro">
      <p class="hello"><img class="hello__face" src="images/home/portrait.webp" width="320" height="320" alt="Kundan Singh Shekhawat"><span><span class="hello__hi">Hi, I’m Kundan.</span> <span class="hello__where">Robotics engineer at Prenten Robotics</span></span></p>
      <h1 id="mhero-title" data-mh-title></h1>
      <p class="mhero__lead" data-mh-lead></p>
      <div class="actions"><a class="btn" href="#experience">See my experience</a><a class="btn btn--quiet" href="#work">Projects</a></div>
    </div>
    <figure class="mstory" aria-label="${s.device}, ${s.org}: what I did">
      <div class="mstory__head"><p class="label">${s.org}</p><p class="mstory__dev">${s.device}</p></div>
      <div class="mstory__view" data-view>
        <p class="mstory__flag mstory__flag--bad" data-flag="4">30% FQC fail: lenses</p>
        <div class="mstory__docs" data-flag="2">${["IIP", "QCP", "BOM", "WI", "FQC", "V&amp;V", "PFMEA"].map((d) => `<span>${d}</span>`).join("")}</div>
      </div>
      <ol class="mstory__steps" role="tablist" aria-label="Story steps">
        ${s.steps.map((st, i) => `<li><button type="button" role="tab" class="mstory__step" data-step="${i}" aria-selected="${i === 0}"><span class="mstory__n">0${i + 1}</span>${st.k}</button></li>`).join("")}
      </ol>
      <p class="mstory__text" data-mh-text aria-live="polite">${s.steps[0].t}</p>
      <figcaption class="mstory__note">My simplified model of the device's outer shape, not the production CAD. <a href="${s.link}">The full role</a></figcaption>
    </figure>
  </div>`;
  stage.before(sec);

  const $ = (q) => sec.querySelector(q);
  const btns = [...sec.querySelectorAll("[data-step]")], text = $("[data-mh-text]");
  let part = null;
  const loadPart = () => new Promise((res) => {
    if (window.ksPart3d) return res();
    const sc = document.createElement("script"); sc.src = stage.dataset.partSrc || "js/part3d.js"; sc.onload = res; document.head.append(sc);
  }).then(() => { part = window.ksPart3d($("[data-view]"), "js/fundus.glb"); part.step(cur, reduce); });
  const apply = (i) => {
    sec.dataset.state = i;
    if (part) part.step(i, reduce);
  };
  const G = window.gsap;
  let cur = 0, timer = 0; const N = s.steps.length;
  const go = (i, user) => {
    cur = i; btns.forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; });
    text.textContent = s.steps[i].t;
    if (G && !reduce) G.fromTo(text, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" });
    apply(i);
    if (G && !reduce && i === 2) G.from(sec.querySelectorAll(".mstory__docs > *"), { y: 14, opacity: 0, duration: 0.6, delay: 0.8, stagger: 0.08, ease: "back.out(1.6)" });
    clearTimeout(timer); if (!user && !reduce) timer = setTimeout(() => go((cur + 1) % N), 7500);
  };
  btns.forEach((b, i) => {
    b.addEventListener("click", () => go(i, true));
    b.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = (cur + d + N) % N; go(n, true); btns[n].focus(); } });
  });

  // ---------- show for story roles ----------
  const sync = () => {
    const on = document.documentElement.dataset.hero === "story";
    sec.hidden = !on; stage.hidden = on;
    if (on) {
      $("[data-mh-title]").textContent = document.querySelector("[data-title]")?.textContent || "";
      $("[data-mh-lead]").textContent = document.querySelector("[data-lead]")?.textContent || "";
      if (!sec.dataset.started) { sec.dataset.started = 1; loadPart(); setTimeout(() => go(0), 300); }
    }
  };
  document.addEventListener("ks:hero", sync); sync();
})();
