/* The projects, and the page that lists them.
 *
 * Every project carries a category (software | hardware | research), a caption
 * written for a reader rather than a search engine, tech tags, links and a
 * status. `archived: true` keeps a project's page but takes it out of the
 * main list: it is named in one line at the foot of the projects page.
 *
 * The home page is plain HTML and does not read this file.
 */

/* ---------- projects ---------- */

const projects = [
  /* strongest first; the list and the previous/next links follow this order */
  {
    title: "Drone Strike Map",
    cat: "software",
    status: "live",
    featured: true,
    caption:
      "Every reported drone and missile strike in the Russia-Ukraine war, day by day, with the outlet behind each figure. 51 sources in 3 languages, read every 30 minutes, and a public API.",
    tags: ["Python", "SQLite", "systemd", "Leaflet"],
    links: [
      { name: "see it live", url: "/live/#map" },
      { name: "open the map", url: "https://dronestrikemap.com/" },
      { name: "public API", url: "https://dronestrikemap.com/api/strikes" },
    ],
  },
  {
    title: "MoveGrade",
    cat: "software",
    status: "live",
    caption:
      "A Chrome extension that grades every chess move on lichess and chess.com as it's played, from Brilliant to Blunder, on chess.com's own thresholds. Stockfish runs inside the extension, and openings are checked against a book of 3,328 named lines first.",
    summary:
      "A Chrome extension for lichess and chess.com. After every move it shows a grade, from Brilliant to Blunder, on chess.com's own thresholds. Stockfish runs inside the extension, and openings are checked against a book of 3,328 named lines before the engine is asked.",
    tags: ["JavaScript", "Chrome extension", "Stockfish WASM", "chess.js"],
    links: [
      { name: "try it live", url: "/live/#movegrade" },
      { name: "download", url: "https://github.com/Lelkyy/MoveGrade/archive/refs/heads/main.zip" },
      { name: "source", url: "https://github.com/Lelkyy/MoveGrade" },
    ],
  },
  {
    title: "Penumbra",
    cat: "software",
    status: "live",
    caption:
      "Hold a coastal fortress against a campaign of named capital ships. You lay the guns yourself and mark what to hit while the enemy keeps sailing. Released on itch.io.",
    tags: ["Python", "PyQt6", "OpenGL"],
    links: [
      { name: "play on itch.io", url: "https://elkyy.itch.io/penumbra" },
      { name: "source", url: "https://github.com/Lelkyy/Penumbra" },
    ],
  },
  {
    title: "Triton Trails",
    cat: "software",
    status: "wip",
    caption:
      "A navigation app for the UC San Diego campus. Add your classes and it routes you on the footpaths, stairs and bike paths students actually use, with live shuttles, buses and Spin scooters. I lead a team of three.",
    summary:
      "Google Maps doesn't know UCSD's footpaths or bike paths. Triton Trails builds its own map of them and routes walks, bike rides, scooter trips and transit across it. Add your classes and it tells you when to leave, which door to use and which floor the room is on.",
    tags: ["TypeScript", "React", "MapLibre", "GTFS"],
    /* no source link: the repository is private */
    links: [],
  },
  {
    title: "CanSat 2025",
    cat: "hardware",
    caption:
      "A can-sized satellite for the UK CanSat competition, built by Team Re-LAACS, seven of us at Tonbridge School. I led the team, and my part was the payload and the radio.",
    tags: ["RF", "telemetry", "payload"],
    links: [
      {
        name: "critical design review",
        url: "/Documentation/Tonbridge CanSat_ReLAACS_ 2024-25 CDR .pdf",
        title: "Team Re-LAACS Critical Design Review",
      },
    ],
  },
  {
    title: "Bach Works Guitar Arranger",
    cat: "software",
    status: "live",
    caption:
      "Arranges Bach for a band of guitars and a bass, one voice per player and one note at a time. 3,445 arrangements are published as Guitar Pro files, each with sheet music for every player, notation over tablature.",
    summary:
      "The arranger reads a score, works out which melodic line is which, and gives each line to a different player. Every part plays one note at a time. The library holds 3,445 arrangements as Guitar Pro files, and every one can be opened as sheet music for each player and saved as a PDF.",
    tags: ["Python", "PyGuitarPro", "mido", "MuseScore"],
    links: [
      { name: "the library", url: "/fuguesplit/" },
      { name: "source", url: "https://github.com/Lelkyy/Lelkyy.github.io/tree/main/fuguesplit/src" },
    ],
  },
  {
    title: "Neural scaling laws",
    cat: "research",
    caption:
      "Multilayer perceptrons written from scratch in NumPy, trained at many sizes, learning rates and epoch counts to see how performance scales. The library is on PyPI as elkwork; the paper is 57 pages.",
    tags: ["Python", "NumPy", "LaTeX"],
    links: [
      { name: "the paper", url: "/Documentation/Investigating_neural_scaling_laws.pdf", title: "Investigating Neural Scaling Laws in a Multilayer Perceptron" },
      { name: "elkwork on PyPI", url: "https://pypi.org/project/elkwork/" },
      { name: "source", url: "https://github.com/Lelkyy/Scratch-MLP-implementation" },
      { name: "code and models", url: "/MLP all documents (2).zip" },
      { name: "digit reader", url: "/case/?p=drawer" },
    ],
  },
  {
    title: "Open clusters",
    cat: "research",
    caption:
      "Do primordial binary stars change how long an open cluster survives? A 2D N-body simulation run at four binary fractions, a paper and a poster.",
    tags: ["Python", "NumPy"],
    links: [
      { name: "the paper", url: "/Documentation/Physics_investigation (2).pdf", title: "How Does the Primordial Binary Fraction Affect the Survival Time of an Open Cluster in the Galactic Disk?" },
      { name: "the poster", url: "/Documentation/Physics_investigation_poster.pdf", title: "Primordial binaries and open cluster survival, poster" },
      { name: "source", url: "https://github.com/Lelkyy/N-body-simulation" },
    ],
  },
  {
    title: "Yagi-Uda radar",
    cat: "hardware",
    status: "wip",
    caption:
      "A 14.5 dBi Yagi-Uda feeding RF transceivers off a Raspberry Pi 3 to range a target. The antenna works and the ranging doesn't yet.",
    tags: ["Raspberry Pi", "RF", "antenna"],
    links: [{ name: "source", url: "https://github.com/Lelkyy/Yagi-rifle-code" }],
  },
  {
    title: "Sheet2Tab",
    cat: "software",
    status: "wip",
    caption:
      "Give it a PDF of a score and it hands back classical-guitar tablature under the notation, with an editor for the bars it misreads. Also transcribes from a recording or a video of a page.",
    tags: ["Python", "PyMuPDF", "MusicXML"],
    links: [
      { name: "example output", url: "/Documentation/sheet2tab_example.pdf", title: "Sheet2Tab example output" },
      { name: "source", url: "https://github.com/Lelkyy/Sheet2Tab" },
    ],
  },
  {
    title: "Yavalath & Pentalath",
    cat: "software",
    caption:
      "A-Level coursework: both hex board games in full, with sound and a computer opponent. Yavalath was itself designed by a program.",
    tags: ["Python"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/Computer-science-NEA-Yavalath-" },
      { name: "the rules", url: "https://boardgamegeek.com/boardgame/33767/yavalath" },
    ],
  },
  {
    title: "Chess Vision Bot",
    cat: "software",
    status: "wip",
    caption:
      "Watches a chessboard on your screen, rebuilds the position and says what to play. The engine is being ported to C++ for speed.",
    tags: ["Python", "PyQt5", "python-chess", "C++"],
    links: [],
  },
  {
    title: "Durak",
    cat: "software",
    status: "live",
    caption:
      "The Russian card game, with transfers. Play the machine right here on this page, or open a table and play a friend browser to browser. No server and no account.",
    tags: ["JavaScript", "WebRTC"],
    links: [
      { name: "play here", url: "#durak" },
      { name: "play online", url: "/durak-online/" },
      { name: "source", url: "https://github.com/Lelkyy/Lelkyy.github.io/blob/main/durak-online/durak-online.js" },
    ],
  },
  {
    title: "Project Euler",
    cat: "software",
    caption: "Sixty-nine solved, each solution as it was written. The Python runs in your browser.",
    tags: ["Python", "Pyodide"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/Project-Euler" },
      { name: "the archive", url: "https://projecteuler.net/archives" },
    ],
  },
  {
    title: "YT Grab",
    archived: true,
    cat: "software",
    status: "live",
    caption:
      "A Windows app that downloads YouTube videos and playlists as mp3 or mp4, merges a playlist into one file, and can play the songs into a virtual microphone for a voice call. One PowerShell file and a WPF window.",
    tags: ["PowerShell", "WPF", "yt-dlp", "NAudio"],
    links: [{ name: "source", url: "/YTGrab_source.zip" }],
  },
  {
    title: "Drawer",
    archived: true,
    cat: "research",
    caption:
      "A companion to the MLP work: draw a digit and watch the trained network read it back, one layer at a time.",
    tags: ["Python", "NumPy"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/Elkwork-live-demo" },
      { name: "training example", url: "https://github.com/Lelkyy/Elkwork-training-example" },
      { name: "zip", url: "/Drawer_source.zip" },
    ],
  },
  {
    title: "Shooting scores",
    archived: true,
    cat: "software",
    caption: "Plots a season of club scores so you can see whether practice is working.",
    tags: ["Python"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/Shooting-score-visualiser" },
      { name: "zip", url: "/Shooting score visualiser.zip" },
    ],
  },
  {
    title: "Advent of Code 2025",
    archived: true,
    cat: "software",
    caption: "The December puzzles, one file a day.",
    tags: ["Python"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/Advent-of-Code-2025" },
      { name: "the puzzles", url: "https://adventofcode.com/2025" },
    ],
  },
  {
    title: "Aimtrainer",
    archived: true,
    cat: "software",
    status: "old",
    caption: "The first thing made in PyGame. Click the circles before they go.",
    tags: ["Python", "pygame"],
    links: [
      { name: "source", url: "https://github.com/Lelkyy/AimTrainer" },
      { name: "zip", url: "/Aimtrainer_source/Aimtrainer.zip" },
    ],
  },
];

