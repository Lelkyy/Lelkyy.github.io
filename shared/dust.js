/* One effect, used for one thing: a picture turning into the next one.
 *
 *   Dust.ready(img)          fetch, decode and put it on the graphics card;
 *                            resolves to false if the picture never arrived
 *   Dust.leave(img, opts)    blow img away, right to left, wind to the right
 *
 * The next picture is ordinary HTML and is already in place underneath, so
 * nothing on the page waits for this. Without WebGL, or when the visitor has
 * asked for less motion, leave() does nothing and the pictures simply swap.
 */
(function () {
  "use strict";

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const VERT = `
  attribute vec2 a;
  uniform vec2 uRes, uPos, uGrid;
  uniform float uCell, uDpr, uP, uWind;
  varying vec2 vCell;
  varying float vA;
  float hash(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
  float noise(vec2 q) {
    vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 g = a / uGrid;
    float h = hash(a + 7.);
    /* a cell lets go when the front reaches it; the front is a ragged line */
    float order = (1. - g.x) * .74 + noise(g * vec2(uGrid.x / uGrid.y, 1.) * 7.) * .2 + h * .06;
    float t = clamp((uP * 1.4 - order) / .4, 0., 1.);
    float e = t * t;
    vec2 pos = uPos + (a + .5) * uCell;
    vec2 swirl = vec2(noise(g * 9. + uP * 1.5), noise(g * 9. + 40. + uP * 1.5)) - .5;
    pos += vec2(uWind * (.35 + .65 * h), -uWind * .16) * e + swirl * uWind * .55 * e;
    vCell = a;
    vA = 1. - smoothstep(.25, 1., t);
    gl_PointSize = uCell * uDpr * (1. - .55 * t);
    vec2 c = pos / uRes * 2. - 1.;
    gl_Position = vec4(c.x, -c.y, 0., 1.);
  }`;
  const FRAG = `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uSpan;
  uniform vec4 uCrop;
  uniform vec3 uBack;
  varying vec2 vCell;
  varying float vA;
  void main() {
    vec2 q = (vCell + gl_PointCoord) / uSpan;
    if (vA <= 0. || q.x > 1. || q.y > 1.) discard;
    vec2 uv = uCrop.xy + q * uCrop.zw;
    /* a picture that does not fill its frame shows the frame's own colour */
    bool inside = uv.x >= 0. && uv.x <= 1. && uv.y >= 0. && uv.y <= 1.;
    gl_FragColor = vec4(inside ? texture2D(uTex, uv).rgb : uBack, 1.) * vA;
  }`;

  /* one canvas per frame of pictures */
  class Stage {
    constructor(host) {
      this.canvas = document.createElement("canvas");
      this.canvas.className = "dust";
      this.canvas.setAttribute("aria-hidden", "true");
      const gl = (this.gl = this.canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }));
      if (!gl) throw new Error("no webgl");
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(prog, s);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("no program");
      gl.useProgram(prog);
      this.u = {};
      ["uRes", "uPos", "uGrid", "uCell", "uDpr", "uP", "uWind", "uCrop", "uSpan", "uBack"].forEach((n) => (this.u[n] = gl.getUniformLocation(prog, n)));
      this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      const a = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.textures = new Map();
      this.run = 0;
      this.key = "";
      host.appendChild(this.canvas);
      this.canvas.addEventListener("webglcontextlost", () => { this.lost = true; this.canvas.hidden = true; });
    }

    texture(img) {
      const src = img.currentSrc || img.src;
      let t = this.textures.get(src);
      if (t) return t;
      const gl = this.gl;
      t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.textures.set(src, t);
      return t;
    }

    /* the grid of points only changes when the picture's size does */
    grid(cols, rows) {
      if (this.key === cols + "x" + rows) return;
      this.key = cols + "x" + rows;
      const p = new Float32Array(cols * rows * 2);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++) { p[i++] = x; p[i++] = y; }
      this.gl.bufferData(this.gl.ARRAY_BUFFER, p, this.gl.STATIC_DRAW);
      this.count = cols * rows;
    }

    leave(img, ms) {
      const { gl, u, canvas } = this;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const at = canvas.getBoundingClientRect(), box = img.getBoundingClientRect();
      const w = Math.round(at.width * dpr), h = Math.round(at.height * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);

      const fit = drawn(img, box);
      /* cells are whole device pixels, on whole device pixels: anything else
         leaves hairlines between them while the picture is still intact */
      const size = Math.ceil(Math.max(3, Math.sqrt((fit.w * fit.h) / 60000)) * dpr) / dpr;
      const cols = Math.ceil(fit.w / size), rows = Math.ceil(fit.h / size);
      const snap = (v) => Math.round(v * dpr) / dpr;
      this.grid(cols, rows);
      gl.bindTexture(gl.TEXTURE_2D, this.texture(img));
      gl.uniform2f(u.uRes, w / dpr, h / dpr);
      gl.uniform2f(u.uPos, snap(fit.x - at.left), snap(fit.y - at.top));
      gl.uniform2f(u.uSpan, fit.w / size, fit.h / size);
      gl.uniform3fv(u.uBack, fit.back);
      gl.uniform2f(u.uGrid, cols, rows);
      gl.uniform1f(u.uCell, size);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uWind, Math.min(fit.w * 0.2, 240));
      gl.uniform4f(u.uCrop, fit.u, fit.v, fit.uw, fit.vh);

      const run = ++this.run, t0 = performance.now();
      const draw = (p) => {
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (p < 1) { gl.uniform1f(u.uP, p); gl.drawArrays(gl.POINTS, 0, this.count); }
      };
      draw(0);
      const step = (now) => {
        if (run !== this.run) return;
        const p = Math.min(Math.max(now - t0, 0) / ms, 1);
        draw(p);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  /* where object-fit actually puts the picture, and which part of it shows */
  function drawn(img, box) {
    const css = getComputedStyle(img), nw = img.naturalWidth, nh = img.naturalHeight;
    const pos = css.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
    const pick = css.objectFit === "contain" ? Math.min : Math.max;
    const k = pick(box.width / nw, box.height / nh), uw = box.width / (nw * k), vh = box.height / (nh * k);
    return { x: box.left, y: box.top, w: box.width, h: box.height, back: (css.backgroundColor.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => v / 255), u: (1 - uw) * pos[0], v: (1 - vh) * pos[1], uw, vh };
  }

  const stages = new WeakMap();
  function stageOf(img) {
    const host = img.closest("[data-dust]");
    if (!host || still.matches) return null;
    if (!stages.has(host)) {
      let s = null;
      try { s = new Stage(host); } catch (e) { /* the pictures just swap */ }
      stages.set(host, s);
    }
    const s = stages.get(host);
    return s && !s.lost ? s : null;
  }

  window.Dust = {
    async ready(img) {
      img.loading = "eager";
      try { await img.decode(); } catch (e) { return false; }
      const s = stageOf(img);
      if (s) s.texture(img);
      return true;
    },
    leave(img, ms = 1100) {
      const s = stageOf(img);
      if (s && img.complete && img.naturalWidth) s.leave(img, ms);
    },
  };
})();
