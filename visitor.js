// "What do you hire for?": reorders projects, skills and sections for the visitor's field.
// The choice stays in this browser only (localStorage). Without scripting the default order shows.
(() => {
  const KEY = "ks-visitor";
  const DEFAULT = {
    title: "Mechatronics engineer, from CAD to control.",
    lead: "Six years building medical devices and industrial machines, now a robotics engineer in Sydney. I design the hardware, write the firmware and tune the control.",
    tools: ["cad", "embedded", "controls", "robotics", "automation", "quality", "software", "mfg", "lab"],
    projects: ["ball-beam", "thesis", "lane", "ros2", "iiot", "plc", "abb", "eeg"],
    skills: ["mechanical", "controls", "robotics", "embedded", "vision", "automation", "medical"],
    sections: ["work", "bring", "experience"],
  };
  const FIELDS = {
    robotics: {
      title: "Robotics engineer, from chassis to navigation.",
      name: "robotics",
      lead: "Robotics engineer at Prenten Robotics, working on a K9 quadruped’s sensors, network and localisation. At Macquarie I built mobile robots from chassis to navigation.",
      tools: ["robotics", "embedded", "software", "controls", "cad", "automation", "lab", "mfg", "quality"],
      projects: ["thesis", "lane", "ros2", "ball-beam", "abb", "eeg", "iiot", "plc"],
      skills: ["robotics", "controls", "embedded", "vision", "mechanical", "automation", "medical"],
    },
    mechanical: {
      title: "Mechanical design engineer, from CAD to production.",
      name: "mechanical design and CAD",
      lead: "Six years in SolidWorks, Creo and AutoCAD, taking medical devices and machines from concept through FEA and DFM to production.",
      tools: ["cad", "mfg", "quality", "embedded", "controls", "automation", "robotics", "software", "lab"],
      projects: ["lane", "ball-beam", "abb", "thesis", "eeg", "plc", "ros2", "iiot"],
      skills: ["mechanical", "medical", "automation", "controls", "embedded", "robotics", "vision"],
      sections: ["experience", "work", "bring"],
    },
    embedded: {
      title: "Embedded engineer, from schematic to firmware.",
      name: "embedded software",
      lead: "Firmware for hardware I designed: control loops on a Teensy, a radio protocol on an 8-bit Arduino, and BLE and IoT nodes on ESP32 boards.",
      tools: ["embedded", "software", "lab", "controls", "robotics", "automation", "cad", "quality", "mfg"],
      projects: ["ball-beam", "thesis", "eeg", "iiot", "lane", "ros2", "plc", "abb"],
      skills: ["embedded", "controls", "robotics", "vision", "automation", "mechanical", "medical"],
    },
    controls: {
      title: "Controls engineer, from bench test to firmware.",
      name: "controls",
      lead: "I measure the plant, model it, then tune on the hardware. My ball-beam model matched the real rig’s overshoot to within half a percent.",
      tools: ["controls", "embedded", "software", "robotics", "automation", "cad", "lab", "mfg", "quality"],
      projects: ["ball-beam", "thesis", "lane", "iiot", "eeg", "plc", "ros2", "abb"],
      skills: ["controls", "embedded", "robotics", "vision", "automation", "mechanical", "medical"],
    },
    automation: {
      title: "Automation engineer, from ladder logic to robot arm.",
      name: "PLC and automation",
      lead: "Omron PLC ladder logic with interlocks and an HMI, ABB robots programmed offline, and IIoT condition monitoring, after years designing special-purpose machines.",
      tools: ["automation", "controls", "embedded", "robotics", "software", "cad", "lab", "quality", "mfg"],
      projects: ["plc", "abb", "iiot", "ros2", "ball-beam", "thesis", "lane", "eeg"],
      skills: ["automation", "controls", "embedded", "robotics", "mechanical", "vision", "medical"],
    },
    medical: {
      title: "Medical device engineer, from concept to audit.",
      name: "medical devices",
      lead: "Six years in regulated medical devices: ISO 13485, ISO 14971 risk files, DFMEA, clinical trials with ENT surgeons, and TGA documentation.",
      tools: ["quality", "cad", "mfg", "embedded", "lab", "controls", "software", "robotics", "automation"],
      projects: ["eeg", "iiot", "ball-beam", "thesis", "lane", "plc", "abb", "ros2"],
      skills: ["medical", "mechanical", "embedded", "controls", "vision", "robotics", "automation"],
      sections: ["experience", "work", "bring"],
    },
    other: { name: "", lead: DEFAULT.lead, title: DEFAULT.title },
  };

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
  const next = $("[data-next]", dlg), back = $("[data-back]", dlg), finish = $("[data-finish]", dlg);

  function reorder(container, attr, order) {
    if (!container) return;
    order.forEach((key) => {
      const el = container.querySelector(`:scope > [${attr}="${key}"]`);
      if (el) container.appendChild(el);
    });
  }
  function sections(order) {
    const flow = $("[data-flow]");
    [...order, "certifications"].forEach((id) => { const el = document.getElementById(id); if (el && el.parentElement === flow) flow.appendChild(el); });
  }

  function apply(state) {
    const f = state && FIELDS[state.field];
    const cfg = Object.assign({}, DEFAULT, f || {});
    reorder($("[data-cards]"), "data-slug", cfg.projects);
    reorder($("[data-skills]"), "data-skill", cfg.skills);
    sections(cfg.sections);
    reorder($("[data-tools]"), "data-g", cfg.tools);
    lead.textContent = cfg.lead;
    if (title) title.textContent = cfg.title;
    // Prefill "hiring for", but never overwrite what the visitor typed themselves.
    if (hiring) {
      const auto = state ? [f && f.name, state.role].filter(Boolean).join(", ") : "";
      if (!hiring.value || hiring.value === hiring.dataset.auto) { hiring.value = auto; hiring.dataset.auto = auto; }
    }
    const tailored = !!(f && f.name);
    status.textContent = tailored ? `Showing ${f.name} work first.` : "See the work most relevant to you first.";
    openBtn.textContent = tailored ? "Change" : "Tailor this page";
    resetBtn.hidden = !tailored;
    document.dispatchEvent(new CustomEvent("ks:order")); // the project shelf rebuilds in the new order
  }

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
  function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

  function show(n) {
    steps.forEach((s) => { s.hidden = s.dataset.step !== String(n); });
    stepLabel.textContent = `Question ${n} of ${steps.length}`;
    next.hidden = n !== 1; finish.hidden = n !== 2; back.hidden = n !== 2;
    next.disabled = !form.elements.field.value;
    // Focus the chosen answer if there is one; otherwise the form, so nothing looks pre-selected.
    (steps[n - 1].querySelector("input:checked") || form).focus();
  }
  function ask() { show(1); dlg.showModal(); }
  function done(state) { save(state); apply(state); if (dlg.open) dlg.close(); openBtn.focus({ preventScroll: true }); }

  // Choosing a field moves straight on to question 2; choosing a role finishes.
  form.addEventListener("change", (e) => {
    if (e.target.name === "field") { next.disabled = false; show(2); }
    else if (e.target.name === "role") finish.focus();
  });
  next.addEventListener("click", () => show(2));
  back.addEventListener("click", () => show(1));
  finish.addEventListener("click", () => done({ field: form.elements.field.value, role: form.elements.role.value }));
  $("[data-skip]", dlg).addEventListener("click", () => done({ skip: true }));
  dlg.addEventListener("cancel", () => { const s = load(); if (!s) save({ skip: true }); }); // Esc counts as skip
  dlg.addEventListener("click", (e) => { if (e.target === dlg) { dlg.close(); const s = load(); if (!s) save({ skip: true }); } }); // click outside
  openBtn.addEventListener("click", ask);
  resetBtn.addEventListener("click", () => { form.reset(); done({ skip: true }); });

  const saved = load();
  if (saved && saved.field) {
    const r = form.querySelector(`input[name=field][value="${saved.field}"]`); if (r) r.checked = true;
    const q = saved.role && form.querySelector(`input[name=role][value="${saved.role}"]`); if (q) q.checked = true;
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
      location.href = `mailto:kundansingh.shekhawat@students.mq.edu.au?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
