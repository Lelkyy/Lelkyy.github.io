/* Light or dark. Loaded in the head, before the stylesheet, so a page never
   shows in the wrong one first. It follows the visitor's system until they
   press the button in the header, and then keeps what they chose. */

(function () {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const PAGE = { light: "#f7f3f5", dark: "#0d1b19" };   /* --color-page in style.css */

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

  apply(saved());
  system.addEventListener("change", () => apply(saved()));
  window.addEventListener("storage", (e) => { if (e.key === "theme") apply(e.newValue); });

  document.addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme);
    const btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", theme); } catch (e) { /* see above */ }
      apply(theme);
    });
  });
})();
