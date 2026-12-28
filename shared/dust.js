/* Dust: the one effect on this site.
 *
 * Anything drawn here (a heading, a picture, a whole row of the page) is cut
 * into small square cells. At rest every cell sits where it was cut, so the
 * result looks exactly like the original. As `p` goes from 0 to 1 the cells
 * let go, one side first, and blow away.
 *
 * A cell's position is worked out from `p` alone, in the vertex shader.
 * Nothing is stored between frames, so an effect can be scrubbed by scroll,
 * run backwards to put the thing together again, or stopped at any point.
 *
 *   Dust.snapshot(el)      a canvas with el's text, pictures and grounds
 *   new Dust.Field(canvas) a WebGL surface; .sprite() cuts, .draw() paints
 *   Dust.crumble(el)       one-off: el's picture blows away over the page
 *
 * Without WebGL, or with reduced motion on, Dust.on is false and every page
 * works as plain HTML.
 */

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  const VERT = `
  attribute vec2 a;
  uniform vec2 uRes, uPos, uGrid, uWind;
  uniform float uCell, uDpr, uP, uDir, uTime, uFlip, uLine, uDepth, uFade;
  uniform vec3 uTrail[8];
  varying vec2 vCell;
  varying float vA, vT, vH, vWet;

  float hash(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
  float noise(vec2 q) {
    vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec2 g = a / uGrid;
    float h = hash(a + 7.);
    float h2 = hash(a.yx + 91.);
    vec2 pos = uPos + (a + .5) * uCell;

    /* the order cells let go in: one side first, in ragged clumps */
    float side = uDir > 0. ? 1. - g.x : g.x;
    float order = side * .58 + noise(a * uCell * .035) * .3 + h * .12;
    float t = clamp((uP * 1.5 - order) / .5, 0., 1.);

    /* the pointer knocks cells loose; they settle once it has gone */
    vec2 push = vec2(0.);
    for (int i = 0; i < 8; i++) {
      vec2 d = pos - uTrail[i].xy;
      if (uFlip > .5) d.y = (2. * uLine - pos.y) - uTrail[i].y;
      float k = uTrail[i].z * smoothstep(86., 0., length(d)) * (.25 + .75 * h);
      t = max(t, k * .62);
      push += normalize(d + .01) * k * 34.;
    }

    float depth = 0.;
    if (uFlip > .5) {
      /* a reflection breaks up the further it is from the shore */
      depth = clamp((uLine - pos.y) / uDepth, 0., 1.2);
      float drift = noise(vec2(a.x * uCell * .012 - uTime * .22, a.y * uCell * .06 + uTime * .1));
      t = max(t, clamp((depth * 1.15 + drift * .75 + h * .25 - .95) / .85, 0., 1.));
    }

    vec2 flow = vec2(noise(a * .045 + uTime * .12), noise(a * .045 + 40. - uTime * .1)) - .5;
    float far = pow(t, 1.6);
    pos += uWind * uDir * far * (.3 + h * .9) + flow * 190. * far + vec2(0., (h2 - .5) * 70. * far) + push;

    if (uFlip > .5) {
      float dy = max(uLine - pos.y, 0.);
      pos.y = uLine + dy * .82;
      pos.x += sin(dy * .16 - uTime * 1.3) * (1. + depth * 9.) + sin(dy * .05 + uTime * .7) * depth * 7.;
    }

    vCell = a; vT = t; vH = h;
    vA = (1. - smoothstep(.5, 1., t)) * uFade * (1. - smoothstep(.7, 1.05, depth));
    vWet = uFlip > .5 ? .28 + .72 * smoothstep(.35, 1.05, depth) : 0.;
    gl_PointSize = uCell * uDpr * (1. - .5 * t);
    vec2 c = pos / uRes * 2. - 1.;
    gl_Position = vec4(c.x, -c.y, 0., 1.);
  }`;

  const FRAG = `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uStep;
  uniform float uFlip;
  uniform vec3 uTintA, uTintB, uWater;
  varying vec2 vCell;
  varying float vA, vT, vH, vWet;
  void main() {
    vec2 q = gl_PointCoord;
    if (uFlip > .5) q.y = 1. - q.y;
    vec4 c = texture2D(uTex, (vCell + q) * uStep);
    vec3 tint = vH < .4 ? uTintA : uTintB;
    c.rgb = mix(c.rgb, tint * c.a, smoothstep(.05, .7, vT) * .85);
    /* the reflection takes the colour of the water; making it see-through
       instead draws a line wherever two rows of cells overlap */
    c.rgb = mix(c.rgb, uWater * c.a, vWet);
    gl_FragColor = c * vA;
  }`;

  function rgb(name) {
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  class Field {
    constructor(canvas) {
      const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) throw new Error("no webgl");
      this.canvas = canvas;
      this.gl = gl;
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, "precision highp float;" + VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(prog, s);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      this.u = {};
      ["uRes", "uPos", "uGrid", "uWind", "uCell", "uDpr", "uP", "uDir", "uTime", "uFlip", "uLine", "uDepth", "uFade", "uTrail", "uStep", "uTintA", "uTintB", "uWater"]
        .forEach((n) => (this.u[n] = gl.getUniformLocation(prog, n)));
      this.a = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(this.a);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.uniform3fv(this.u.uTintA, rgb("--color-accent"));
      gl.uniform3fv(this.u.uTintB, rgb("--color-lake"));
      gl.uniform3fv(this.u.uWater, rgb("--color-lake"));
      this.trail = new Float32Array(24);
      this.head = 0;
      this.size();
    }

    size() {
      const r = this.canvas.getBoundingClientRect();
      this.w = r.width;
      this.h = r.height;
      this.dpr = dpr();
      this.canvas.width = Math.round(r.width * this.dpr);
      this.canvas.height = Math.round(r.height * this.dpr);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    /* cut a canvas (drawn at this.dpr) into cells of `cell` css pixels */
    sprite(src, x, y, cell) {
      const gl = this.gl;
      const w = src.width / this.dpr, h = src.height / this.dpr;
      const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
      /* only keep cells with something in them */
      const probe = document.createElement("canvas");
      probe.width = cols;
      probe.height = rows;
      const pc = probe.getContext("2d", { willReadFrequently: true });
      pc.drawImage(src, 0, 0, w / cell, h / cell);
      const px = pc.getImageData(0, 0, cols, rows).data;
      const cells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) if (px[(r * cols + c) * 4 + 3] > 3) cells.push(c, r);
      }
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cells), gl.STATIC_DRAW);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
        .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      return { buf, tex, n: cells.length / 2, x, y, w, h, cell, cols, rows };
    }

    free(s) {
      if (!s) return;
      this.gl.deleteBuffer(s.buf);
      this.gl.deleteTexture(s.tex);
    }

    clear() {
      this.gl.clearColor(0, 0, 0, 0);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    }

    draw(s, o) {
      const gl = this.gl, u = this.u;
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
      gl.vertexAttribPointer(this.a, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.uniform2f(u.uRes, this.w, this.h);
      gl.uniform2f(u.uPos, s.x + (o.dx || 0), s.y + (o.dy || 0));
      gl.uniform2f(u.uGrid, s.cols, s.rows);
      gl.uniform2f(u.uStep, s.cell / s.w, s.cell / s.h);
      gl.uniform2f(u.uWind, o.wind ? o.wind[0] : 340, o.wind ? o.wind[1] : -40);
      gl.uniform1f(u.uCell, s.cell);
      gl.uniform1f(u.uDpr, this.dpr);
      gl.uniform1f(u.uP, o.p || 0);
      gl.uniform1f(u.uDir, o.dir || 1);
      gl.uniform1f(u.uTime, o.time || 0);
      gl.uniform1f(u.uFlip, o.flip ? 1 : 0);
      gl.uniform1f(u.uLine, o.line || 0);
      gl.uniform1f(u.uDepth, o.depth || 200);
      gl.uniform1f(u.uFade, o.fade === undefined ? 1 : o.fade);
      gl.uniform3fv(u.uTrail, this.trail);
      gl.drawArrays(gl.POINTS, 0, s.n);
    }

    /* the pointer's last few places, each fading out */
    touch(x, y) {
      const i = this.head * 3, prev = ((this.head + 7) % 8) * 3;
      if (this.trail[prev + 2] > 0.6 && Math.hypot(this.trail[prev] - x, this.trail[prev + 1] - y) < 14) {
        this.trail[prev + 2] = 1;
        return;
      }
      this.trail[i] = x;
      this.trail[i + 1] = y;
      this.trail[i + 2] = 1;
      this.head = (this.head + 1) % 8;
    }

    /* returns true while anything is still settling */
    cool(dt) {
      let hot = false;
      for (let i = 2; i < 24; i += 3) {
        this.trail[i] *= Math.exp(-dt * 1.9);
        if (this.trail[i] < 0.02) this.trail[i] = 0;
        else hot = true;
      }
      return hot;
    }
  }

  /* ---------- a picture of a piece of the page ---------- */

  function shown(el) {
    const cs = getComputedStyle(el);
    return cs.display !== "none" && !el.hidden;
  }

  function drawText(ctx, node, ox, oy, colour) {
    const el = node.parentElement;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = colour || cs.color;
    if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    ctx.textBaseline = "alphabetic";
    const ascent = ctx.measureText("x").fontBoundingBoxAscent;
    const range = document.createRange();
    const words = /\S+/g;
    let m;
    while ((m = words.exec(node.data))) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (r) ctx.fillText(m[0], r.left - ox, r.top - oy + ascent);
    }
  }

  function drawImage(ctx, img, ox, oy) {
    if (!img.complete || !img.naturalWidth) return;
    const r = img.getBoundingClientRect(), cs = getComputedStyle(img);
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const pos = cs.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.left - ox, r.top - oy, r.width, r.height);
    ctx.clip();
    if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") {
      ctx.fillStyle = cs.backgroundColor;
      ctx.fill();
    }
    let k = null;
    if (cs.objectFit === "cover") k = Math.max(r.width / nw, r.height / nh);
    if (cs.objectFit === "contain") k = Math.min(r.width / nw, r.height / nh);
    if (k) ctx.drawImage(img, r.left - ox + (r.width - nw * k) * pos[0], r.top - oy + (r.height - nh * k) * pos[1], nw * k, nh * k);
    else ctx.drawImage(img, r.left - ox, r.top - oy, r.width, r.height);
    ctx.restore();
  }

  function snapshot(el, opts = {}) {
    const box = el.getBoundingClientRect();
    const pad = opts.pad || 0, d = dpr();
    /* start on a whole pixel, so cells line up with the page */
    const x = Math.floor(box.left - pad), y = Math.floor(box.top - pad);
    const c = document.createElement("canvas");
    c.width = Math.ceil(box.right + pad - x) * d;
    c.height = Math.ceil(box.bottom + pad - y) * d;
    const ctx = c.getContext("2d");
    ctx.scale(d, d);
    (function walk(node) {
      if (node.nodeType === 3) return drawText(ctx, node, x, y, opts.colour);
      if (node.nodeType !== 1 || !shown(node) || node.tagName === "CANVAS") return;
      if (node.tagName === "IMG") return drawImage(ctx, node, x, y);
      const bg = getComputedStyle(node).backgroundColor;
      if (bg !== "rgba(0, 0, 0, 0)") {
        const r = node.getBoundingClientRect();
        ctx.fillStyle = bg;
        ctx.fillRect(r.left - x, r.top - y, r.width, r.height);
      }
      node.childNodes.forEach(walk);
    })(el);
    return { canvas: c, x, y };
  }

  /* ---------- one-off crumbles, over the whole page ---------- */

  let over = null;
  const falling = [];

  function overlay() {
    if (over) return over;
    const c = document.createElement("canvas");
    c.className = "dust-over";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    over = new Field(c);
    window.addEventListener("resize", () => over.size());
    return over;
  }

  function tick(now) {
    over.clear();
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i];
      const k = (now - f.t0) / f.ms;
      if (k >= 1) {
        over.free(f.s);
        falling.splice(i, 1);
        f.done();
        continue;
      }
      if (k >= 0) over.draw(f.s, { p: f.back ? 1 - k : k, dir: f.back ? -1 : 1, time: now / 1000, wind: f.wind, dy: f.sy - window.scrollY });
      else if (!f.back) over.draw(f.s, { p: 0, dy: f.sy - window.scrollY });
    }
    if (falling.length) requestAnimationFrame(tick);
  }

  /* blows a picture of el away; { back: true } puts it together instead */
  function crumble(el, o = {}) {
    if (!api.on) return Promise.resolve();
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return Promise.resolve();
    try {
      const f = overlay(), shot = snapshot(el, { pad: 2 });
      return new Promise((done) => {
        if (!falling.length) requestAnimationFrame(tick);
        falling.push({
          s: f.sprite(shot.canvas, shot.x, shot.y, o.cell || 3),
          t0: performance.now() + (o.delay || 0), ms: o.ms || 900, back: !!o.back,
          wind: o.wind || [260, -50], sy: window.scrollY, done,
        });
      });
    } catch (e) {
      api.on = false;
      return Promise.resolve();
    }
  }

  let gl = false;
  try { gl = !!document.createElement("canvas").getContext("webgl"); } catch (e) { /* stays off */ }

  const api = { Field, snapshot, crumble, on: gl && !reduce.matches };
  reduce.addEventListener("change", () => location.reload());
  window.Dust = api;
})();
