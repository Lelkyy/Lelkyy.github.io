/* The header. On a phone the links fold behind one Menu button. */

(function () {
  const head = document.querySelector(".site-head");
  const btn = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  if (btn && nav) {
    const set = (open) => {
      nav.classList.toggle("open", open);
      if (head) head.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Close" : "Menu";
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  }

  /* on a page that opens with a photograph the bar is clear until you scroll */
  if (head && document.querySelector(".hero, .photo")) {
    const over = () => head.classList.toggle("is-over", window.scrollY < 24 && !head.classList.contains("open"));
    window.addEventListener("scroll", over, { passive: true });
    if (btn) btn.addEventListener("click", over);
    over();
  }
})();