/* ---------- helpers ---------- */

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

const isExternal = (url) => /^https?:\/\//i.test(url);

/* A string wrapped in [ brackets ] is an unfilled slot. */
const isSlot = (s) => typeof s === "string" && /^\s*\[.*\]\s*$/.test(s);

function linkEl(link) {
  const a = el("a", null, link.name);
  if (link.pending || !link.url) {
    a.href = "";
    a.classList.add("disabled");
    a.setAttribute("aria-disabled", "true");
    a.tabIndex = -1;
    const wrap = el("span");
    wrap.appendChild(a);
    const why = link.why || "not published yet";
    wrap.appendChild(el("span", "soon", "soon"));
    wrap.title = why;
    wrap.appendChild(el("span", "why", ", " + why));
    return wrap;
  }
  a.href = link.url;
  if (isExternal(link.url)) {
    a.target = "_blank";
    a.rel = "noopener";
  } else {
    /* An internal link that is not a page is a file, and a file is offered
       as a download. Test the path alone: a page link carries a query
       (case.html?p=<slug>) or is a bare fragment (#durak), and matching the
       whole URL made those look extension-less - so the browser saved the
       page to disk instead of opening it. */
    const path = link.url.split(/[?#]/)[0];
    if (/\.pdf$/i.test(path)) {
      /* A paper is meant to be read, so it opens in the site's own reader
         rather than landing in the downloads folder. Saving a copy is still
         one click away, on that page. */
      a.href = "/doc/?f=" + encodeURIComponent(path) + (link.title ? "&t=" + encodeURIComponent(link.title) : "");
    } else if (path && !/\.html?$/i.test(path)) {
      a.setAttribute("download", "");
    }
  }
  return a;
}

const STATUS_LABEL = { live: "live", wip: "in progress", old: "early", placeholder: "placeholder" };

/* the project's one real picture */
function previewEl(p) {
  const box = el("div", "pv");
  const svg = window.projectPreview && window.projectPreview(p.title);
  if (svg) box.innerHTML = svg;
  else box.classList.add("pv-empty");
  box.setAttribute("aria-hidden", "true");
  return box;
}

/* Every project has a page. Most are case.html?p=<slug>; a few have a page
   of their own. The slug is the title, lower-cased, non-letters to hyphens. */
const PAGE = {
  "Drone Strike Map": "/project/",
  "Bach Works Guitar Arranger": "/fuguesplit/",
  "Project Euler": "/practice/euler/",
};

function slugFor(p) {
  return p.title.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function pageFor(p) {
  return PAGE[p.title] || "/case/?p=" + slugFor(p);
}

/* the page first, then whatever the entry lists */
function allLinks(p) {
  return [{ name: "about", url: pageFor(p) }].concat(p.links || []);
}

/* first real destination a card can take you to */
function primaryLink(p) {
  return allLinks(p).find((l) => l.url && !l.pending) || null;
}

const listed = projects.filter((p) => !p.archived);

/* One row: picture, words, links. The picture and the title both go to the
   project's page; the links column holds only what the page itself does not. */
function projectCard(p) {
  const card = el("article", "project-card");
  card.dataset.cat = p.cat;

  const door = el("a");
  door.href = pageFor(p);
  door.tabIndex = -1;
  door.setAttribute("aria-hidden", "true");
  door.appendChild(previewEl(p));
  card.appendChild(door);

  const body = el("div", "project-body");
  const top = el("div", "top");
  const h = el("h2");
  const a = el("a", null, p.title);
  a.href = pageFor(p);
  h.appendChild(a);
  top.appendChild(h);
  if (p.status === "wip") top.appendChild(el("span", "status", STATUS_LABEL.wip));
  body.appendChild(top);
  body.appendChild(el("p", "caption", p.caption));
  body.appendChild(el("p", "made", p.tags.join(", ")));
  card.appendChild(body);

  const links = el("div", "links");
  (p.links || []).slice(0, 4).forEach((l) => links.appendChild(linkEl(l)));
  card.appendChild(links);
  return card;
}

/* ---------- projects page ---------- */

function initProjects() {
  const grid = document.getElementById("project-grid");
  if (!grid) return;

  listed.forEach((p) => grid.appendChild(projectCard(p)));
  const cards = Array.from(grid.children);
  const buttons = Array.from(document.querySelectorAll(".filter"));

  const counts = { all: cards.length };
  cards.forEach((c) => (counts[c.dataset.cat] = (counts[c.dataset.cat] || 0) + 1));
  buttons.forEach((b) => (b.querySelector(".count").textContent = counts[b.dataset.filter] || 0));

  const small = document.getElementById("project-smaller");
  const old = projects.filter((p) => p.archived);
  if (small && old.length) {
    small.append("Older and smaller: ");
    old.forEach((p, i) => {
      if (i) small.append(i === old.length - 1 ? " and " : ", ");
      const a = el("a", null, p.title);
      a.href = pageFor(p);
      small.append(a);
    });
    small.append(".");
  }

  /* rows that are filtered out blow away; the rest close up underneath */
  function apply(filter, first) {
    if (!buttons.some((b) => b.dataset.filter === filter)) filter = "all";
    const leaving = cards.filter((c) => !c.hidden && filter !== "all" && c.dataset.cat !== filter);
    if (!first && window.Dust) leaving.forEach((c, i) => Dust.crumble(c, { ms: 1000, delay: Math.min(i, 6) * 40, cell: 4 }));
    cards.forEach((c) => (c.hidden = !(filter === "all" || c.dataset.cat === filter)));
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    if (!first) history.replaceState(null, "", filter === "all" ? location.pathname : "#" + filter);
  }

  buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
  apply((location.hash || "").replace("#", ""), true);
}

/* ---------- the live map ---------- */

/* The Drone Strike Map is framed here rather than photographed. Its own server
 * decides who is allowed to do that - the content policy it serves names this
 * site - so the frame is only mounted from an origin on that list. Anywhere
 * else (a local preview, a fork, someone's mirror) the still underneath
 * stands, which is also what a visitor without scripting sees. Better a
 * picture that loads than a frame the browser refuses and leaves blank.
 */
/* Empty until the map's server names this site in its frame-ancestors
   header; add "https://lelkyy.github.io" here once it does. */
const FRAME_ALLOWED = [];

function initLiveFrame() {
  const box = document.querySelector(".live-embed");
  if (!box) return;

  const src = box.dataset.liveSrc;
  if (!src) return;
  if (FRAME_ALLOWED.indexOf(location.origin) === -1) return;

  const frame = el("iframe", "live-frame");
  frame.src = src;
  frame.title = "The Drone Strike Map, live";
  frame.loading = "lazy";
  frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

  box.textContent = "";
  box.appendChild(frame);
  box.classList.add("is-live");
}

window.addEventListener("DOMContentLoaded", () => {
  initProjects();
  initLiveFrame();
});
