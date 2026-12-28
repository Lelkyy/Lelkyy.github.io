/* The home page: the three places, the project chooser and the address. */
(function () {
  "use strict";

  /* ---------- Moscow, Tonbridge, San Diego ---------- */

  (function places() {
    const hero = document.querySelector(".hero");
    const shots = Array.from(hero.querySelectorAll("[data-place]"));
    const tabs = hero.querySelector(".place-tabs");
    const buttons = Array.from(tabs.querySelectorAll("button"));
    let on = 0, timer = 0, seen = true, wanted = 0;
    tabs.hidden = false;

    /* the second and third photographs are only fetched once the page is up */
    function fetched(i) {
      const s = shots[i], img = s.querySelector("img");
      s.querySelectorAll("source[data-srcset]").forEach((x) => { x.srcset = x.dataset.srcset; delete x.dataset.srcset; });
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      return Dust.ready(img);
    }

    function show(i) {
      if (i === on) return;
      const from = shots[on], to = shots[i];
      to.hidden = false;
      Dust.leave(from.querySelector("img"));
      from.hidden = true;
      on = i;
      buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    }

    buttons.forEach((b, i) => b.addEventListener("click", async () => {
      clearTimeout(timer);
      timer = -1;
      wanted = i;
      buttons.forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)));
      /* the photograph on screen stays until the next one has arrived, and a
         later choice wins over an earlier one that is still loading */
      const ok = await fetched(i);
      if (wanted !== i) return;
      if (ok) show(i);
      else buttons.forEach((x, k) => x.setAttribute("aria-pressed", String(k === on)));
    }));

    /* played once, in order, and it rests on San Diego. Choosing a place, or
       asking for less motion, stops it. */
    function next() {
      timer = setTimeout(async () => {
        if (!seen || document.hidden) return next();
        if (!(await fetched(on + 1)) || timer === -1) return;
        show(on + 1);
        if (on < shots.length - 1) next();
      }, 3800);
    }
    new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.4 }).observe(hero);
    window.addEventListener("load", async () => {
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
      for (let i = 0; i < shots.length; i++) {
        await new Promise((r) => idle(r));
        await fetched(i);
      }
      if (timer === 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) next();
    });
  })();

  /* ---------- the projects: a list, and the one you picked ---------- */

  (function chooser() {
    const work = document.getElementById("work");
    const links = Array.from(work.querySelectorAll(".chooser a"));
    const items = Array.from(work.querySelectorAll(".work-item"));
    const wide = window.matchMedia("(min-width: 961px)");
    let on = 0, pick = 0;

    function show(i) {
      if (i === on || i < 0) return;
      const from = items[on], to = items[i];
      to.classList.add("is-on");
      if (wide.matches) Dust.leave(from.querySelector("img"));
      from.classList.remove("is-on");
      on = i;
      work.dataset.tone = to.dataset.tone;
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    }

    links.forEach((a, i) => {
      a.addEventListener("click", async (e) => {
        if (!wide.matches) return;
        e.preventDefault();
        /* the words should not wait long for a picture */
        pick = i;
        await Promise.race([Dust.ready(items[i].querySelector("img")), new Promise((r) => setTimeout(r, 400))]);
        if (pick === i) show(i);
        history.replaceState(null, "", a.hash);
      });
      a.addEventListener("keydown", (e) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!step || !wide.matches) return;
        e.preventDefault();
        const to = links[(i + step + links.length) % links.length];
        to.focus();
        to.click();
      });
    });

    function arrive() {
      const i = items.findIndex((x) => "#" + x.id === location.hash);
      if (i < 0) return;
      show(i);
      if (wide.matches) work.scrollIntoView({ behavior: "instant" });
    }
    work.classList.add("is-live");
    links[0].setAttribute("aria-current", "true");
    window.addEventListener("hashchange", arrive);
    arrive();
    window.addEventListener("load", arrive, { once: true });   /* after the browser's own jump */

    new IntersectionObserver((es, o) => {
      if (!es.some((e) => e.isIntersecting)) return;
      o.disconnect();
      if (wide.matches) items.forEach((x) => Dust.ready(x.querySelector("img")));
    }, { rootMargin: "400px" }).observe(work);
  })();

  /* ---------- the address ---------- */

  const copy = document.getElementById("copy-mail");
  if (navigator.clipboard) {
    copy.hidden = false;
    let t = 0;
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(document.getElementById("mail").textContent); } catch (e) { return; }
      copy.textContent = "Copied";
      document.getElementById("copy-said").textContent = "Address copied";
      clearTimeout(t);
      t = setTimeout(() => { copy.textContent = "Copy address"; document.getElementById("copy-said").textContent = ""; }, 2000);
    });
  }
})();
