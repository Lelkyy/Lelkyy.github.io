/* The home page: the slideshow, the projects and the address. */
(function () {
  "use strict";

  /* ---------- Moscow, Tonbridge, San Diego, round again ---------- */

  (function slides() {
    const host = document.querySelector(".hero .shots");
    const shots = Array.from(host.querySelectorAll("img"));
    const HOLD = 5200, SECS = 2.8;
    let on = 0, seen = true, over = false;

    async function next() {
      /* a photograph that will not load is passed over */
      let i = (on + 1) % shots.length;
      while (i !== on && !(await Dust.load(shots[i]))) i = (i + 1) % shots.length;
      if (i === on || !seen || over || document.hidden) return void setTimeout(next, 900);
      const f = Dust.frame(host);
      if (f) f.show(shots[i], { secs: SECS });
      shots[on].classList.remove("is-on");
      shots[i].classList.add("is-on");
      on = i;
      Dust.load(shots[(on + 1) % shots.length]);
      setTimeout(next, HOLD + SECS * 1000);
    }

    new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.35 }).observe(host);
    Dust.load(shots[0]).then((ok) => {
      const f = ok && Dust.frame(host);
      if (f) f.show(shots[0]);
    });

    /* a reader using the keyboard can stop it; the button shows on focus */
    const pause = document.querySelector(".pause");
    pause.addEventListener("click", () => {
      over = !over;
      pause.textContent = over ? "Play the slideshow" : "Pause the slideshow";
    });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) pause.remove();
    else window.addEventListener("load", () => setTimeout(next, HOLD));
  })();

  /* ---------- the projects: a list, and the one you picked ---------- */

  (function chooser() {
    const work = document.getElementById("work"), hero = document.querySelector(".hero");
    const links = Array.from(work.querySelectorAll(".chooser a"));
    const items = Array.from(work.querySelectorAll(".work-item"));
    const screen = work.querySelector(".screen");
    const wide = window.matchMedia("(min-width: 961px)");
    let on = 0, pick = 0, drawn = false;

    /* on a wide window all six pictures share one frame, so one can blow away
       into the next. On a phone each project keeps its own picture. */
    const pictures = items.map((x) => x.querySelector("img"));
    const homes = items.map((x) => x.querySelector("figure"));
    function arrange() {
      if (!wide.matches) { pictures.forEach((p, i) => homes[i].appendChild(p)); return; }
      pictures.forEach((p) => screen.appendChild(p));
    }

    function show(i) {
      if (i < 0) return;
      const f = wide.matches && Dust.frame(screen);
      if (f && drawn) f.show(pictures[i], { secs: 1.5 });
      /* each project has its own ground, and the hero dissolves into it */
      work.dataset.tone = hero.dataset.tone = items[i].dataset.tone;
      pictures.forEach((p, k) => p.classList.toggle("is-on", k === i));
      items[on].classList.remove("is-on");
      items[i].classList.add("is-on");
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      on = i;
    }

    async function choose(i) {
      pick = i;
      /* the words should not wait long for a picture */
      await Promise.race([Dust.load(pictures[i]), new Promise((r) => setTimeout(r, 400))]);
      if (pick === i && i !== on) show(i);
    }

    links.forEach((a, i) => {
      a.addEventListener("click", (e) => {
        if (!wide.matches) return;
        e.preventDefault();
        choose(i);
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
    arrange();
    wide.addEventListener("change", arrange);
    show(0);
    window.addEventListener("hashchange", arrive);
    arrive();
    window.addEventListener("load", arrive, { once: true });

    new IntersectionObserver(async ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      if (!wide.matches) {
        homes.forEach((h, i) => {
          new IntersectionObserver(async ([x], oo) => {
            if (!x.isIntersecting) return;
            oo.disconnect();
            const f = Dust.frame(h);
            if (f && (await Dust.load(pictures[i]))) f.show(pictures[i], { gather: true, secs: 1.4 });
          }, { threshold: 0.2 }).observe(h);
        });
        return;
      }
      await Dust.load(pictures[on]);
      const f = Dust.frame(screen);
      if (f) { drawn = true; f.show(pictures[on], { gather: true, secs: 1.8 }); }
      pictures.forEach((p) => Dust.load(p));
    }, { threshold: 0.12 }).observe(work);
  })();

  /* ---------- the address ---------- */

  const copy = document.getElementById("copy-mail");
  if (navigator.clipboard) {
    const said = document.getElementById("copy-said");
    let t = 0;
    copy.hidden = false;
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(document.getElementById("mail").textContent); } catch (e) { return; }
      copy.textContent = "Copied";
      said.textContent = "Address copied";
      clearTimeout(t);
      t = setTimeout(() => { copy.textContent = "Copy address"; said.textContent = ""; }, 2000);
    });
  }
})();
