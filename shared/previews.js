/* Previews: one real picture per project - a screenshot of the thing running,
 * a photo of the hardware, or the plot from the paper. Nothing drawn or
 * generated, except that Penumbra has its own cover from itch.io, and Euler
 * and Bach have their portraits. Files live
 * in previews/ (JPEG, at most 960 px wide; the pixel-art cover is a PNG).
 *
 * script.js asks for a preview by project title; a title with no entry gets
 * the hatched placeholder, which is the honest answer until there is a real
 * screenshot to show.
 */

(function () {
  const P = {
    "Drone Strike Map": "/previews/drone-strike-map.jpg?v=4",
    "Penumbra": "/previews/penumbra.png",
    "Bach Works Guitar Arranger": "/previews/bach.jpg",
    "Sheet2Tab": "/previews/sheet2tab.jpg",
    "Chess Vision Bot": "/previews/chess-vision-bot.jpg",
    "YT Grab": "/previews/yt-grab.jpg",
    "MoveGrade": "/previews/movegrade.jpg?3",
    "Triton Trails": "/previews/triton-trails.jpg?v=2",
    "Advent of Code 2025": "/previews/advent-of-code-2025.jpg",
    "Durak": "/previews/durak.jpg",
    "Yavalath & Pentalath": "/previews/yavalath.jpg",
    "Project Euler": "/previews/project-euler.jpg",
    "Shooting scores": "/previews/shooting-scores.jpg",
    "Aimtrainer": "/previews/aimtrainer.jpg",
    "Yagi-Uda radar": "/previews/yagi-uda-radar.jpg",
    "CanSat 2025": "/previews/cansat-2025.jpg",
    "Neural scaling laws": "/previews/neural-scaling-laws.jpg",
    "Open clusters": "/previews/globular-clusters.jpg",
    "Drawer": "/previews/drawer.jpg",
  };

  window.projectPreviewSrc = function (title) {
    return P[title] || null;
  };

  window.projectPreview = function (title) {
    const src = P[title];
    if (!src) return null;
    return '<img src="' + src + '" alt="" loading="lazy" decoding="async">';
  };
})();
