// "What role, which industry?": reorders projects, skills and sections for the visitor's role and industry.
// The choice stays in this browser only (localStorage). Without scripting the default order shows.
(() => {
  const KEY = "ks-visitor";
  const DEFAULT = {
    title: "Mechatronics engineer, from CAD to control.",
    lead: "Six years building medical devices and industrial machines, now a robotics engineer in Sydney. I design the hardware, write the firmware and tune the control.",
    tools: ["cad", "embedded", "controls", "robotics", "automation", "quality", "software", "mfg", "lab"],
    projects: ["ball-beam", "thesis", "lane", "pcb", "ros2", "iiot", "plc", "abb", "eeg"],
    skills: ["mechanical", "controls", "robotics", "embedded", "vision", "automation", "medical"],
    sections: ["work", "bring", "experience"],
  };
  const FIELDS = {
    mechatronics: {
      short: "Mechatronics engineer",
      title: "Mechatronics engineer, from CAD to control.",
      name: "mechatronics",
      lead: "The whole machine: the lane robot’s chassis in SolidWorks, its control board in KiCad, and the firmware and control loops that run it. Six years in medical devices and industrial machines before that.",
      tools: ["cad", "embedded", "software", "controls", "robotics", "mfg", "automation", "lab", "quality"],
      projects: ["lane", "pcb", "ball-beam", "thesis", "ros2", "abb", "iiot", "plc", "eeg"],
      skills: ["mechanical", "embedded", "controls", "robotics", "vision", "automation", "medical"],
    },
    robotics: {
      short: "Robotics engineer",
      title: "Robotics engineer, from chassis to navigation.",
      name: "robotics",
      lead: "Robotics engineer at Prenten Robotics, working on a K9 quadruped’s sensors, network and localisation. At Macquarie I built mobile robots from chassis to navigation.",
      tools: ["robotics", "embedded", "software", "controls", "cad", "automation", "lab", "mfg", "quality"],
      projects: ["thesis", "lane", "ros2", "pcb", "ball-beam", "abb", "eeg", "iiot", "plc"],
      skills: ["robotics", "controls", "embedded", "vision", "mechanical", "automation", "medical"],
    },
    mechanical: {
      short: "Mechanical engineer",
      title: "Mechanical engineer, from concept to manufactured product.",
      name: "mechanical design and CAD",
      lead: "Six years designing regulated medical devices and machines in SolidWorks and Creo: drawing packages with GD&T, DFMEA and FAI, moulded, cast and machined parts taken to production, and test jigs to prove them.",
      tools: ["cad", "mfg", "quality", "lab", "embedded", "controls", "automation", "robotics", "software"],
      projects: ["lane", "ball-beam", "pcb", "abb", "eeg", "thesis", "ros2", "plc", "iiot"],
      // a mechanical engineer for medical devices: one intro that says both, instead of the industry line added on
      by: { medical: {
        lead: "Six years designing medical devices and machines under ISO 13485 and ISO 14971: SolidWorks and Creo models, GD&T drawing packages, DFMEA and FAI, moulded and machined parts taken to production, and test jigs to prove them.",
        projects: ["lane", "ball-beam", "eeg", "pcb", "abb", "thesis", "ros2", "plc", "iiot"],
        hero: "story",
      } },
      skills: ["mechanical", "medical", "automation", "controls", "embedded", "robotics", "vision"],
      sections: ["experience", "work", "bring"],
    },
    embedded: {
      short: "Embedded engineer",
      title: "Embedded engineer, from schematic to firmware.",
      name: "embedded software",
      lead: "Firmware for hardware I designed: control loops on a Teensy, a radio protocol on an 8-bit Arduino, and BLE and IoT nodes on ESP32 boards.",
      tools: ["embedded", "software", "lab", "controls", "robotics", "automation", "cad", "quality", "mfg"],
      projects: ["pcb", "ball-beam", "thesis", "eeg", "iiot", "lane", "ros2", "plc", "abb"],
      skills: ["embedded", "controls", "robotics", "vision", "automation", "mechanical", "medical"],
      hero: "board",
    },
    hardware: {
      short: "Hardware engineer",
      title: "Hardware engineer, from schematic to test plan.",
      name: "electronics hardware",
      lead: "A control and power board for my rover, designed in KiCad from the datasheets up, with test points and a written in-circuit and functional test plan.",
      tools: ["embedded", "lab", "cad", "software", "controls", "robotics", "automation", "quality", "mfg"],
      projects: ["pcb", "ball-beam", "eeg", "iiot", "thesis", "lane", "ros2", "plc", "abb"],
      skills: ["embedded", "controls", "robotics", "mechanical", "automation", "vision", "medical"],
      hero: "board",
    },
    controls: {
      short: "Controls engineer",
      title: "Controls engineer, from bench test to firmware.",
      name: "controls",
      lead: "I measure the plant, model it, then tune on the hardware. My ball-beam model matched the real rig’s overshoot to within half a percent.",
      tools: ["controls", "embedded", "software", "robotics", "automation", "cad", "lab", "mfg", "quality"],
      projects: ["ball-beam", "thesis", "lane", "iiot", "pcb", "eeg", "plc", "ros2", "abb"],
      skills: ["controls", "embedded", "robotics", "vision", "automation", "mechanical", "medical"],
    },
    automation: {
      short: "Automation engineer",
      title: "Automation engineer, from ladder logic to robot arm.",
      name: "PLC and automation",
      lead: "Omron PLC ladder logic with interlocks and an HMI, ABB robots programmed offline, and IIoT condition monitoring, after years designing special-purpose machines.",
      tools: ["automation", "controls", "embedded", "robotics", "software", "cad", "lab", "quality", "mfg"],
      projects: ["plc", "abb", "iiot", "ros2", "ball-beam", "thesis", "lane", "pcb", "eeg"],
      skills: ["automation", "controls", "embedded", "robotics", "mechanical", "vision", "medical"],
    },
    product: {
      title: "Product development engineer, from concept to production.",
      short: "Product development engineer",
      name: "product development",
      lead: "Six years taking regulated medical devices and machines from concept to production: ISO 13485, ISO 14971 risk files, DFMEA, clinical trials with ENT surgeons and TGA documentation.",
      tools: ["quality", "cad", "mfg", "embedded", "lab", "controls", "software", "robotics", "automation"],
      projects: ["eeg", "iiot", "ball-beam", "pcb", "thesis", "lane", "plc", "abb", "ros2"],
      skills: ["medical", "mechanical", "embedded", "controls", "vision", "robotics", "automation"],
      sections: ["experience", "work", "bring"],
    },
    other: { name: "", lead: DEFAULT.lead, title: DEFAULT.title },
  };

  // Question 2: the industry. It leads with that industry's work and adds one line to the intro.
  // "same" lists the roles that already describe the industry, so nothing is said twice.
  const INDUSTRIES = {
    medical: {
      name: "medical devices", phrase: "for medical devices", same: ["product"],
      line: "In medical devices I worked under ISO 13485 and ISO 14971, from DFMEA to clinical trials.",
      tools: ["quality"], skills: ["medical"], projects: ["eeg", "iiot"], sections: ["experience", "work", "bring"],
    },
    robotics: {
      name: "robotics", phrase: "for robotics", same: ["robotics"],
      line: "Now a robotics engineer at Prenten Robotics.",
      tools: ["robotics"], skills: ["robotics"], projects: ["thesis", "lane", "ros2"],
    },
    industrial: {
      name: "manufacturing and automation", phrase: "for manufacturing and automation", same: ["automation"],
      line: "I have designed special-purpose machines, CNC production fixtures and thermoformed parts.",
      tools: ["automation", "mfg"], skills: ["automation"], projects: ["plc", "abb", "iiot"],
    },
  };
  // Keep the role's own first pick first, then the industry's picks, then the rest in the role's order.
  const lead2 = (order, picks) => {
    if (!picks || !picks.length) return order;
    const first = order[0], ps = picks.filter((k) => order.includes(k) && k !== first);
    return [first, ...ps, ...order.filter((k) => k !== first && !ps.includes(k))];
  };
  // Answers saved before the questions changed
  const migrate = (st) => { if (st && st.field === "medical") { st.field = "product"; st.industry = st.industry || "medical"; } return st; };

  const $ = (s, r = document) => r.querySelector(s);
  const bar = $("#tailor");
  const dlg = $("#ask");
  if (!bar || !dlg || typeof dlg.showModal !== "function") return;
  const form = $("[data-ask]", dlg);
  const status = $("[data-status]", bar);
  const openBtn = $("[data-open]", bar);
  const resetBtn = $("[data-reset]", bar);
  const lead = $("[data-lead]");
  const title = $("[data-title]");
  const hiring = $("[data-hiring]");
  const steps = [...dlg.querySelectorAll("[data-step]")];
  const stepLabel = $("[data-step-label]", dlg);
  const back = $("[data-back]", dlg);
  // A way back into the questions where people look: a button in the top bar (in the Menu sheet on phones).
  // The bar further down the page stays as well.
  const navList = $(".nav__links");
  const navLi = document.createElement("li"); navLi.className = "nav__role";
  const navBtn = document.createElement("button"); navBtn.type = "button"; navBtn.className = "nav__rolebtn";
  navLi.append(navBtn);
  const contactLi = navList && $(".btn", navList)?.closest("li");
  if (navList) navList.insertBefore(navLi, contactLi || null);
  // phones: the top bar has no room, so the same button heads the Menu sheet
  const sheet = $("#menu-all");
  const sheetBtn = document.createElement("button"); sheetBtn.type = "button"; sheetBtn.className = "nav__rolebtn nav__rolebtn--sheet";
  if (sheet) sheet.prepend(sheetBtn);

  function reorder(container, attr, order) {
    if (!container) return;
    order.forEach((key) => {
      const el = container.querySelector(`:scope > [${attr}="${key}"]`);
      if (el) container.appendChild(el);
    });
  }
  function sections(order) {
    const flow = $("[data-flow]");
    // Recognition always follows Projects
    const ids = order.flatMap((id) => (id === "work" ? ["work", "recognition"] : [id]));
    [...ids, "certifications"].forEach((id) => { const el = document.getElementById(id); if (el && el.parentElement === flow) flow.appendChild(el); });
  }

  function apply(state) {
    const f = state && FIELDS[state.field];
    const ind = state && INDUSTRIES[state.industry];
    const cfg = Object.assign({}, DEFAULT, f || {});
    const extra = ind && !(f && ind.same.includes(state.field));
    if (ind) {
      cfg.tools = lead2(cfg.tools, ind.tools); cfg.skills = lead2(cfg.skills, ind.skills);
      cfg.projects = lead2(cfg.projects, ind.projects);
      if (ind.sections) cfg.sections = ind.sections;
    }
    if (extra && f && f.short) cfg.title = `${f.short} ${ind.phrase}.`;
    const by = f && f.by && f.by[state.industry];
    if (by) { if (by.lead) cfg.lead = by.lead; if (by.projects) cfg.projects = by.projects; if (by.hero) cfg.hero = by.hero; }
    else if (extra) cfg.lead = `${cfg.lead} ${ind.line}`;
    reorder($("[data-cards]"), "data-slug", cfg.projects);
    reorder($("[data-skills]"), "data-skill", cfg.skills);
    sections(cfg.sections);
    reorder($("[data-tools]"), "data-g", cfg.tools);
    lead.textContent = cfg.lead;
    if (title) title.textContent = cfg.title;
    // Prefill "hiring for", but never overwrite what the visitor typed themselves.
    if (hiring) {
      const auto = state ? [f && f.short, ind && !(f && f.name === ind.name) && ind.name].filter(Boolean).join(", ") : "";
      if (!hiring.value || hiring.value === hiring.dataset.auto) { hiring.value = auto; hiring.dataset.auto = auto; }
    }
    const what = [f && f.name ? `${f.name} work` : (ind ? "work" : ""), ind && !(f && f.name === ind.name) ? `for ${ind.name}` : ""].filter(Boolean).join(" ");
    const tailored = !!((f && f.name) || ind);
    status.textContent = tailored ? `Showing ${what} first.` : "See the work most relevant to you first.";
    openBtn.textContent = tailored ? "Change" : "Tailor this page";
    for (const bt of [navBtn, sheetBtn]) {
      bt.innerHTML = "";
      const main = document.createElement("span"), act = document.createElement("span");
      main.textContent = f && f.short ? `Hiring for: ${f.short}` : "Hiring? Pick the role";
      act.className = "nav__roleact"; act.textContent = f && f.short ? "Change" : "";
      bt.append(main); if (act.textContent) bt.append(act);
      bt.dataset.short = f && f.short ? "Change role" : "Pick role"; // the label on mid-size screens
      bt.setAttribute("aria-label", f && f.short ? `Hiring for ${f.short}. Change the role` : "Pick the role you are hiring for");
    }
    resetBtn.hidden = !tailored;
    document.dispatchEvent(new CustomEvent("ks:order")); // the project shelf rebuilds in the new order
    // Embedded and hardware roles see the circuit board in the hero; everyone else the robot
    document.documentElement.dataset.hero = cfg.hero || "rover";
    document.dispatchEvent(new CustomEvent("ks:hero"));
  }

  function load() {
    // A link can set the role, so an application can point straight at the right view:
    // index.html?role=mechanical&industry=medical
    try {
      const q = new URLSearchParams(location.search), f = q.get("role");
      if (f && FIELDS[f]) { const st = { field: f, industry: INDUSTRIES[q.get("industry")] ? q.get("industry") : "any" }; localStorage.setItem(KEY, JSON.stringify(st)); return st; }
    } catch {}
    try { return migrate(JSON.parse(localStorage.getItem(KEY))) || null; } catch { return null; }
  }
  function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

  function show(n) {
    steps.forEach((s) => { s.hidden = s.dataset.step !== String(n); });
    stepLabel.textContent = `Question ${n} of ${steps.length}`;
    back.hidden = n !== 2;
    // Focus the chosen answer if there is one; otherwise the form, so nothing looks pre-selected.
    (steps[n - 1].querySelector("input:checked") || form).focus();
  }
  function ask() { show(1); dlg.showModal(); }
  function done(state) { save(state); apply(state); if (dlg.open) dlg.close(); openBtn.focus({ preventScroll: true }); }

  // No Next or Finish buttons: picking a role moves straight to question 2, picking an industry shows the page.
  // A click or tap answers at once (also on the answer already chosen, after Back). Arrow keys only move the
  // selection, so keyboard users confirm with Enter or Space.
  const answer = (input) => {
    if (input.name === "field") show(2);
    else if (input.name === "industry") done({ field: form.elements.field.value, industry: input.value });
  };
  form.addEventListener("click", (e) => {
    const input = e.target.closest("input[type=radio]");
    if (input && e.detail > 0) answer(input); // detail is 0 for clicks made by arrow keys
  });
  form.addEventListener("keydown", (e) => {
    const input = e.target.closest("input[type=radio]");
    if (input && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); input.checked = true; answer(input); }
  });
  back.addEventListener("click", () => show(1));
  $("[data-skip]", dlg).addEventListener("click", () => done({ skip: true }));
  dlg.addEventListener("cancel", () => { const s = load(); if (!s) save({ skip: true }); }); // Esc counts as skip
  dlg.addEventListener("click", (e) => { if (e.target === dlg) { dlg.close(); const s = load(); if (!s) save({ skip: true }); } }); // click outside
  openBtn.addEventListener("click", ask);
  navBtn.addEventListener("click", ask);
  sheetBtn.addEventListener("click", ask);
  resetBtn.addEventListener("click", () => { form.reset(); done({ skip: true }); });

  const saved = load();
  if (saved && saved.field) {
    const r = form.querySelector(`input[name=field][value="${saved.field}"]`); if (r) r.checked = true;
    const q = saved.industry && form.querySelector(`input[name=industry][value="${saved.industry}"]`); if (q) q.checked = true;
  }
  bar.hidden = false;
  apply(saved);
  if (!saved) ask(); // first visit only

  // Contact form: build the email in the visitor's own mail app.
  const contact = $("[data-contact]");
  if (contact) {
    contact.addEventListener("submit", (e) => {
      if (!contact.checkValidity()) return;
      e.preventDefault();
      const v = (n) => contact.elements[n].value.trim();
      const subject = `Portfolio enquiry from ${v("name")}${v("company") ? ", " + v("company") : ""}`;
      const head = [
        `Name: ${v("name")}`,
        v("company") && `Company: ${v("company")}`,
        `Email: ${v("email")}`,
        v("hiring") && `Hiring for: ${v("hiring")}`,
      ].filter(Boolean).join("\n");
      const body = v("note") ? `${head}\n\n${v("note")}` : head;
      location.href = `mailto:kunalshekhawat33@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
