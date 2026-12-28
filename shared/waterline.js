/* The waterline. Every page opens the same way: a heading standing on the
 * shore, and its reflection in the lake breaking into dust.
 *
 *   .shore          the section
 *   .shore-sky h1   what stands on the line
 *   .shore-lake     the water; the line is its top edge
 *
 * On the home page the heading itself lets go as you scroll away from it.
 * The water moves for as long as the page is open, so there is a button to
 * freeze it, and the choice is remembered.
 */

(function () {
  const Lake = {
    frozen: false,
    watchers: [],
    set(v) {
      this.frozen = v;
      try { localStorage.setItem("lake", v ? "frozen" : "open"); } catch (e) { /* private window */ }
      this.watchers.forEach((f) => f(v));
    },
  };
  try { Lake.frozen = localStorage.getItem("lake") === "frozen"; } catch (e) { /* private window */ }
  window.Lake = Lake;

  const shore = document.querySelector(".shore");
  if (!shore || !window.Dust || !Dust.on) return;
  const head = shore.querySelector("h1");
  const lake = shore.querySelector(".shore-lake");
  const home = shore.classList.contains("hero");

  const canvas = document.createElement("canvas");
  canvas.className = "shore-dust";
  canvas.setAttribute("aria-hidden", "true");
  shore.appendChild(canvas);

  let field;
  try { field = new Dust.Field(canvas); } catch (e) { canvas.remove(); return; }

  /* ---------- the freeze button ---------- */

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "freeze";
  const label = () => { btn.textContent = Lake.frozen ? "Thaw the lake" : "Freeze the lake"; };
  label();
  btn.addEventListener("click", () => Lake.set(!Lake.frozen));
  Lake.watchers.push(() => { label(); wake(); });
  lake.appendChild(btn);

  /* ---------- cutting ---------- */

  let sprite = null, line = 0, row = 0;

  function cut() {
    field.size();
    const at = shore.getBoundingClientRect();
    const colour = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();
    const shot = Dust.snapshot(head, { pad: 12, colour });
    field.free(sprite);
    sprite = field.sprite(shot.canvas, shot.x - at.left, shot.y - at.top, 2);
    line = lake.getBoundingClientRect().top - at.top;
    /* only the bottom line of a long title is near enough to be reflected */
    row = parseFloat(getComputedStyle(head).lineHeight) || shot.canvas.height;
    shore.classList.add("is-dust");
  }

  /* ---------- drawing ---------- */

  let seen = true, running = false, last = 0, clock = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!Lake.frozen) clock += dt;
    const hot = field.cool(dt);
    const p = home ? Math.min(Math.max((window.scrollY - 30) / (shore.offsetHeight * 0.62), 0), 1) : 0;
    field.clear();
    if (sprite) {
      field.draw(sprite, { p, time: clock, flip: true, line, depth: Math.min(sprite.h * 1.05, row * 1.05, shore.offsetHeight - line), wind: [420, -30] });
      field.draw(sprite, { p, time: clock, wind: [520, -90] });
    }
    if (seen && (!Lake.frozen || hot)) requestAnimationFrame(frame);
    else running = false;
  }

  function wake() {
    if (running || !seen) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(shore);
  window.addEventListener("scroll", wake, { passive: true });
  shore.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const at = canvas.getBoundingClientRect();
    field.touch(e.clientX - at.left, e.clientY - at.top);
    wake();
  });
  canvas.addEventListener("webglcontextlost", () => { shore.classList.remove("is-dust"); canvas.remove(); });

  const ready = () => { cut(); wake(); };
  document.fonts.load(getComputedStyle(head).font).then(() => document.fonts.ready).then(ready, ready);

  /* a page that names itself later (a project, a document) is cut again */
  let again = 0;
  const later = () => { clearTimeout(again); again = setTimeout(ready, 120); };
  new MutationObserver(later).observe(head, { childList: true, characterData: true, subtree: true });
  new ResizeObserver(later).observe(shore);
})();
