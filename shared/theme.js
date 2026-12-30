/* Light or dark. Loaded in the head, before the stylesheet, so a page never
   shows in the wrong one first. It follows the visitor's system until they
   press the button in the header, and then keeps what they chose. */

(function () {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const PAGE = { light: "#f7f3f5", dark: "#1c2523" };   /* --color-page in style.css */

  /* storage can be switched off, and then the choice lasts for one page */
  function saved() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }

  function apply(theme) {
    if (theme !== "dark" && theme !== "light") theme = system.matches ? "dark" : "light";
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = PAGE[theme];
    const btn = document.querySelector(".theme-toggle");
    if (btn) btn.setAttribute("aria-pressed", String(theme === "dark"));
  }

  /* the new theme fades in over the old. Where the browser can't, or the visitor asks
     for less motion, it simply changes */
  function fade(theme) {
    root.classList.add("is-switching");
    let t = null;
    const done = () => {
      if (t !== last) return;
      void root.offsetHeight;   /* settle the new colours before parts may move again */
      root.classList.remove("is-switching");
    };
    if (!document.startViewTransition || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      last = null;
      apply(theme);
      return done();
    }
    t = last = document.startViewTransition(() => apply(theme));
    t.ready.catch(() => { /* skipped: the theme still changed */ });
    t.finished.then(done, done);
  }
  let last = null;

  apply(saved());
  system.addEventListener("change", () => fade(saved()));
  window.addEventListener("storage", (e) => { if (e.key === "theme") fade(e.newValue); });

  document.addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme);
    const btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", theme); } catch (e) { /* see above */ }
      fade(theme);
    });
  });
})();
