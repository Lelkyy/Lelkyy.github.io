/* Durak, two players, browser to browser.
 *
 * One peer hosts and owns the game: every move from either side goes through
 * `apply` on the host, and the host sends the whole state back to both. The
 * guest only ever proposes. Transport is WebRTC through PeerJS's public
 * broker (signalling only - the cards never touch a server).
 *
 * Rules are the same as durak.js: 36 cards, trump from the bottom of the deck,
 * add-on by rank, six cards on the table at most, never more unbeaten than the
 * defender holds - and transfers: a defender who has beaten nothing may lay a
 * card of the table's rank and hand the bout to the other side.
 */

(function () {
  const SUITS = ["♠", "♣", "♥", "♦"];
  const RANKS = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const HAND = 6;

  /* ---------- the engine: pure functions on a state object ---------- */

  const val = (c) => RANKS.indexOf(c.r);
  const isTrump = (S, c) => c.s === S.trump.s;
  const beats = (S, d, a) =>
    (isTrump(S, d) && !isTrump(S, a)) || (d.s === a.s && val(d) > val(a));
  const unbeaten = (S) => S.table.filter((p) => !p.defence);
  const other = (p) => 1 - p;

  function tableRanks(S) {
    const rs = new Set();
    S.table.forEach((p) => {
      rs.add(p.attack.r);
      if (p.defence) rs.add(p.defence.r);
    });
    return rs;
  }

  function sortHand(S, h) {
    h.sort((a, b) => {
      const ta = isTrump(S, a) ? 1 : 0;
      const tb = isTrump(S, b) ? 1 : 0;
      if (ta !== tb) return ta - tb;
      if (a.s !== b.s) return a.s.localeCompare(b.s);
      return val(a) - val(b);
    });
  }

  function newState() {
    const deck = [];
    SUITS.forEach((s) => RANKS.forEach((r) => deck.push({ r, s })));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const S = { deck, trump: deck[0], hands: [[], []], table: [], discard: 0, attacker: 0, over: null };
    for (let i = 0; i < HAND; i++) { S.hands[0].push(deck.pop()); S.hands[1].push(deck.pop()); }
    S.hands.forEach((h) => sortHand(S, h));
    const lowest = (h) => {
      const t = h.filter((c) => isTrump(S, c));
      return t.length ? Math.min(...t.map(val)) : 99;
    };
    S.attacker = lowest(S.hands[0]) <= lowest(S.hands[1]) ? 0 : 1;
    return S;
  }

  function canTransfer(S, c, receiverHand) {
    if (!S.table.length || S.table.length >= HAND) return false;
    if (S.table.some((p) => p.defence)) return false;
    if (c.r !== S.table[0].attack.r) return false;
    return receiverHand.length >= S.table.length + 1;
  }

  /* what player p may do right now */
  function legal(S, p) {
    const hand = S.hands[p];
    const out = { cards: [], take: false, done: false };
    if (S.over !== null) return out;
    const def = other(S.attacker);
    if (p === S.attacker) {
      const open = unbeaten(S).length;
      hand.forEach((c, i) => {
        if (!S.table.length) return out.cards.push(i);
        if (S.table.length >= HAND) return;
        if (open >= S.hands[def].length) return;
        if (tableRanks(S).has(c.r)) out.cards.push(i);
      });
      out.done = S.table.length > 0 && open === 0;
    } else {
      const open = unbeaten(S);
      if (open.length) {
        hand.forEach((c, i) => {
          if (canTransfer(S, c, S.hands[S.attacker]) || beats(S, c, open[0].attack)) out.cards.push(i);
        });
        out.take = true;
      }
    }
    return out;
  }

  function refill(S) {
    [S.hands[S.attacker], S.hands[other(S.attacker)]].forEach((h) => {
      while (h.length < HAND && S.deck.length) h.push(S.deck.pop());
    });
    S.hands.forEach((h) => sortHand(S, h));
  }

  function checkOver(S) {
    if (S.deck.length) return;
    const e0 = !S.hands[0].length, e1 = !S.hands[1].length;
    if (e0 && e1) S.over = "draw";
    else if (e0) S.over = 0;
    else if (e1) S.over = 1;
  }

  function endBout(S, taken) {
    const def = other(S.attacker);
    if (taken) {
      S.table.forEach((p) => { S.hands[def].push(p.attack); if (p.defence) S.hands[def].push(p.defence); });
    } else {
      S.discard += S.table.reduce((n, p) => n + (p.defence ? 2 : 1), 0);
    }
    S.table = [];
    refill(S);
    if (!taken) S.attacker = def;
    checkOver(S);
    if (S.over !== null && !S.scored) {
      S.scored = true;
      S.score = S.score || [0, 0];
      if (S.over !== "draw") S.score[S.over]++;
    }
  }

  /* Apply a move from player p. Returns an error string, or null. */
  function apply(S, p, m) {
    const L = legal(S, p);
    if (m.t === "card") {
      if (!L.cards.includes(m.i)) return "not playable";
      const c = S.hands[p].splice(m.i, 1)[0];
      if (p === S.attacker) {
        S.table.push({ attack: c, defence: null });
      } else if (canTransfer(S, c, S.hands[S.attacker])) {
        S.table.push({ attack: c, defence: null });
        S.attacker = p;
      } else {
        unbeaten(S)[0].defence = c;
        // a full table, or an attacker with nothing left to add, ends the bout
        if (!unbeaten(S).length) {
          const atk = S.hands[S.attacker];
          const canAdd = S.table.length < HAND && atk.some((x) => tableRanks(S).has(x.r)) && S.hands[p].length > 0;
          if (!canAdd) endBout(S, false);
        }
      }
      // a defender who ran out of cards mid-bout with the deck empty: the bout is won
      if (!S.deck.length && !S.hands[other(S.attacker)].length && !unbeaten(S).length) endBout(S, false);
      return null;
    }
    if (m.t === "take") {
      if (!L.take) return "nothing to take";
      endBout(S, true);
      return null;
    }
    if (m.t === "done") {
      if (!L.done) return "not yet";
      endBout(S, false);
      return null;
    }
    return "unknown move";
  }

  /* the engine alone, for tests */
  window.DurakEngine = { newState, legal, apply, canTransfer, unbeaten };
  if (typeof document === "undefined") return;

  /* ---------- networking ---------- */

  let peer = null, conn = null, me = -1, S = null;
  const $ = (id) => document.getElementById(id);
  const status = (t) => { $("lobby-status").textContent = t; };

  const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
  const makeCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
  const peerId = (code) => "leonid-durak-" + code;

  /* STUN is enough for most pairs of home connections. Players behind a
     symmetric NAT or a VPN need a TURN relay: get a free key from
     dashboard.metered.ca (20 GB/month) and add its servers here. */
  const ICE = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  };

  function newPeer(id) {
    return new Peer(id, { debug: 0, config: ICE });
  }

  function host() {
    const code = makeCode();
    $("btn-host").disabled = true;
    status("Opening the table…");
    peer = newPeer(peerId(code));
    peer.on("open", () => {
      me = 0;
      $("code-text").textContent = code;
      $("room-code").hidden = false;
      status("Waiting for the other player");
      history.replaceState(null, "", "#" + code);
    });
    peer.on("connection", (c) => {
      if (conn) { c.close(); return; }
      conn = c;
      wire();
      conn.on("open", () => {
        S = newState();
        send({ t: "state", S });
        begin();
      });
    });
    peer.on("error", (e) => { status("The table wouldn’t open: " + e.type); $("btn-host").disabled = false; });
  }

  function join(code) {
    code = code.trim().toLowerCase();
    if (code.length !== 6) return status("A code has six characters");
    status("Finding the table…");
    peer = newPeer();
    peer.on("open", () => {
      conn = peer.connect(peerId(code), { reliable: true });
      me = 1;
      wire();
      conn.on("open", () => status("You’re in, waiting for the deal"));
    });
    peer.on("error", (e) => status(e.type === "peer-unavailable" ? "No table has that code" : "The connection failed: " + e.type));
  }

  function send(msg) { if (conn && conn.open) conn.send(msg); }

  /* for poking at from the console */
  window.durakDebug = () => ({
    me, peerOpen: !!(peer && peer.open), peerId: peer && peer.id,
    conn: conn && {
      open: conn.open, peer: conn.peer,
      ice: conn.peerConnection && conn.peerConnection.iceConnectionState,
      sig: conn.peerConnection && conn.peerConnection.signalingState,
      gather: conn.peerConnection && conn.peerConnection.iceGatheringState,
    },
    S,
  });

  function wire() {
    conn.on("data", (msg) => {
      if (msg.t === "state") { S = msg.S; begin(); render(); }
      else if (msg.t === "move" && me === 0) {
        apply(S, 1, msg.m); // a move that isn't allowed changes nothing
        send({ t: "state", S });
        render();
      }
      else if (msg.t === "again" && me === 0) { redeal(); send({ t: "state", S }); render(); }
    });
    conn.on("close", () => { $("peer-text").textContent = "The other player left"; });
    conn.on("error", () => { $("peer-text").textContent = "The connection dropped"; });
  }

  function begin() {
    const first = !$("lobby").hidden;
    $("lobby").hidden = true;
    $("online-head").hidden = false;
    $("durak").hidden = false;
    $("peer-text").textContent = me === 0 ? "You dealt" : "They dealt";
    render();
    /* whoever came by link is still at the top of the page */
    if (first) $("online-head").scrollIntoView();
  }

  /* my move: the host applies it directly, the guest proposes it */
  function move(m) {
    if (!S || S.over !== null) return;
    if (me === 0) {
      const err = apply(S, 0, m);
      if (err) return;
      send({ t: "state", S });
      render();
    } else {
      send({ t: "move", m });
    }
  }

  /* a new deal keeps the running score; the loser of the last hand leads the next */
  function redeal() {
    const score = S && S.score;
    const loser = S && typeof S.over === "number" ? other(S.over) : null;
    S = newState();
    if (score) S.score = score;
    if (loser !== null) S.attacker = other(loser);
    return S;
  }

  function again() {
    if (me === 0) { redeal(); send({ t: "state", S }); render(); }
    else send({ t: "again" });
  }

  /* ---------- the table, from my seat ---------- */

  /* sounds come from the difference between the last state drawn and this one */
  let lastSeen = null;
  function soundFor(S) {
    const sfx = window.durakSfx;
    if (!sfx) return;
    const prev = lastSeen;
    lastSeen = { table: S.table.length, beaten: S.table.filter((p) => p.defence).length, discard: S.discard, over: S.over, hands: S.hands[0].length + S.hands[1].length };
    if (!prev) return;
    if (S.over !== null && prev.over === null) return sfx[S.over === me ? "win" : "lose"]();
    if (S.table.length === 0 && prev.table > 0) return sfx[S.discard > prev.discard ? "done" : "take"]();
    if (lastSeen.beaten > prev.beaten) return sfx.beat();
    if (S.table.length > prev.table) return sfx.play();
  }

  const FRIEND = { are: "They’re", lead: "They lead", may: "They may", hold: "They hold" };
  let table = null;

  function render() {
    const root = $("durak");
    if (!root || !S) return;
    soundFor(S);
    if (!table) table = DurakTable(root);
    const L = legal(S, me), foe = other(me), leading = S.attacker === me;
    table.draw({
      trump: S.trump, deck: S.deck.length, foe: S.hands[foe].length, table: S.table, hand: S.hands[me], discard: S.discard,
      leading,
      plays: L.cards,
      onPlay: (i) => move({ t: "card", i }),
      canPass: !leading && S.hands[me].some((c) => canTransfer(S, c, S.hands[foe])),
      take: L.take ? () => move({ t: "take" }) : null,
      done: L.done ? () => move({ t: "done" }) : null,
      deal: again,
      over: S.over === null ? null : S.over === "draw" ? "draw" : S.over === me ? "win" : "lose",
      them: FRIEND,
    });
    /* the running score, once there is one */
    if (S.score && (S.score[0] || S.score[1])) $("peer-text").textContent = "You " + S.score[me] + ", them " + S.score[foe];
  }

  /* ---------- lobby ---------- */

  $("btn-host").addEventListener("click", host);
  $("join-form").addEventListener("submit", (e) => { e.preventDefault(); join($("join-code").value); });
  $("btn-copy").addEventListener("click", () => {
    const url = location.origin + location.pathname + "#" + $("code-text").textContent;
    navigator.clipboard && navigator.clipboard.writeText(url).then(() => status("Link copied, now send it over"));
  });

  const fromHash = location.hash.replace("#", "");
  if (fromHash.length === 6) { $("join-code").value = fromHash; join(fromHash); }
})();
