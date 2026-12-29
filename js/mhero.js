// Work-story hero for medical-device roles (<html data-hero="story">): instead of the robot, the first screen
// shows what I did on real projects, chapter by chapter, around a 3D model of each device.
// Models are my own simplified outer shapes, never employer CAD. Facts come from the Experience section.
(() => {
  const stage = document.querySelector("[data-stage]");
  if (!stage) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const STORIES = [{
    id: "rfdev", model: "js/rfdev.glb?v=20261229f", org: "Syrma Johari Medtech", device: "RF microneedling device", short: "RF device (IEC)", link: "#exp-syrma",
    flags: [{ at: 2, bad: true, t: "Radiated emissions: fail" }, { at: 4, bad: false, t: "Passed on retest" }],
    docs: { at: 1, list: ["CCL", "Flammability", "Insulation diagram", "Hazard review", "Label durability"] },
    steps: [
      { k: "New factory", t: "The client moved manufacturing of an FDA-cleared 4 MHz RF microneedling device to Syrma. I prepared the mechanical evidence to re-verify the redesigned device to IEC 60601-1 and IEC 60601-1-2." },
      { k: "Safety evidence", t: "I prepared the critical components list, flammability declarations, the insulation diagram and a mechanical hazard review, and ran in-house IPA and water label-durability tests." },
      { k: "Emissions fail", t: "Some components became unavailable, the PCB was changed, and the device then failed radiated-emissions testing." },
      { k: "EMC fix", t: "I added a grounded copper coating on the inside of the plastic enclosure, redid the cable routing with short, tied-down runs, and designed a sheet-metal shielding cage bonded to case ground, with holes and slots sized to EMC aperture rules." },
      { k: "Passed on retest", t: "The device passed on retest, and my changes and the pass report were used as evidence in the audits. Paint masking kept ground continuity at bonding points, and an ESD shield went behind the display." },
    ],
  }, {
    id: "fundus", model: "js/fundus.glb?v=20261229f", org: "Syrma Johari Medtech", device: "Handheld fundus camera", short: "Fundus camera", link: "#exp-syrma",
    flags: [{ at: 4, bad: true, t: "30% FQC fail: lenses" }],
    docs: { at: 2, list: ["IIP", "QCP", "BOM", "WI", "FQC", "V&amp;V", "PFMEA"] },
    steps: [
      { k: "Prototype DFM", t: "At prototype stage I ran full DFM on every plastic and machined part: tolerances, wall thickness, shrinkage marks, filling and material flow." },
      { k: "T1 and FAI", t: "After T1 samples I ran the FAI, worked with vendors on burn spots, flow and discolouration, weighed each fix against mould cost and took the changes to the client for approval." },
      { k: "Documentation", t: "I wrote the IIP, QCP and BOMs, work instructions, pre-QC and FQC plans, V&V for the device and its jigs and fixtures, the risk management plan, risk assessment and a PFMEA." },
      { k: "Cleanroom build", t: "I assembled the prototypes in the cleanroom and trained the production team to build the device." },
      { k: "Lens failures", t: "In production, 30% of units failed FQC. I traced it to the lenses, found the root cause at the vendor (a machinery and process change, undertrained staff), returned the batch and moved to the backup lens maker validated at pilot." },
    ],
  }, {
    id: "aircal", model: "js/aircal.glb?v=20261229f", org: "NeuroEquilibrium", device: "Air caloric irrigator", short: "Air caloric irrigator", link: "#exp-neuro",
    flags: [{ at: 1, bad: false, t: "30% lighter" }],
    docs: { at: 4, list: ["DMR", "ISO 13485", "Drawing control"] },
    steps: [
      { k: "Hand sketches", t: "I led the industrial design of the air caloric irrigator, from hand sketches to the approved structural redesign." },
      { k: "Lighter enclosure", t: "I redesigned the Class I and II enclosures in SolidWorks and used FEA to cut component weight by 30%." },
      { k: "TPU grip", t: "I added a TPU grip to the handpiece. It makes the handpiece easier to hold and works as a thermal barrier." },
      { k: "Quieter airflow", t: "An MJF-printed nozzle and a BLDC pump that fits inside the enclosure reduced the pulsing sound in the patient's ear." },
      { k: "Clinical trials", t: "I worked with ENT surgeons and technicians in clinical trials, turned their feedback into design updates and kept the Device Master Records current under ISO 13485." },
    ],
  }, {
    id: "trolley", model: "js/trolley.glb?v=20261229f", org: "Syrma Johari Medtech", device: "Medical trolley", short: "Medical trolley", link: "#exp-syrma",
    flags: [{ at: 2, bad: false, t: "40% lower production cost" }],
    docs: { at: -1, list: [] },
    steps: [
      { k: "Hand-laid FRC", t: "The trolley's covers were made by manual FRC (fibre-reinforced composite) moulding." },
      { k: "Thermoformed covers", t: "I moved the covers to thermoforming, with little spend on tooling." },
      { k: "The result", t: "Production cost of the trolley fell by 40%." },
    ],
  }, {
    id: "bppv", model: "js/bppv.glb?v=20261229f", org: "NeuroEquilibrium", device: "BPPV headset", short: "BPPV headset", link: "#exp-neuro",
    flags: [],
    docs: { at: -1, list: [] },
    steps: [
      { k: "Foldable frame", t: "A foldable wearable for patients going through guided BPPV manoeuvres." },
      { k: "Self-tightening clips", t: "Self-tightening clips on the strap keep the headset in place while the head is moved through each position." },
      { k: "Head tracking", t: "An IMU in the top pod tracks head movement during the guided manoeuvres." },
    ],
  }];

  // ---------- markup ----------
  const sec = document.createElement("section");
  sec.className = "mhero"; sec.setAttribute("aria-labelledby", "mhero-title");
  sec.innerHTML = `
  <div class="mhero__frame">
    <div class="mhero__beam" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="mhero__grain" aria-hidden="true"></div>
    <div class="mhero__rail" aria-hidden="true"></div>
    <div class="mhero__marks" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor"/><path d="M12 2v20M2 12h20" stroke="currentColor"/></svg></div>
    <div class="mhero__intro">
      <p class="hello"><img class="hello__face" src="images/home/portrait.webp" width="320" height="320" alt="Kundan Singh Shekhawat"><span><span class="hello__hi">Hi, I’m Kundan.</span> <span class="hello__where">Robotics engineer at Prenten Robotics</span></span></p>
      <h1 id="mhero-title" data-mh-title></h1>
      <div class="actions"><a class="btn btn--pill" href="#experience">See my experience</a><a class="btn btn--pill btn--ghost" href="#work">Projects</a></div>
    </div>
    <p class="mhero__lead" data-mh-lead></p>
    <figure class="mstory">
      <div class="mstory__head"><p class="mstory__pickhint">Pick a device to see my part in it</p>
        <div class="mstory__pick" role="group" aria-label="Device">${STORIES.map((st, i) => `<button type="button" data-story="${i}" aria-pressed="${i === 0}"><span class="label">${st.org}</span>${st.short}</button>`).join("")}</div>
      </div>
      <div class="mstory__view" data-view>
        <p class="mstory__flag" data-mh-flag></p>
        <div class="mstory__docs" data-mh-docs></div>
      </div>
      <div class="mstory__panel">
        <ol class="mstory__steps" role="tablist" aria-label="Story steps" data-mh-steps></ol>
        <p class="mstory__text" data-mh-text aria-live="polite"></p>
        <figcaption class="mstory__note">My simplified model of the device's outer shape, not the production CAD. <a data-mh-link href="#experience">The full role</a></figcaption>
      </div>
    </figure>
  </div>`;
  stage.before(sec);

  // ---------- features: three glass cards over a blurred photo of my own work ----------
  const feat = document.createElement("section");
  feat.className = "mfeat"; feat.setAttribute("aria-labelledby", "mfeat-title");
  feat.innerHTML = `
  <div class="mfeat__frame">
    <div class="mfeat__bg" aria-hidden="true"></div>
    <div class="mfeat__head">
      <h2 id="mfeat-title">What I do</h2>
      <p>Take a device from concept to a part that builds the same way every time, <span>with the drawings, risk files and checks to prove it.</span></p>
    </div>
    <ul class="mfeat__cards">
      <li class="mcard">
        <p class="mcard__n">01 Design</p>
        <svg class="mcard__art mcard__draw" viewBox="0 0 240 120" aria-hidden="true">
          <path class="d-part" d="M40 30h110l20 20v40H40z"/><circle class="d-part" cx="85" cy="60" r="14"/><path class="d-centre" d="M85 40v40M65 60h40"/>
          <path class="d-dim" d="M40 102h130M40 97v10M170 97v10"/><path class="d-dim" d="M190 30v60M185 30h10M185 90h10"/>
          <rect class="d-fcf" x="120" y="4" width="90" height="16"/><path class="d-dim" d="M140 4v16M178 4v16"/><circle class="d-dim" cx="130" cy="12" r="4"/><path class="d-dim" d="M126 12h8M130 8v8"/>
        </svg>
        <h3>Design for manufacture</h3>
        <p>SolidWorks and Creo models, GD&amp;T drawings and DFM reviews on moulded, cast and machined parts.</p>
      </li>
      <li class="mcard">
        <p class="mcard__n">02 Compliance</p>
        <svg class="mcard__art mcard__risk" viewBox="0 0 240 110" aria-hidden="true"><rect x="30" y="8" width="32" height="18" rx="3" class=""/><rect x="66" y="8" width="32" height="18" rx="3" class=""/><rect x="102" y="8" width="32" height="18" rx="3" class=""/><rect x="138" y="8" width="32" height="18" rx="3" class=""/><rect x="174" y="8" width="32" height="18" rx="3" class="warm"/><rect x="30" y="30" width="32" height="18" rx="3" class=""/><rect x="66" y="30" width="32" height="18" rx="3" class=""/><rect x="102" y="30" width="32" height="18" rx="3" class=""/><rect x="138" y="30" width="32" height="18" rx="3" class="hot"/><rect x="174" y="30" width="32" height="18" rx="3" class="warm"/><rect x="30" y="52" width="32" height="18" rx="3" class=""/><rect x="66" y="52" width="32" height="18" rx="3" class=""/><rect x="102" y="52" width="32" height="18" rx="3" class="warm"/><rect x="138" y="52" width="32" height="18" rx="3" class="warm"/><rect x="174" y="52" width="32" height="18" rx="3" class="warm"/><rect x="30" y="74" width="32" height="18" rx="3" class=""/><rect x="66" y="74" width="32" height="18" rx="3" class="warm"/><rect x="102" y="74" width="32" height="18" rx="3" class="warm"/><rect x="138" y="74" width="32" height="18" rx="3" class="warm"/><rect x="174" y="74" width="32" height="18" rx="3" class="warm"/><text x="0" y="56" transform="rotate(-90 10 52)">Severity</text><text x="110" y="106">Occurrence</text></svg>
        <h3>Quality and compliance</h3>
        <p>DFMEA and PFMEA, ISO 14971 risk files, FAI, QCP and IIP, under ISO 13485.</p>
      </li>
      <li class="mcard">
        <p class="mcard__n">03 Production</p>
        <ol class="mcard__art mcard__gates" aria-hidden="true"><li>Proto</li><li>T0</li><li class="is-on">T1</li><li>FAI</li><li>Line</li></ol>
        <h3>Into production</h3>
        <p>Vendor fixes to T1, ECNs, work instructions, test jigs and fixtures, and training the line.</p>
      </li>
    </ul>
  </div>`;
  sec.after(feat);

  const $ = (q) => sec.querySelector(q);
  const text = $("[data-mh-text]"), list = $("[data-mh-steps]"), flag = $("[data-mh-flag]"), docs = $("[data-mh-docs]");
  const picks = [...sec.querySelectorAll("[data-story]")];
  const G = window.gsap;
  let part = null, si = 0, cur = 0, timer = 0, btns = [];
  const S = () => STORIES[si];

  const loadPart = () => new Promise((res) => {
    if (window.ksPart3d) return res();
    const sc = document.createElement("script"); sc.src = (stage.dataset.partSrc || "js/part3d.js") + "?v=20261229f"; sc.onload = res; document.head.append(sc);
  }).then(() => {
    part = window.ksPart3d($("[data-view]"), STORIES[0].model, STORIES[0].id);
    STORIES.forEach((st) => part.src(st.id, st.model));
    part.ready.then(() => (si === 0 ? go(cur) : part.show(S().id).then(() => go(cur))));
  });

  const renderStory = () => {
    const s = S();
    $("figure.mstory").setAttribute("aria-label", `${s.device}, ${s.org}: what I did`);
    $("[data-mh-link]").href = s.link;
    list.style.setProperty("--n", s.steps.length);
    list.innerHTML = s.steps.map((st, i) => `<li><button type="button" role="tab" class="mstory__step" data-step="${i}"><span class="mstory__n">0${i + 1}</span>${st.k}</button></li>`).join("");
    docs.innerHTML = s.docs.list.map((d) => `<span>${d}</span>`).join("");
    btns = [...list.querySelectorAll("[data-step]")];
    btns.forEach((b, i) => {
      b.addEventListener("click", () => go(i, true));
      b.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = (cur + d + btns.length) % btns.length; go(n, true); btns[n].focus(); } });
    });
  };

  function go(i, user) {
    const s = S(); cur = i;
    btns.forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; });
    text.textContent = s.steps[i].t;
    if (list.scrollWidth > list.clientWidth && btns[i]) list.scrollTo({ left: btns[i].parentElement.offsetLeft, behavior: reduce ? "auto" : "smooth" });
    if (G && !reduce) G.fromTo(text, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" });
    const f = s.flags.find((x) => x.at === i);
    flag.textContent = f ? f.t : ""; flag.className = "mstory__flag" + (f ? (f.bad ? " mstory__flag--bad" : " mstory__flag--good") + " is-on" : "");
    docs.classList.toggle("is-on", s.docs.at === i);
    if (G && !reduce && s.docs.at === i) G.from(docs.children, { y: 14, opacity: 0, duration: 0.6, delay: 0.8, stagger: 0.08, ease: "back.out(1.6)" });
    if (part && part.model === s.id) part.step(i, reduce);
    clearTimeout(timer);
    if (!user && !reduce) timer = setTimeout(() => (cur + 1 < s.steps.length ? go(cur + 1) : pick((si + 1) % STORIES.length)), 7500);
  }

  function pick(n, user) {
    si = n; cur = 0;
    picks.forEach((b, j) => b.setAttribute("aria-pressed", j === n));
    renderStory();
    if (part) part.show(S().id).then(() => go(0, user)); else go(0, user);
  }
  picks.forEach((b, i) => b.addEventListener("click", () => pick(i, true)));

  // ---------- show for story roles ----------
  const sync = () => {
    const on = document.documentElement.dataset.hero === "story";
    sec.hidden = !on; feat.hidden = !on; stage.hidden = on;
    if (on) {
      $("[data-mh-title]").textContent = document.querySelector("[data-title]")?.textContent || "";
      $("[data-mh-lead]").textContent = document.querySelector("[data-lead]")?.textContent || "";
      if (!sec.dataset.started) { sec.dataset.started = 1; renderStory(); go(0); loadPart(); }
    }
  };
  document.addEventListener("ks:hero", sync); sync();
})();
