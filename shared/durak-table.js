/* The Durak table. Both games, against the machine and against a friend, hand
 * it the state of play and it lays the cards out and carries each card from where it was to where it is now.
 *
 *   const table = DurakTable(root);
 *   table.draw({ trump, deck, foe, table, hand, plays, onPlay, discard,
 *                leading, canPass, take, done, deal, over, them });
 *
 * The cards are the Russian "satin" deck after Adolf Charlemagne, redrawn by
 * Dmitry Fomin and released as CC0 (see /credits/). durak-deck.webp holds them
 * nine to a row: 6 to ace of spades, clubs, hearts and diamonds, then the back
 * and the jester.
 */
(function () {
  "use strict";

  const RANKS = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const SUITS = ["♠", "♣", "♥", "♦"];
  const RANK = { J: "jack", Q: "queen", K: "king", A: "ace" };
  const SUIT = { "♠": "spades", "♣": "clubs", "♥": "hearts", "♦": "diamonds" };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  const rank = (c) => RANK[c.r] || c.r;
  const name = (c) => rank(c) + " of " + SUIT[c.s];
  const cap = (t) => t[0].toUpperCase() + t.slice(1);

  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function put(el, vars) {
    Object.keys(vars).forEach((k) => el.style.setProperty("--" + k, vars[k]));
    return el;
  }

  function face(c, tag) {
    const el = put(make(tag || "div", "card"), { x: RANKS.indexOf(c.r), y: SUITS.indexOf(c.s) });
    el.dataset.card = c.r + c.s;
    if (!tag) { el.setAttribute("role", "img"); el.setAttribute("aria-label", cap(name(c))); }
    return el;
  }
  const back = (vars) => put(make("div", "card"), Object.assign({ x: 0, y: 4 }, vars));

  /* whose move it is and what can be done about it, for screen readers only:
     on the table itself, the cards you can play are the ones standing proud */
  function say(v) {
    const open = v.table.filter((p) => !p.defence);
    if (v.over) return "";
    if (v.leading) {
      if (!v.table.length) return "Your lead, play any card";
      if (open.length) return v.them.are + " answering";
      return v.plays.length ? "Add a card that matches the table, or end the round" : "All beaten, so end the round";
    }
    if (!v.table.length) return v.them.lead;
    if (!open.length) return v.them.may + " add a card";
    const one = v.table.length === 1;
    return "Beat the " + name(open[0].attack) + (open.length > 1 ? " first" : "") +
      (v.canPass ? ", pass " + (one ? "it" : "them") + " on with another " + rank(open[0].attack) : "") +
      ", or take " + (one ? "it" : "the cards");
  }

  const ENDS = {
    lose: ["DURAK"],
    win: ["You’re out of cards", "So the other side is the durak, which is Russian for fool"],
    draw: ["A draw", "You both ran out, so nobody is the fool"],
  };

  /* how thrown-in cards come to rest: turn, and distance from the pile */
  const HEAP = [[-14, 0, 0], [9, 8, 5], [-31, -5, 10], [24, 4, -7], [-3, -9, 3], [47, 6, 9], [-52, 1, -4]];

  window.DurakTable = function (root) {
    root.classList.add("deep");
    root.textContent = "";
    const far = make("div", "far"), deck = make("div", "deck"), foe = make("div", "foe"), heap = make("div", "heap");
    const bout = make("div", "bout"), hand = make("div", "hand"), bar = make("div", "bar");
    const line = make("p", "line"), acts = make("div", "acts");
    const act = make("button", "btn"), deal = make("button", "btn quiet");
    act.type = deal.type = "button";
    line.setAttribute("role", "status");
    foe.setAttribute("role", "img");
    heap.setAttribute("role", "img");
    acts.append(act, deal);
    bar.append(line, acts);
    far.append(deck, foe, heap);
    root.append(far, bout, bar, hand);

    let last = null, held = -1;

    const middle = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth };
    };

    function fly(el, from, wait) {
      const to = middle(el);
      const dx = from.x - to.x, dy = from.y - to.y, size = from.w / to.w;
      if (Math.abs(dx) + Math.abs(dy) < 3) return;
      el.animate(
        [{ translate: dx + "px " + dy + "px", scale: String(size), zIndex: 9 }, { translate: "0px 0px", scale: "1", zIndex: 9 }],
        { duration: 300, delay: wait || 0, easing: "cubic-bezier(0.25, 0.7, 0.25, 1)", fill: "backwards" }
      );
    }

    /* a card that has left the table: seen off to wherever it went, then gone */
    function leave(el, from, to) {
      const box = root.getBoundingClientRect();
      const g = make("div", "card gone");
      g.style.cssText = el.style.cssText;
      put(g, { w: from.w + "px" });
      g.style.left = from.x - box.left - from.w / 2 + "px";
      g.style.top = from.y - box.top - from.w * 0.75 + "px";
      root.appendChild(g);
      g.animate(
        [{ translate: "0px 0px", scale: "1" }, { translate: to.x - from.x + "px " + (to.y - from.y) + "px", scale: String(to.w / from.w) }],
        { duration: 280, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }
      ).finished.then(() => g.remove(), () => g.remove());
    }

    function draw(v) {
      const was = new Map();
      if (last) root.querySelectorAll("[data-card]").forEach((el) => was.set(el.dataset.card, { el, at: middle(el) }));
      if (hand.contains(document.activeElement)) held = Number(document.activeElement.dataset.i);
      else if (document.activeElement === act) held = 0;

      /* the far side: the deck with the trump under it, their hand, the pile */
      deck.textContent = "";
      const under = Math.ceil((v.deck - 1) / 5);
      const t = face(v.trump);
      t.classList.add("trump");
      t.setAttribute("aria-label", cap(SUIT[v.trump.s]) + " are trumps");
      delete t.dataset.card;
      deck.append(t);
      for (let k = 0; k < under; k++) deck.append(back({ k }));
      if (v.deck) deck.append(make("p", "note", v.deck + " left"));
      /* once it has been drawn, the trump stays as a faded reminder of the suit */
      deck.classList.toggle("is-gone", !v.deck);

      foe.replaceChildren(...Array.from({ length: v.foe }, (_, i) => back({ i: i - (v.foe - 1) / 2 })));
      put(foe, { n: v.foe });
      foe.setAttribute("aria-label", v.them.hold + " " + v.foe + (v.foe === 1 ? " card" : " cards"));

      heap.replaceChildren(...HEAP.slice(0, Math.ceil(v.discard / 4)).map(([r, dx, dy]) => back({ r: r + "deg", dx, dy })));
      heap.setAttribute("aria-label", v.discard + " cards out of play");

      /* the round */
      const first = v.table.find((p) => !p.defence);
      const several = v.table.filter((p) => !p.defence).length > 1;
      bout.replaceChildren(...v.table.map((p) => {
        const pair = make("div", "pair");
        pair.append(face(p.attack));
        if (p.defence) { const d = face(p.defence); d.classList.add("over"); pair.append(d); }
        if (!v.leading && several && p === first) pair.classList.add("next");
        return pair;
      }));
      bout.dataset.n = v.table.length;
      if (v.over) {
        const end = make("div", "end"), words = make("div");
        words.append(make("h3", "", ENDS[v.over][0]));
        if (ENDS[v.over][1]) words.append(make("p", "", ENDS[v.over][1]));
        if (v.over !== "draw") {
          const fool = put(make("div", "card fool"), { x: 1, y: 4 });
          fool.setAttribute("role", "img");
          fool.setAttribute("aria-label", "The jester");
          end.append(fool);
        }
        end.append(words);
        bout.append(end);
      }

      /* your hand; on a narrow screen a big one is held in two rows */
      const rows = v.hand.length > 11 && root.clientWidth < 520 ? 2 : 1;
      const per = Math.ceil(v.hand.length / rows);
      hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
        const fan = make("div", "fan"), part = v.hand.slice(r * per, (r + 1) * per);
        put(fan, { n: Math.max(part.length, 2) });
        fan.classList.toggle("behind", r < rows - 1);
        part.forEach((c, k) => {
          const i = r * per + k;
          const el = put(face(c, "button"), { i: k - (part.length - 1) / 2 });
          el.type = "button";
          el.dataset.i = i;
          el.disabled = !v.plays.includes(i);
          el.setAttribute("aria-label", cap(name(c)));
          el.addEventListener("click", () => v.onPlay(i));
          fan.append(el);
        });
        return fan;
      }));

      /* the words, and the one thing besides a card you can do */
      const now = say(v);
      if (line.textContent !== now) line.textContent = now;
      const does = v.over ? ["Deal again", v.deal] : v.take ? [v.table.length > 1 ? "Take the cards" : "Take the card", v.take] : v.done ? ["End the round", v.done] : null;
      act.hidden = !does;
      if (does) { act.textContent = does[0]; act.onclick = does[1]; }
      act.classList.toggle("primary", !!does && !v.take);
      deal.hidden = !!v.over;
      deal.textContent = "New deal";
      deal.onclick = v.deal;

      /* the keyboard keeps its place in the hand from one move to the next */
      if (held >= 0 && (document.activeElement === document.body || !document.activeElement)) {
        const can = Array.from(hand.querySelectorAll("button:not(:disabled)"));
        const to = can.find((b) => Number(b.dataset.i) >= held) || can[can.length - 1] || (does ? act : null);
        if (to) { to.focus({ preventScroll: true }); held = -1; }
      }

      if (!still.matches && root.offsetWidth) {
        const pack = middle(deck.querySelector(".card")), them = middle(foe), pile = middle(heap);
        const size = (foe.querySelector(".card") || heap).offsetWidth || pack.w;
        them.w = pile.w = size;
        const fresh = !last || v.deck > last.deck;
        let k = 0;
        root.querySelectorAll("[data-card]").forEach((el) => {
          const old = !fresh && was.get(el.dataset.card);
          was.delete(el.dataset.card);
          if (old) return fly(el, old.at);
          const mine = hand.contains(el);
          fly(el, mine ? pack : them, mine ? k++ * 45 : 0);
        });
        if (last && !fresh) was.forEach(({ el, at }) => leave(el, at, v.discard > last.discard ? pile : them));
      }
      last = { deck: v.deck, discard: v.discard };
    }

    return { draw };
  };
})();
