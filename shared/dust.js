/* Pictures here are made of dust. Words never are.
 *
 *   <div data-dust data-edge="l t r b">  a frame holding one or more <img>
 *
 * Each picture is cut into small cells and drawn on a canvas over its frame.
 * Cells near an edge have come loose: they drift off on the same wind, fade
 * and are replaced, so a photograph has no hard border. data-edge says how far
 * in from each side that reaches, as a fraction of the picture. A picture
 * leaves by coming apart from right to left, and arrives by the reverse.
 *
 * The <img> stays in the page for readers, search engines and printers. If
 * WebGL is missing or the visitor asks for less motion, the stylesheet fades
 * the same edges with a mask and the pictures simply swap.
 */
(function () {
  "use strict";

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const VERT = `
  attribute vec2 a;
  uniform vec2 uRes, uPos, uGrid, uWind;
  uniform vec4 uEdge;
  uniform float uCell, uDpr, uP, uTime, uErode, uSlant;
  varying vec2 vCell;
  varying float vA, vGrain;
  float hash(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
  float noise(vec2 q) {
    vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 g = (a + .5) / uGrid;
    vec2 q = a * uCell;
    float h = hash(a + 7.), h2 = hash(a.yx + 91.);
    float rough = noise(q * .012) * .55 + noise(q * .05) * .3 + h * .15;

    /* how far past the solid part of the picture this cell is: 0 in, 1 gone */
    vec4 w = uEdge;
    w.w += uSlant * (1. - g.x) + uErode;
    vec4 side = vec4(g.x, g.y, 1. - g.x, 1. - g.y);
    vec4 d4 = (1. - side / max(w, .0001)) * step(.0001, w);
    float d = clamp(max(max(d4.x, d4.y), max(d4.z, d4.w)), 0., 1.);
    float loose = d <= 0. ? 0. : smoothstep(.22, .98, d + (rough - .5) * .75 * smoothstep(0., .25, d));

    /* loose cells stream away and are replaced */
    float ph = fract(h + uTime * (.05 + .05 * h2));
    float out1 = loose * (.12 + ph * .9);
    float a1 = (1. - smoothstep(.5, .97, loose)) * mix(1., sin(3.14159 * ph), smoothstep(.02, .3, loose));

    /* the whole picture leaving: a ragged front from right to left */
    float order = (1. - g.x) * .62 + rough * .38;
    float t = clamp((uP * 1.55 - order) / .55, 0., 1.);
    float out2 = t * t * (3. - 2. * t);
    float a2 = 1. - smoothstep(.35, 1., t);

    vec2 swirl = vec2(noise(q * .008 + uTime * .11), noise(q * .008 + 40. - uTime * .09)) - .5;
    vec2 pos = uPos + (a + .5) * uCell;
    pos += (uWind * (.35 + h) + swirl * length(uWind) * 1.5) * (out1 * .55 + out2);

    vCell = a;
    vA = a1 * a2;
    vGrain = smoothstep(0., .08, max(loose, t));
    gl_PointSize = max(uCell * uDpr * (1. - .55 * max(loose, t)), 1.);
    vec2 c = pos / uRes * 2. - 1.;
    gl_Position = vA <= .004 ? vec4(2., 2., 0., 1.) : vec4(c.x, -c.y, 0., 1.);
  }`;
  const FRAG = `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uSpan;
  uniform vec4 uCrop;
  varying vec2 vCell;
  varying float vA, vGrain;
  void main() {
    vec2 q = (vCell + gl_PointCoord) / uSpan;
    vec2 uv = uCrop.xy + q * uCrop.zw;
    if (q.x > 1. || q.y > 1. || uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) discard;
    /* a cell in the picture is square, so they tile; a loose one is a round grain */
    float round_ = 1. - smoothstep(.3, .5, length(gl_PointCoord - .5));
    gl_FragColor = vec4(texture2D(uTex, uv).rgb, 1.) * vA * mix(1., round_, vGrain);
  }`;
  const NAMES = ["uRes", "uPos", "uGrid", "uWind", "uEdge", "uCell", "uDpr", "uP", "uTime", "uErode", "uSlant", "uCrop", "uSpan"];

  class Frame {
    constructor(host) {
      this.host = host;
      const canvas = (this.canvas = document.createElement("canvas"));
      canvas.className = "dust";
      canvas.setAttribute("aria-hidden", "true");
      const gl = (this.gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }));
      if (!gl) throw new Error("no webgl");
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(prog, s);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "no program");
      gl.useProgram(prog);
      this.u = {};
      NAMES.forEach((n) => (this.u[n] = gl.getUniformLocation(prog, n)));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      const a = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      this.edge = (host.dataset.edge || "0.04 0.05 0.12 0.06").split(" ").map(Number);
      this.slant = Number(host.dataset.slant || 0);
      this.textures = new Map();
      this.key = "";
      this.erode = 0;
      this.now = null;      /* the picture showing */
      this.gone = null;     /* the one leaving */
      this.clock = Math.random() * 20;
      this.seen = false;
      this.running = false;
      host.appendChild(canvas);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); });
      new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.wake(); }, { rootMargin: "80px" }).observe(host);
      new ResizeObserver(() => { this.measure(); this.paint(); }).observe(host);
    }

    stop() {
      this.dead = true;
      this.host.classList.remove("is-dust");
      this.canvas.remove();
    }

    texture(img) {
      const src = img.currentSrc || img.src;
      if (this.textures.has(src)) return this.textures.get(src);
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.textures.set(src, t);
      return t;
    }

    /* sizes are read here and nowhere in the drawing loop */
    measure() {
      const at = this.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.w = Math.round(at.width * dpr);
      this.h = Math.round(at.height * dpr);
      if (this.canvas.width !== this.w || this.canvas.height !== this.h) { this.canvas.width = this.w; this.canvas.height = this.h; }
      this.at = at;
      [this.now, this.gone].forEach((s) => s && this.place(s));
    }

    place(s) {
      const box = this.host.getBoundingClientRect(), img = s.img, css = getComputedStyle(img), dpr = this.dpr;
      const nw = img.naturalWidth, nh = img.naturalHeight;
      const pos = css.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      const contain = css.objectFit === "contain";
      const k = (contain ? Math.min : Math.max)(box.width / nw, box.height / nh);
      let x = box.left, y = box.top, w = box.width, h = box.height, crop;
      if (contain) {
        w = nw * k; h = nh * k; x += (box.width - w) * pos[0]; y += (box.height - h) * pos[1];
        crop = [0, 0, 1, 1];
      } else {
        const uw = w / (nw * k), vh = h / (nh * k);
        crop = [(1 - uw) * pos[0], (1 - vh) * pos[1], uw, vh];
      }
      /* cells are whole device pixels: anything else leaves hairlines */
      const most = window.innerWidth < 700 ? 42000 : 120000;
      const cell = Math.ceil(Math.max(2.5, Math.sqrt((w * h) / most)) * dpr) / dpr;
      const snap = (v) => Math.round(v * dpr) / dpr;
      Object.assign(s, { cell, cols: Math.ceil(w / cell), rows: Math.ceil(h / cell), x: snap(x - this.at.left), y: snap(y - this.at.top), pw: w, ph: h, crop });
    }

    draw(s, p) {
      const { gl, u } = this;
      const key = s.cols + "x" + s.rows;
      if (this.key !== key) {
        this.key = key;
        const pts = new Float32Array(s.cols * s.rows * 2);
        for (let y = 0, i = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) { pts[i++] = x; pts[i++] = y; }
        gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
      }
      gl.bindTexture(gl.TEXTURE_2D, this.texture(s.img));
      const wind = Math.min(Math.max(s.pw * 0.16, 70), 260);
      gl.uniform2f(u.uRes, this.w / this.dpr, this.h / this.dpr);
      gl.uniform2f(u.uPos, s.x, s.y);
      gl.uniform2f(u.uGrid, s.cols, s.rows);
      gl.uniform2f(u.uWind, wind, -wind * 0.22);
      gl.uniform4fv(u.uEdge, this.edge);
      gl.uniform1f(u.uCell, s.cell);
      gl.uniform1f(u.uDpr, this.dpr);
      gl.uniform1f(u.uP, p);
      gl.uniform1f(u.uTime, this.clock);
      gl.uniform1f(u.uErode, this.erode);
      gl.uniform1f(u.uSlant, this.slant);
      gl.uniform4fv(u.uCrop, s.crop);
      gl.uniform2f(u.uSpan, s.pw / s.cell, s.ph / s.cell);
      gl.drawArrays(gl.POINTS, 0, s.cols * s.rows);
    }

    paint() {
      if (this.dead || !this.now) return;
      const { gl } = this;
      gl.viewport(0, 0, this.w, this.h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.draw(this.now, this.now.p);
      if (this.gone) this.draw(this.gone, this.gone.p);
    }

    wake() {
      if (this.running || !this.seen || !this.now || this.dead) return;
      this.running = true;
      let last = performance.now();
      const step = (t) => {
        if (!this.seen || this.dead) { this.running = false; return; }
        const dt = Math.min((t - last) / 1000, 0.05);
        last = t;
        this.clock += dt;
        [this.now, this.gone].forEach((s) => {
          if (!s || s.to === s.p) return;
          s.p = s.to > s.p ? Math.min(s.p + dt / s.secs, s.to) : Math.max(s.p - dt / s.secs, s.to);
        });
        /* the idle drift is slow: half the frames will do, and it spares batteries */
        const busy = this.gone || this.now.to !== this.now.p || this.worn !== this.erode;
        if (this.gone && this.gone.p >= 1) this.gone = null;
        this.worn = this.erode;
        this.odd = !this.odd;
        if (busy || this.odd) this.paint();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    /* put img in the frame; whatever was there blows away */
    show(img, { secs = 2, gather = false } = {}) {
      if (this.now && this.now.img === img) return;
      if (this.now) this.gone = Object.assign(this.now, { to: 1, secs });
      this.now = { img, p: gather ? 1 : 0, to: 0, secs };
      this.measure();
      this.paint();
      this.host.classList.add("is-dust");
      this.wake();
    }
  }

  const frames = new WeakMap();
  window.Dust = {
    /* the frame for a host element, or null where there is to be no dust */
    frame(host) {
      if (still.matches) return null;
      if (!frames.has(host)) {
        let f = null;
        try { f = new Frame(host); } catch (e) { /* the stylesheet's mask stands in */ }
        frames.set(host, f);
      }
      const f = frames.get(host);
      return f && !f.dead ? f : null;
    },
    /* resolves to false if the picture never arrived */
    async load(img) {
      if (img.dataset.src) {
        const pic = img.closest("picture");
        if (pic) pic.querySelectorAll("source[data-srcset]").forEach((s) => { s.srcset = s.dataset.srcset; delete s.dataset.srcset; });
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
      img.loading = "eager";
      try { await img.decode(); return true; } catch (e) { return false; }
    },
  };

  /* every frame on the page that nothing else drives: solid if it is there
     when the page opens, gathered out of dust if you scroll to it */
  document.querySelectorAll("[data-dust]:not([data-driven])").forEach((host) => {
    const img = host.querySelector("img");
    const first = host.getBoundingClientRect().top < window.innerHeight;
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const f = Dust.frame(host);
      if (f && (await Dust.load(img))) f.show(img, { gather: !first, secs: 1.8 });
    }, { threshold: first ? 0 : 0.15 });
    near.observe(host);
  });

  /* scrolling a page's opening photograph away wears it down */
  const opening = document.querySelector("[data-erode]");
  if (opening) {
    const wear = () => {
      const f = Dust.frame(opening);
      if (f) f.erode = Math.min(Math.max(window.scrollY / opening.offsetHeight, 0), 1) * 0.75;
    };
    window.addEventListener("scroll", wear, { passive: true });
    wear();
  }
})();
