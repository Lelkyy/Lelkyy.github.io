/* The home page: the pinned stage, the portrait and the address.
 *
 * The stage. Six projects are written out in the page as plain articles.
 * When there is room (and a script to do it) they are stacked on one pinned
 * stage and scrolling steps through them. Going from one to the next, the
 * old skyline blows away and the new one gathers. At rest you are looking at
 * ordinary HTML; the canvas only exists while something is moving.
 */

(function () {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dust = window.Dust && Dust.on;

  /* ---------- the stage ---------- */

  (function stage() {
    const work = document.getElementById("work");
    const box = work.querySelector(".stage");
    const items = Array.from(work.querySelectorAll(".work-item"));
    const links = Array.from(work.querySelectorAll(".strip a"));
    const strip = work.querySelector(".strip ol");
    let pinned = false, on = 0;

    const room = () => window.innerHeight >= 560 && !still;
    const step = () => (work.offsetHeight - box.offsetHeight) / Math.max(items.length - 1, 1);
    const top = () => work.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(box).top);

    function mark(i) {
      items.forEach((it, k) => it.classList.toggle("is-on", k === i));
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      const a = links[i];
      if (strip.scrollWidth > strip.clientWidth) {
        const x = a.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
        strip.scrollTo({ left: x - 16, behavior: "smooth" });
      }
    }

    /* ---- dust between two projects ---- */

    let field = null, canvas = null, raf = 0, move = null;
    const cutouts = new Map();

    if (dust) {
      canvas = document.createElement("canvas");
      canvas.className = "stage-dust";
      canvas.setAttribute("aria-hidden", "true");
      try {
        box.appendChild(canvas);
        field = new Dust.Field(canvas);
      } catch (e) { canvas.remove(); field = null; }
    }

    function cut(i) {
      if (cutouts.has(i)) return cutouts.get(i);
      const at = box.getBoundingClientRect();
      const parts = [["h2", 2, 6], ["figure", 4, 0]].map(([sel, cell, pad]) => {
        const shot = Dust.snapshot(items[i].querySelector(sel), { pad });
        return field.sprite(shot.canvas, Math.round(shot.x - at.left), Math.round(shot.y - at.top), cell);
      });
      cutouts.set(i, parts);
      return parts;
    }

    function forget() {
      cutouts.forEach((parts) => parts.forEach((s) => field.free(s)));
      cutouts.clear();
    }

    const OUT = 850, IN = 950, GAP = 170;

    function draw(now) {
      const k = now - move.t0;
      field.clear();
      const out = Math.min(k / OUT, 1), inn = Math.min(Math.max((k - GAP) / IN, 0), 1);
      const wind = [box.offsetWidth * 0.34, 30];
      if (out < 1) cut(move.from).forEach((s) => field.draw(s, { p: out * out * (1.6 - 0.6 * out), dir: move.dir, time: now / 1000, wind }));
      if (inn > 0) cut(move.to).forEach((s) => field.draw(s, { p: Math.pow(1 - inn, 1.5), dir: -move.dir, time: now / 1000, wind }));
      if (k < GAP + IN) { raf = requestAnimationFrame(draw); return; }
      work.classList.remove("is-moving");
      requestAnimationFrame(() => { if (!move) field.clear(); });
      move = null;
      raf = 0;
    }

    function go(i) {
      if (i === on) return;
      const from = on;
      on = i;
      mark(i);
      if (!field || !pinned) return;
      cancelAnimationFrame(raf);
      move = { from, to: i, dir: i > from ? 1 : -1, t0: performance.now() };
      work.classList.add("is-moving");
      raf = requestAnimationFrame(draw);
    }

    const near = () => Math.min(Math.max(Math.round((window.scrollY - top()) / step()), 0), items.length - 1);
    function onScroll() { if (pinned) go(near()); }

    function layout() {
      const want = room();
      if (want !== pinned) {
        pinned = want;
        work.classList.toggle("is-pinned", pinned);
        work.style.setProperty("--steps", items.length - 1);
      }
      if (field) { field.size(); forget(); }
      on = pinned ? near() : 0;
      mark(on);
    }

    links.forEach((a, i) => a.addEventListener("click", (e) => {
      if (!pinned) return;
      e.preventDefault();
      /* straight there: gliding past four others would blow each one away */
      window.scrollTo({ top: top() + i * step(), behavior: "instant" });
      history.replaceState(null, "", a.hash);
      go(i);
    }));
    work.querySelector(".strip").addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      const i = links.indexOf(document.activeElement);
      if (!d || i < 0) return;
      e.preventDefault();
      const next = links[Math.min(Math.max(i + d, 0), links.length - 1)];
      next.focus({ preventScroll: true });
      next.click();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    let w = window.innerWidth, h = window.innerHeight, t = 0;
    window.addEventListener("resize", () => {
      /* a phone's address bar sliding away is not a resize */
      if (window.innerWidth === w && Math.abs(window.innerHeight - h) < 120) return;
      w = window.innerWidth; h = window.innerHeight;
      clearTimeout(t);
      t = setTimeout(layout, 150);
    });
    layout();
    document.fonts.ready.then(() => { if (field) forget(); });

    const asked = items.findIndex((it) => "#" + it.id === location.hash);
    if (asked > -1 && pinned) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: top() + asked * step(), behavior: "instant" });
        on = asked;
        mark(asked);
      });
    }

    /* pictures wait until the stage is close, then all six load, so the
       first move already has something to gather */
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      items.forEach((it) => { it.querySelector("img").loading = "eager"; });
      io.disconnect();
    }, { rootMargin: "100% 0px" }).observe(work);
  })();

  /* ---------- the portrait: gathers as you reach it, never quite whole ---------- */

  (function portrait() {
    const fig = document.querySelector(".portrait");
    const img = fig && fig.querySelector("img");
    if (!img || !dust) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    fig.appendChild(canvas);
    let field, sprite = null, seen = false, running = false, last = 0, clock = 0, p = 1;
    try { field = new Dust.Field(canvas); } catch (e) { canvas.remove(); return; }

    function cut() {
      field.size();
      const at = canvas.getBoundingClientRect();
      const shot = Dust.snapshot(img);
      field.free(sprite);
      sprite = field.sprite(shot.canvas, shot.x - at.left, shot.y - at.top, 3);
      fig.classList.add("is-dust");
    }
    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const frozen = window.Lake && Lake.frozen;
      if (!frozen) clock += dt;
      p += (0.3 - p) * Math.min(dt * 2.4, 1);
      const hot = field.cool(dt);
      field.clear();
      field.draw(sprite, { p, time: clock, wind: [fig.offsetWidth * 0.26, -40] });
      if (seen && (!frozen || hot || Math.abs(p - 0.3) > 0.004)) requestAnimationFrame(frame);
      else running = false;
    }
    const wake = () => { if (!running && seen && sprite) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const start = () => {
      cut();
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { threshold: 0.15 }).observe(fig);
      let t = 0;
      window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { cut(); wake(); }, 160); });
      if (window.Lake) Lake.watchers.push(wake);
      fig.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const at = canvas.getBoundingClientRect();
        field.touch(e.clientX - at.left, e.clientY - at.top);
        wake();
      });
    };
    img.loading = "eager";
    img.decode().then(start, () => canvas.remove());
  })();

  /* ---------- the address: copy it and it blows away and comes back ---------- */

  (function address() {
    const btn = document.getElementById("copy-mail");
    const link = document.getElementById("mail");
    const say = document.getElementById("copy-said");
    if (!btn || !navigator.clipboard) return;
    btn.hidden = false;
    let busy = false;
    btn.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      try {
        await navigator.clipboard.writeText(link.textContent.trim());
        btn.textContent = "Copied";
        say.textContent = "Address copied";
        if (dust) {
          const away = Dust.crumble(link, { ms: 800, cell: 2.5 });
          link.classList.add("is-away");
          await away;
          await Dust.crumble(link, { ms: 800, cell: 2.5, back: true });
          link.classList.remove("is-away");
        } else await new Promise((r) => setTimeout(r, 1600));
      } catch (e) {
        btn.textContent = "Copy failed";
        await new Promise((r) => setTimeout(r, 1600));
      }
      btn.textContent = "Copy address";
      say.textContent = "";
      busy = false;
    });
  })();
})();
