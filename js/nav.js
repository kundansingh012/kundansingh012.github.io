/* Top navigation: drop-down menus.
   Pointer users open a menu by hovering or by its arrow; keyboard users by the arrow button,
   then Tab or the arrow keys move through it and Escape closes it. One menu is open at a time.
   Without scripting the top links still go to their sections. */
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  document.documentElement.classList.add("has-nav-js");
  const items = [...nav.querySelectorAll("[data-menu]")];
  const hoverable = matchMedia("(hover: hover) and (pointer: fine)");
  let open = null, closeTimer = 0;

  const btnOf = (it) => it.querySelector(".nav__more, .nav__menubtn");
  const links = (it) => [...it.querySelectorAll(".nav__menu a")];

  function setOpen(it, focusFirst) {
    clearTimeout(closeTimer);
    if (open && open !== it) shut(open);
    if (!it) return;
    open = it; it.classList.add("is-open");
    btnOf(it).setAttribute("aria-expanded", "true");
    if (focusFirst) links(it)[0]?.focus();
  }
  function shut(it, refocus) {
    it.classList.remove("is-open");
    btnOf(it).setAttribute("aria-expanded", "false");
    if (open === it) open = null;
    if (refocus) btnOf(it).focus();
  }

  items.forEach((it) => {
    const btn = btnOf(it);
    btn.addEventListener("click", () => (it.classList.contains("is-open") ? shut(it) : setOpen(it)));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setOpen(it, true); }
    });
    it.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && hoverable.matches && !it.classList.contains("nav__item--phone")) setOpen(it);
    });
    it.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || !hoverable.matches || it.classList.contains("nav__item--phone")) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => it.classList.contains("is-open") && shut(it), 220);
    });
    it.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && it.classList.contains("is-open")) { e.preventDefault(); shut(it, true); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const ls = links(it), k = ls.indexOf(document.activeElement);
      if (k < 0) return;
      e.preventDefault();
      ls[(k + (e.key === "ArrowDown" ? 1 : ls.length - 1)) % ls.length].focus();
    });
    // focus leaving the item closes it
    it.addEventListener("focusout", (e) => { if (!it.contains(e.relatedTarget) && it.classList.contains("is-open")) shut(it); });
    // choosing a link closes the menu (same-page links otherwise leave it hanging open)
    it.querySelector(".nav__menu").addEventListener("click", (e) => { if (e.target.closest("a")) shut(it); });
  });

  document.addEventListener("pointerdown", (e) => { if (open && !open.contains(e.target)) shut(open); });
  addEventListener("resize", () => open && shut(open));
})();
