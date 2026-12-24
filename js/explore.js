// Makes the long sections explorable instead of scrolled:
//  - "What I bring": pick a skill on the left, its evidence shows on the right (an accordion on phones).
//  - Experience: pick a bar on the timeline, that role's detail shows below it.
//  - Sections rise gently into place as they scroll into view.
// Without scripting every skill and role shows in full, as before.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const rise = (els) => {
    if (reduce) return;
    els.forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      { duration: 520, delay: i * 60, easing: EASE, fill: "backwards" }));
  };

  /* ---------- What I bring ---------- */
  const skills = document.querySelector("[data-skills]");
  if (skills) {
    const items = [...skills.querySelectorAll(":scope > .skill")];
    items.forEach((sk, i) => {
      const h = sk.querySelector("h3"), list = sk.querySelector("ul");
      list.id = list.id || `skill-list-${sk.dataset.skill}`;
      const b = document.createElement("button");
      b.type = "button"; b.className = "skill__pick";
      b.setAttribute("aria-controls", list.id);
      b.innerHTML = `<span class="skill__name"></span><span class="skill__count label"></span>`;
      b.querySelector(".skill__name").textContent = h.textContent;
      b.querySelector(".skill__count").textContent = `${list.children.length} examples`;
      h.textContent = ""; h.append(b);
      b.addEventListener("click", () => pickSkill(sk, true));
      b.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const all = [...skills.querySelectorAll(":scope > .skill")], k = all.indexOf(sk);
        const next = all[(k + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length];
        next.querySelector(".skill__pick").focus(); pickSkill(next, true);
      });
    });
    function pickSkill(sk, animate) {
      [...skills.querySelectorAll(":scope > .skill")].forEach((x) => {
        const on = x === sk;
        x.classList.toggle("is-on", on);
        x.querySelector(".skill__pick").setAttribute("aria-expanded", on);
      });
      if (animate) rise([...sk.querySelectorAll("ul > li")]);
    }
    skills.classList.add("is-explore");
    pickSkill(skills.querySelector(":scope > .skill"), false);
    // links to one skill (the top menu, other pages) open it
    const skillFromHash = (h) => { const m = /^#skill-([\w-]+)$/.exec(h); return m && skills.querySelector(`:scope > .skill[data-skill="${m[1]}"]`); };
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href*="#skill-"]'); if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname) return;
      const sk = skillFromHash(url.hash); if (!sk) return;
      e.preventDefault(); history.replaceState(null, "", url.hash); pickSkill(sk, true);
      scrollTarget(sk).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    // A picked skill has no box of its own (display: contents), so scroll to something that does: the whole
    // list when the evidence sits beside it, or the skill's heading when it opens below it (phones).
    const scrollTarget = (sk) => { const ul = sk.querySelector("ul"); return getComputedStyle(ul).gridColumnStart === "2" ? skills : sk.querySelector("h3"); };
    const fromHash = skillFromHash(location.hash);
    if (fromHash) { pickSkill(fromHash, false); requestAnimationFrame(() => scrollTarget(fromHash).scrollIntoView({ block: "start" })); }
    // when the visitor's field reorders the skills, open the new first one
    document.addEventListener("ks:order", () => pickSkill(skills.querySelector(":scope > .skill"), false));
  }

  /* ---------- Experience ---------- */
  const roles = document.querySelector(".roles"), gantt = document.querySelector(".gantt");
  if (roles && gantt) {
    const rows = [...gantt.querySelectorAll("[data-role]")];
    const toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "linkbtn roles__all";
    roles.before(toggle);
    let all = false, current = null;
    rows.forEach((row) => {
      const name = row.querySelector(".gantt__name"), b = document.createElement("button");
      b.type = "button"; b.className = "gantt__pick"; b.setAttribute("aria-controls", row.dataset.role);
      while (name.firstChild) b.append(name.firstChild);
      name.append(b);
      row.querySelector(".gantt__bar").addEventListener("click", () => pickRole(row.dataset.role, true));
      b.addEventListener("click", () => pickRole(row.dataset.role, true));
    });
    function pickRole(id, animate) {
      current = id; all = false; paint();
      const el = document.getElementById(id);
      if (animate && el) rise([el.querySelector(".role__head"), ...el.querySelectorAll(".ticks > li")]);
    }
    function paint() {
      roles.classList.toggle("is-picked", !all);
      roles.querySelectorAll(":scope > .role").forEach((r) => r.classList.toggle("is-on", r.id === current));
      rows.forEach((row) => {
        const on = !all && row.dataset.role === current;
        row.classList.toggle("is-on", on);
        row.querySelector(".gantt__pick").setAttribute("aria-expanded", on);
      });
      toggle.textContent = all ? "Show one role at a time" : `Show all ${rows.length} roles`;
    }
    toggle.addEventListener("click", () => { all = !all; paint(); });
    gantt.classList.add("is-explore");
    pickRole(rows.find((r) => r.querySelector(".gantt__bar--now"))?.dataset.role || rows[0].dataset.role, false);
    // links elsewhere on the page that point at a role (the proof strip, skill evidence) open it
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href*="#exp-"]'); if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname) return;
      const id = url.hash.slice(1);
      if (!rows.some((r) => r.dataset.role === id)) return;
      e.preventDefault(); pickRole(id, true);
      document.getElementById(id).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
    if (/^#exp-/.test(location.hash) && rows.some((r) => "#" + r.dataset.role === location.hash)) pickRole(location.hash.slice(1), false);
  }

  /* ---------- From the bench: the strip drifts on its own; hover, touch or focus holds it ---------- */
  const strip = document.querySelector("[data-bench]"), benchBtn = document.querySelector("[data-bench-toggle]");
  if (strip && benchBtn && !reduce) {
    const originals = [...strip.children];
    originals.forEach((el) => { // a second copy, so the drift loops without a jump
      const c = el.cloneNode(true); c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
      strip.append(c);
    });
    strip.classList.add("is-drifting");
    const SPEED = 34; // px per second
    let pos = strip.scrollLeft, last = 0, raf = 0, held = false, paused = false, seen = false;
    const loopW = () => strip.scrollWidth / 2;
    function step(now) {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      if (Math.abs(strip.scrollLeft - pos) > 2) pos = strip.scrollLeft; // the visitor scrolled it by hand
      pos += SPEED * dt;
      if (pos >= loopW()) pos -= loopW();
      strip.scrollLeft = pos;
      run();
    }
    function run() { if (!raf && seen && !held && !paused && !document.hidden) raf = requestAnimationFrame(step); else if (!raf) last = 0; }
    const hold = (v) => () => { held = v; last = 0; run(); };
    strip.addEventListener("pointerenter", hold(true)); strip.addEventListener("pointerleave", hold(false));
    strip.addEventListener("focusin", hold(true)); strip.addEventListener("focusout", hold(false));
    strip.addEventListener("touchstart", hold(true), { passive: true });
    strip.addEventListener("touchend", () => setTimeout(hold(false), 2500), { passive: true });
    benchBtn.hidden = false;
    benchBtn.addEventListener("click", () => { paused = !paused; benchBtn.textContent = paused ? "Play" : "Pause"; last = 0; run(); });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; last = 0; run(); }).observe(strip);
    document.addEventListener("visibilitychange", () => { last = 0; run(); });
  }

  /* ---------- Sections rise into view ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    // headings only: the content itself just sits there, ready to read
    const sel = [".work__head", ".paper__head", ".exp__head", ".bench__title", ".devices > h3", ".contact__intro", ".proj__sec > h2", ".gallery > h2"].join(",");
    const els = [...document.querySelectorAll(sel)];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const sibs = en.target.parentElement ? [...en.target.parentElement.children].filter((c) => c.classList.contains("is-hidden-rise")) : [];
        en.target.style.transitionDelay = Math.min(4, sibs.indexOf(en.target)) * 70 + "ms";
        en.target.classList.remove("is-hidden-rise");
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => {
      // only hide what is below the fold now, so nothing visible blinks
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("rise", "is-hidden-rise"); io.observe(el); }
    });
  }
})();

// Skill tiles: each tile's proof line steps through that skill's results, one tile at a time.
// Pauses on hover or focus, off screen and in a background tab; still for reduced motion.
(() => {
  const lists = [...document.querySelectorAll("[data-cycle]")].filter((ul) => ul.children.length > 1);
  if (!lists.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const STEP = 1300;
  const state = lists.map((ul) => {
    const items = [...ul.children];
    items.forEach((li, i) => { li.hidden = false; li.classList.toggle("is-on", i === 0); });
    ul.classList.add("is-cycling");
    const s = { ul, items, k: 0, held: false };
    const tile = ul.closest(".tile") || ul;
    tile.addEventListener("pointerenter", () => { s.held = true; });
    tile.addEventListener("pointerleave", () => { s.held = false; });
    tile.addEventListener("focusin", () => { s.held = true; });
    tile.addEventListener("focusout", () => { s.held = false; });
    return s;
  });
  let onScreen = false, turn = 0;
  const sec = lists[0].closest("section");
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(sec);
  setInterval(() => {
    if (!onScreen || document.hidden) return;
    const s = state[turn % state.length]; turn++;
    if (s.held) return;
    s.items[s.k].classList.remove("is-on");
    s.k = (s.k + 1) % s.items.length;
    s.items[s.k].classList.add("is-on");
  }, STEP);
})();
