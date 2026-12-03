/* ============================================================================
   zai-liquid-glass / liquid-glass-engine.js
   App-agnostic WebGL2 "Vivid Rich Color" liquid-glass refraction engine.
   DPI-locked build for Zai Liquid Glass.

   What it does
     - Draws ONE fixed full-viewport canvas at z-index 0 behind a transparent
       app shell: a smooth vivid silk-mesh backdrop (royal indigo, electric
       violet, emerald-teal, sapphire, warm gold over midnight obsidian).
     - Samples a strict, small allowlist of stationary chrome elements and
       re-draws them as real optical glass: rounded-rect SDF lens bend, edge
       bevel, 3-channel RGB chromatic fringe, zoom magnification, dual-edge
       Fresnel rim and pointer-following specular shine.
     - Does NOT put glass on floating drawers/modals above HTML. Those use the
       CSS backdrop-filter recipe in tokens.css.

   Usage (plain HTML)
     <script src="liquid-glass-engine.js"></script>
     <script>
       ZaiLiquidGlass.init({
         selector: '#zaiSideRail, #zaiSearchForm, .zai-detail-glass-pane',
         maxRects: 6,
         maxDpr: 1.25
       });
     </script>

   Usage (React / Next.js / Vite / Electron)
     import './liquid-glass-engine.js';
     useEffect(() => { ZaiLiquidGlass.init({ maxRects: 5 }); return () => ZaiLiquidGlass.destroy(); }, []);

   HARD RULES (do not "optimise" these away)
     1. Fragment coords come from uCanvasSize, never from uDpr.
     2. Never nest data-glass inside data-glass.
     3. Never cache bounding rects across scroll / tab switch / layout change.
     4. Zero out unused uRects / uRadii / uTints slots every frame.
     5. Pause the loop when document.hidden, window blurred, or media player
        overlay is open.
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'zai.liquidGlass.v2';
  var DEFAULTS = {
    bend: 1.4,
    rim: 38,
    rainbow: 0.22,
    zoom: 1.06,
    shine: 0.9,
    maxDpr: 1.25,
    maxRects: 8,
    animSpeed: 1.0,
    background: 'vivid',
    // Stationary top-level chrome only: left rail, top search pill, detail pane.
    selector: '#zaiSideRail, #zaiSearchForm, .zai-detail-glass-pane',
    // Element that, when visible, means "video is playing" -> pause shader.
    playerSelector: '#zaiPlayerView, #zaiPlayerOverlay, video[data-fullscreen-player]',
    reducedMotion: false
  };

  var state = {
    inited: false,
    destroyed: false,
    canvas: null,
    gl: null,
    prog: null,
    vao: null,
    uniforms: {},
    cfg: {},
    maxRects: DEFAULTS.maxRects,
    rects: null,
    radii: null,
    tints: null,
    activeRects: [],
    count: 0,
    nodes: [],
    nodeDirty: true,
    mouse: { x: 0.5, y: 0.35 },
    res: { w: 1280, h: 720, dpr: 1, rawDpr: 1 },
    startTs: 0,
    dprMql: null,
    dprHandler: null,
    rafId: 0,
    paused: false,
    winFocused: true,
    playerOpen: false,
    imgTex: null,
    imgSize: { w: 1, h: 1 },
    imgReady: false,
    pendingImgUrl: '',
    needsFrame: true,
    mo: null,
    ro: null,
    scrollHosts: [],
    resizeTimer: 0
  };

  function clamp(v, a, b) {
    v = Number(v);
    if (!Number.isFinite(v)) return a;
    return v < a ? a : (v > b ? b : v);
  }

  /* ------------------------------------------------------------ persistence */
  function readPersisted() {
    var out = {};
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') out = p;
      }
    } catch (e) {}
    return out;
  }

  function writePersisted() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        bend: state.cfg.bend,
        rim: state.cfg.rim,
        rainbow: state.cfg.rainbow,
        zoom: state.cfg.zoom,
        shine: state.cfg.shine
      }));
    } catch (e) {}
  }

  /* ----------------------------------------------------------------- shader */
  var VERT_SRC = [
    '#version 300 es',
    'precision highp float;',
    'const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));',
    'void main() {',
    '  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);',
    '}'
  ].join('\n');

  function buildFragSrc(maxRects) {
    return [
      '#version 300 es',
      'precision highp float;',
      'out vec4 fragColor;',
      'uniform vec2 uRes;',
      'uniform vec2 uCanvasSize;',
      'uniform float uTime;',
      'uniform vec2 uMouse;',
      'uniform int uMode;',
      'uniform int uCount;',
      'uniform vec4 uRects[' + maxRects + '];',
      'uniform vec4 uRadii[' + maxRects + '];',
      'uniform vec4 uTints[' + maxRects + '];',
      'uniform sampler2D uImage;',
      'uniform vec2 uImageSize;',
      'uniform float uBend;',
      'uniform float uRim;',
      'uniform float uRainbow;',
      'uniform float uZoom;',
      'uniform float uShine;',
      '',
      'float sdRoundRect4(vec2 p, vec2 b, vec4 r) {',
      '  r.xy = (p.x > 0.0) ? r.yw : r.xz;',
      '  r.x  = (p.y > 0.0) ? r.y  : r.x;',
      '  vec2 q = abs(p) - b + r.x;',
      '  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;',
      '}',
      '',
      'vec2 boxNormal(vec2 p, vec2 b, vec4 r) {',
      '  float eps = 1.5;',
      '  float dx = sdRoundRect4(p + vec2(eps, 0.0), b, r) - sdRoundRect4(p - vec2(eps, 0.0), b, r);',
      '  float dy = sdRoundRect4(p + vec2(0.0, eps), b, r) - sdRoundRect4(p - vec2(0.0, eps), b, r);',
      '  vec2 n = vec2(dx, dy);',
      '  float len = length(n);',
      '  return len > 1e-4 ? (n / len) : vec2(0.0);',
      '}',
      '',
      'float waveField(vec2 uv, float t) {',
      '  vec2 q = vec2(',
      '    sin(uv.x * 2.1 + uv.y * 1.4 + t * 0.42),',
      '    cos(uv.y * 2.3 - uv.x * 1.2 + t * 0.36)',
      '  );',
      '  vec2 r = vec2(',
      '    sin(uv.x * 3.4 - uv.y * 2.0 + q.y * 1.35 + t * 0.28),',
      '    cos(uv.y * 3.1 + uv.x * 2.2 - q.x * 1.25 - t * 0.31)',
      '  );',
      '  return 0.5 + 0.28 * sin(uv.x * 2.4 + r.x * 1.8 + t * 0.22) + 0.22 * cos(uv.y * 2.6 + r.y * 1.7 - t * 0.19);',
      '}',
      '',
      'vec3 silkMeshScene(vec2 px) {',
      '  vec2 uv = (px - 0.5 * uRes) / max(uRes.y, 1.0);',
      '  float t = uTime * 0.55;',
      '  vec2 mp = (uMouse - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);',
      '  float mDist = length(uv - mp * 0.45);',
      '  vec2 warp = vec2(',
      '    sin(uv.y * 1.85 + t * 0.35 + uv.x * 0.9),',
      '    cos(uv.x * 1.75 - t * 0.31 - uv.y * 0.85)',
      '  ) * 0.34;',
      '  float f1 = waveField(uv + warp, t);',
      '  float f2 = waveField(uv * 1.28 - warp * 0.85 + vec2(1.7, -0.9), t * 0.85 + 2.1);',
      '  float f3 = waveField(uv * 0.88 + warp * 1.15 - vec2(0.8, 1.4), t * 0.72 + 4.4);',
      '',
      '  vec3 baseObsidian = vec3(0.024, 0.030, 0.068);',
      '  vec3 royalIndigo  = vec3(0.18, 0.23, 0.72);',
      '  vec3 elecViolet   = vec3(0.54, 0.18, 0.86);',
      '  vec3 emeraldTeal  = vec3(0.05, 0.62, 0.54);',
      '  vec3 sapphire     = vec3(0.09, 0.42, 0.90);',
      '  vec3 warmGold     = vec3(0.92, 0.66, 0.14);',
      '',
      '  float rIndigo  = smoothstep(0.24, 0.86, f1);',
      '  float rViolet  = smoothstep(0.32, 0.92, f2) * smoothstep(-0.7, 0.8, uv.x + 0.25 * warp.x);',
      '  float rTeal    = smoothstep(0.34, 0.90, f3) * smoothstep(-0.75, 0.75, -uv.x + 0.35 * warp.y);',
      '  float rSapph   = pow(clamp(sin((uv.x * 1.4 + uv.y * 1.7 + warp.x) * 2.2 + t * 0.35) * 0.5 + 0.5, 0.0, 1.0), 2.2);',
      '  float goldGlow = exp(-2.8 * length(uv - vec2(0.42 * sin(t * 0.23), 0.26 * cos(t * 0.19)))) * (0.45 + 0.55 * f1);',
      '  float curGlow  = exp(-3.4 * mDist) * 0.24;',
      '',
      '  vec3 col = baseObsidian;',
      '  col += royalIndigo * rIndigo * 0.54;',
      '  col += elecViolet  * rViolet * 0.48;',
      '  col += emeraldTeal * rTeal   * 0.46;',
      '  col += sapphire    * rSapph  * 0.36;',
      '  col += warmGold    * (goldGlow * 0.32 + curGlow * 0.28);',
      '  col += mix(emeraldTeal, sapphire, f2) * curGlow * 0.35;',
      '',
      '  // Soft edge vignette + tonal ceiling for WCAG >=4.5:1 foreground legibility',
      '  float vig = 1.0 - smoothstep(0.38, 1.38, length(uv * vec2(0.74, 1.0)));',
      '  col *= mix(0.68, 1.0, vig);',
      '  col = col / (1.0 + col * 0.36);',
      '  return clamp(col, vec3(0.015), vec3(0.62));',
      '}',
      '',
      'vec3 imageScene(vec2 px) {',
      '  vec2 uv = px / max(uRes, vec2(1.0));',
      '  uv.y = 1.0 - uv.y;',
      '  float canvasAsp = uRes.x / max(uRes.y, 1.0);',
      '  float imgAsp = uImageSize.x / max(uImageSize.y, 1.0);',
      '  vec2 scale = vec2(1.0);',
      '  if (canvasAsp > imgAsp) scale.y = imgAsp / canvasAsp;',
      '  else scale.x = canvasAsp / imgAsp;',
      '  vec2 cuv = (uv - 0.5) * scale + 0.5;',
      '  vec3 tex = texture(uImage, clamp(cuv, 0.002, 0.998)).rgb;',
      '  return mix(tex, vec3(0.03, 0.04, 0.07), 0.24);',
      '}',
      '',
      'vec3 sampleScene(vec2 px) {',
      '  if (uMode == 1) return imageScene(px);',
      '  return silkMeshScene(px);',
      '}',
      '',
      'void main() {',
      '  // DPI/ZOOM LOCK: map through the real drawing-buffer size, not uDpr.',
      '  vec2 fragUv = gl_FragCoord.xy / max(uCanvasSize, vec2(1.0));',
      '  vec2 px = vec2(fragUv.x * uRes.x, (1.0 - fragUv.y) * uRes.y);',
      '  vec3 base = sampleScene(px);',
      '  vec3 outCol = base;',
      '  vec2 mousePx = uMouse * uRes;',
      '',
      '  for (int i = 0; i < ' + maxRects + '; i++) {',
      '    if (i >= uCount) break;',
      '    vec4 rc = uRects[i];',
      '    vec2 halfSize = rc.zw * 0.5;',
      '    if (halfSize.x < 1.0 || halfSize.y < 1.0) continue;',
      '    vec2 center = rc.xy + halfSize;',
      '    vec2 local = px - center;',
      '    vec4 rad = uRadii[i];',
      '    float d = sdRoundRect4(local, halfSize, rad);',
      '    if (d > 2.0) continue;',
      '',
      '    float mask = 1.0 - smoothstep(-1.5, 1.2, d);',
      '    float rimPx = max(uRim, 4.0);',
      '    float edge = clamp((-d) / rimPx, 0.0, 1.0);',
      '    float bevel = pow(1.0 - edge, 1.85);',
      '    vec2 n = boxNormal(local, halfSize, rad);',
      '',
      '    // Zoom + edge refraction displacement',
      '    vec2 zoomOff = local * (1.0 / max(uZoom, 1.0) - 1.0);',
      '    vec2 refractOff = n * (bevel * uBend * 22.0);',
      '    vec2 samplePx = px + zoomOff - refractOff;',
      '',
      '    // Chromatic RGB split along glass bevel',
      '    float split = bevel * uRainbow * 18.0;',
      '    vec2 disp = n * split;',
      '    float r = sampleScene(samplePx + disp).r;',
      '    float g = sampleScene(samplePx).g;',
      '    float b = sampleScene(samplePx - disp).b;',
      '    vec3 refracted = vec3(r, g, b);',
      '',
      '    // Soft frosted interior scatter',
      '    vec3 blurSum = refracted;',
      '    float blurRad = mix(5.5, 2.2, bevel);',
      '    blurSum += sampleScene(samplePx + vec2(blurRad, 0.0));',
      '    blurSum += sampleScene(samplePx - vec2(blurRad, 0.0));',
      '    blurSum += sampleScene(samplePx + vec2(0.0, blurRad));',
      '    blurSum += sampleScene(samplePx - vec2(0.0, blurRad));',
      '    vec3 glassBg = blurSum * 0.2;',
      '',
      '    vec4 tint = uTints[i];',
      '    vec3 tinted = mix(glassBg, tint.rgb, tint.a);',
      '',
      '    // Top-left Fresnel highlight + pointer shine + prismatic specular rim',
      '    float fresnel = pow(1.0 - edge, 3.2);',
      '    float directional = clamp(0.55 - 0.45 * (n.x + n.y), 0.15, 1.0);',
      '    float ptr = exp(-length(px - mousePx) / 260.0) * (0.28 + 0.72 * fresnel);',
      '    float crispBorder = smoothstep(2.2, 0.0, abs(d + 0.7));',
      '    vec3 rimCol = mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.93, 0.76), clamp(n.x * 0.5 + 0.5, 0.0, 1.0));',
      '',
      '    tinted += rimCol * (fresnel * directional * 0.26 * uShine + ptr * 0.18 * uShine);',
      '    tinted += vec3(0.95, 0.97, 1.0) * (crispBorder * 0.22 * max(uShine, 0.4));',
      '    outCol = mix(outCol, tinted, mask);',
      '  }',
      '',
      '  fragColor = vec4(outCol, 1.0);',
      '}'
    ].join('\n');
  }

  /* --------------------------------------------------------------- GL setup */
  function compileShader(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var err = gl.getShaderInfoLog(s) || 'shader compile failed';
      gl.deleteShader(s);
      throw new Error(err);
    }
    return s;
  }

  function createProgram(gl, maxRects) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, buildFragSrc(maxRects));
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      var err = gl.getProgramInfoLog(p) || 'program link failed';
      gl.deleteProgram(p);
      throw new Error(err);
    }
    return p;
  }

  function setupWebGL(canvas, maxRects) {
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });
    } catch (e) { gl = null; }
    if (!gl) return false;

    try {
      var prog = createProgram(gl, maxRects);
      var vao = gl.createVertexArray();
      gl.useProgram(prog);
      state.gl = gl;
      state.prog = prog;
      state.vao = vao;
      state.uniforms = {
        uRes: gl.getUniformLocation(prog, 'uRes'),
        uCanvasSize: gl.getUniformLocation(prog, 'uCanvasSize'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uMouse: gl.getUniformLocation(prog, 'uMouse'),
        uMode: gl.getUniformLocation(prog, 'uMode'),
        uCount: gl.getUniformLocation(prog, 'uCount'),
        uRects: gl.getUniformLocation(prog, 'uRects[0]'),
        uRadii: gl.getUniformLocation(prog, 'uRadii[0]'),
        uTints: gl.getUniformLocation(prog, 'uTints[0]'),
        uImage: gl.getUniformLocation(prog, 'uImage'),
        uImageSize: gl.getUniformLocation(prog, 'uImageSize'),
        uBend: gl.getUniformLocation(prog, 'uBend'),
        uRim: gl.getUniformLocation(prog, 'uRim'),
        uRainbow: gl.getUniformLocation(prog, 'uRainbow'),
        uZoom: gl.getUniformLocation(prog, 'uZoom'),
        uShine: gl.getUniformLocation(prog, 'uShine')
      };
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ----------------------------------------------------------- node measuring */
  function readTintForNode(el) {
    if (el.classList.contains('zai-detail-glass-pane') || el.classList.contains('zai-detail-stage')) {
      return [0.045, 0.058, 0.112, 0.36];
    }
    if (el.classList.contains('zai-glass-lab-card')) {
      return [0.06, 0.08, 0.15, 0.24];
    }
    return [0.055, 0.070, 0.125, 0.44];
  }

  function hasGlassAncestor(el, sel) {
    var p = el.parentElement;
    while (p) {
      if (p.matches && p.matches(sel)) return true;
      p = p.parentElement;
    }
    return false;
  }

  function resolveRadius(desc, w, h) {
    var maxR = Math.max(0, Math.min(w, h) * 0.5);
    return [
      clamp(desc[0], 0, maxR),
      clamp(desc[1], 0, maxR),
      clamp(desc[2], 0, maxR),
      clamp(desc[3], 0, maxR)
    ];
  }

  function ensureResizeObserver() {
    if (state.ro || typeof ResizeObserver === 'undefined') return state.ro;
    try {
      state.ro = new ResizeObserver(function () {
        state.needsFrame = true;
        state.nodeDirty = true;
        requestImmediateDraw();
      });
    } catch (e) { state.ro = null; }
    return state.ro;
  }

  function rebuildNodeCache() {
    if (!state.cfg.selector) return;
    var rawList = Array.from(document.querySelectorAll('[data-glass]'));
    var allow = document.querySelectorAll(state.cfg.selector);
    var next = [];
    var ro = ensureResizeObserver();
    if (ro) { try { ro.disconnect(); } catch (e) {} }

    for (var i = 0; i < rawList.length; i++) {
      var el = rawList[i];
      if (!el || !el.isConnected) continue;

      // Enforce the allowlist: anything outside it loses data-glass entirely.
      var matched = false;
      for (var a = 0; a < allow.length; a++) { if (allow[a] === el) { matched = true; break; } }
      if (!matched) {
        try {
          el.removeAttribute('data-glass');
          if (el.style && el.style.background === 'transparent') el.style.background = '';
        } catch (e) {}
        continue;
      }
      // Never nest glass inside glass.
      if (hasGlassAncestor(el, state.cfg.selector)) continue;

      if (el.style.background !== 'transparent') el.style.background = 'transparent';

      var cs = getComputedStyle(el);
      next.push({
        el: el,
        radii: [
          parseFloat(cs.borderTopLeftRadius) || 16,
          parseFloat(cs.borderTopRightRadius) || 16,
          parseFloat(cs.borderBottomLeftRadius) || 16,
          parseFloat(cs.borderBottomRightRadius) || 16
        ],
        tint: readTintForNode(el),
        pos: cs.position || '',
        display: cs.display || '',
        visibility: cs.visibility || ''
      });
      if (ro) { try { ro.observe(el); } catch (e) {} }
    }
    state.nodes = next;
    state.nodeDirty = false;
  }

  function measureRects() {
    if (state.nodeDirty) rebuildNodeCache();
    var vw = state.res.w || global.innerWidth || 1280;
    var vh = state.res.h || global.innerHeight || 720;
    var cnt = 0;
    var active = [];

    for (var i = 0; i < state.nodes.length && cnt < state.maxRects; i++) {
      var entry = state.nodes[i];
      var el = entry.el;
      if (!el || el.isConnected !== true) continue;
      if (el.closest && el.closest('.zai-hidden, .hidden, [hidden], [aria-hidden="true"]')) continue;
      if (el.offsetParent === null && entry.pos !== 'fixed') continue;
      if (entry.display === 'none' || entry.visibility === 'hidden') continue;
      if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) continue;
      if (el.getClientRects().length === 0) continue;

      // Fresh rect every frame. Never cache across scroll or tab switch.
      var r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) continue;
      if (r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) continue;

      var rad = resolveRadius(entry.radii, r.width, r.height);
      var off = cnt * 4;
      state.rects[off] = r.left;
      state.rects[off + 1] = r.top;
      state.rects[off + 2] = r.width;
      state.rects[off + 3] = r.height;
      state.radii[off] = rad[0];
      state.radii[off + 1] = rad[1];
      state.radii[off + 2] = rad[2];
      state.radii[off + 3] = rad[3];
      state.tints[off] = entry.tint[0];
      state.tints[off + 1] = entry.tint[1];
      state.tints[off + 2] = entry.tint[2];
      state.tints[off + 3] = entry.tint[3];

      active.push({
        index: cnt,
        id: el.id || '',
        className: typeof el.className === 'string' ? el.className : '',
        left: r.left, top: r.top,
        width: r.width, height: r.height,
        right: r.right, bottom: r.bottom,
        radii: rad.slice()
      });
      cnt++;
    }

    // Zero out every unused slot so stale boxes can never ghost on screen.
    for (var j = cnt; j < state.maxRects; j++) {
      var z = j * 4;
      state.rects[z] = 0; state.rects[z + 1] = 0; state.rects[z + 2] = 0; state.rects[z + 3] = 0;
      state.radii[z] = 0; state.radii[z + 1] = 0; state.radii[z + 2] = 0; state.radii[z + 3] = 0;
      state.tints[z] = 0; state.tints[z + 1] = 0; state.tints[z + 2] = 0; state.tints[z + 3] = 0;
    }
    state.count = cnt;
    state.activeRects = active;
  }

  /* ------------------------------------------------------------- image scene */
  function loadImageTexture(url) {
    if (!url || !state.gl) return;
    if (state.pendingImgUrl === url && state.imgReady) return;
    state.pendingImgUrl = url;
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      if (state.destroyed || !state.gl || state.pendingImgUrl !== url) return;
      var gl = state.gl;
      if (!state.imgTex) state.imgTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, state.imgTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        state.imgSize.w = img.naturalWidth || img.width || 1280;
        state.imgSize.h = img.naturalHeight || img.height || 720;
        state.imgReady = true;
        state.needsFrame = true;
        requestImmediateDraw();
      } catch (e) {
        state.imgReady = false;
      }
    };
    img.onerror = function () {
      if (state.pendingImgUrl === url) state.imgReady = false;
    };
    img.src = url;
  }

  /* --------------------------------------------------------------- lifecycle */
  function isPlayerOpen() {
    if (!state.cfg.playerSelector) return false;
    var nodes = document.querySelectorAll(state.cfg.playerSelector);
    for (var i = 0; i < nodes.length; i++) {
      var pv = nodes[i];
      if (pv.tagName === 'VIDEO') {
        if (!pv.paused && !pv.ended && pv.readyState > 2 && pv.getClientRects().length) return true;
        continue;
      }
      if (!pv.classList.contains('zai-hidden') && !pv.classList.contains('hidden') && getComputedStyle(pv).display !== 'none') return true;
    }
    return false;
  }

  function isAnimationSuspended() {
    return state.destroyed || state.paused || !state.gl ||
      document.hidden || !state.winFocused || state.playerOpen;
  }

  function resizeCanvas() {
    if (!state.canvas) return;
    var w = Math.max(1, Math.round(global.innerWidth || 1280));
    var h = Math.max(1, Math.round(global.innerHeight || 720));
    var rawDpr = global.devicePixelRatio || 1;
    var dpr = clamp(rawDpr, 1, state.cfg.maxDpr || 1.25);
    var pw = Math.max(1, Math.round(w * dpr));
    var ph = Math.max(1, Math.round(h * dpr));
    if (state.canvas.width !== pw || state.canvas.height !== ph ||
        state.res.w !== w || state.res.h !== h || state.res.rawDpr !== rawDpr) {
      state.canvas.width = pw;
      state.canvas.height = ph;
      state.res.w = w;
      state.res.h = h;
      state.res.dpr = dpr;
      state.res.rawDpr = rawDpr;
      if (state.gl) state.gl.viewport(0, 0, pw, ph);
      state.nodeDirty = true;
      state.needsFrame = true;
    }
  }

  function watchDprChanges() {
    if (state.dprMql && state.dprHandler) {
      try { state.dprMql.removeEventListener('change', state.dprHandler); } catch (e) {}
    }
    state.dprMql = null;
    state.dprHandler = null;
    if (typeof global.matchMedia !== 'function') return;
    try {
      var mql = global.matchMedia('(resolution: ' + (global.devicePixelRatio || 1) + 'dppx)');
      var onChange = function () {
        resizeCanvas();
        watchDprChanges();
        requestImmediateDraw();
      };
      state.dprMql = mql;
      state.dprHandler = onChange;
      mql.addEventListener('change', onChange);
    } catch (e) {}
  }

  function drawFrame(now) {
    if (state.destroyed || !state.gl || !state.prog) return;
    var liveW = Math.max(1, Math.round(global.innerWidth || 1280));
    var liveH = Math.max(1, Math.round(global.innerHeight || 720));
    var liveDpr = global.devicePixelRatio || 1;
    if (state.res.w !== liveW || state.res.h !== liveH || state.res.rawDpr !== liveDpr) {
      resizeCanvas();
    }
    measureRects();

    var gl = state.gl;
    var u = state.uniforms;
    gl.viewport(0, 0, state.canvas.width, state.canvas.height);
    gl.useProgram(state.prog);
    gl.bindVertexArray(state.vao);

    var useImg = (state.cfg.background && state.cfg.background !== 'vivid' && state.imgReady) ? 1 : 0;
    var tSec = ((now - state.startTs) * 0.001) * (state.cfg.reducedMotion ? 0.25 : state.cfg.animSpeed);

    gl.uniform2f(u.uRes, state.res.w, state.res.h);
    // CRITICAL: canvas drawing-buffer size, NOT dpr.
    gl.uniform2f(u.uCanvasSize, state.canvas.width, state.canvas.height);
    gl.uniform1f(u.uTime, tSec);
    gl.uniform2f(u.uMouse, state.mouse.x, state.mouse.y);
    gl.uniform1i(u.uMode, useImg);
    gl.uniform1i(u.uCount, state.count);
    gl.uniform4fv(u.uRects, state.rects);
    gl.uniform4fv(u.uRadii, state.radii);
    gl.uniform4fv(u.uTints, state.tints);

    if (useImg && state.imgTex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, state.imgTex);
      gl.uniform1i(u.uImage, 0);
      gl.uniform2f(u.uImageSize, state.imgSize.w, state.imgSize.h);
    } else {
      gl.uniform2f(u.uImageSize, 1.0, 1.0);
    }

    gl.uniform1f(u.uBend, state.cfg.bend);
    gl.uniform1f(u.uRim, state.cfg.rim);
    gl.uniform1f(u.uRainbow, state.cfg.rainbow);
    gl.uniform1f(u.uZoom, state.cfg.zoom);
    gl.uniform1f(u.uShine, state.cfg.shine);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    state.needsFrame = false;
  }

  function tick(now) {
    state.rafId = 0;
    if (state.destroyed || !state.gl) return;
    drawFrame(now);
    if (!isAnimationSuspended()) {
      state.rafId = global.requestAnimationFrame(tick);
    }
  }

  function scheduleRender() {
    if (state.destroyed || !state.gl) return;
    if (!state.rafId) state.rafId = global.requestAnimationFrame(tick);
  }

  function requestImmediateDraw() {
    state.needsFrame = true;
    if (!state.rafId && !state.destroyed && state.gl) {
      state.rafId = global.requestAnimationFrame(tick);
    }
  }

  function pauseLoop() {
    if (state.rafId) {
      global.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function onPointerMove(e) {
    var w = state.res.w || 1280;
    var h = state.res.h || 720;
    state.mouse.x = clamp(e.clientX / w, 0, 1);
    state.mouse.y = clamp(e.clientY / h, 0, 1);
  }

  function onScrollOrLayout() { drawFrame(performance.now()); }

  function onTransitionEnd() {
    state.nodeDirty = true;
    requestImmediateDraw();
  }

  function onResize() {
    clearTimeout(state.resizeTimer);
    state.resizeTimer = setTimeout(function () {
      resizeCanvas();
      state.nodeDirty = true;
      requestImmediateDraw();
    }, 30);
  }

  function onVisibilityChange() {
    if (document.hidden) pauseLoop();
    else scheduleRender();
  }

  function onWindowBlur() { state.winFocused = false; pauseLoop(); }
  function onWindowFocus() { state.winFocused = true; scheduleRender(); }

  function bindScrollHosts() {
    var ids = ['zaiMain', 'zaiContent', 'main', 'content', 'root', 'app'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && state.scrollHosts.indexOf(el) < 0) {
        el.addEventListener('scroll', onScrollOrLayout, { passive: true });
        state.scrollHosts.push(el);
      }
    }
  }

  function wireObservers() {
    global.addEventListener('pointermove', onPointerMove, { passive: true });
    global.addEventListener('scroll', onScrollOrLayout, { passive: true, capture: true });
    global.addEventListener('transitionend', onTransitionEnd, { passive: true, capture: true });
    global.addEventListener('resize', onResize, { passive: true });
    watchDprChanges();
    global.addEventListener('load', refresh, { once: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    global.addEventListener('blur', onWindowBlur);
    global.addEventListener('focus', onWindowFocus);
    bindScrollHosts();

    try {
      state.mo = new MutationObserver(function (muts) {
        var playerChanged = false;
        var treeChanged = false;
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.target === state.canvas) continue;
          if (state.cfg.playerSelector && m.target && m.target.nodeType === 1 &&
              m.target.matches && m.target.matches(state.cfg.playerSelector)) {
            playerChanged = true;
          }
          if (m.type === 'childList') treeChanged = true;
          else if (m.type === 'attributes' &&
                   ['data-glass', 'class', 'hidden', 'aria-hidden', 'style'].indexOf(m.attributeName) >= 0) {
            treeChanged = true;
          }
        }
        if (playerChanged) {
          state.playerOpen = isPlayerOpen();
          if (state.playerOpen) pauseLoop(); else scheduleRender();
        }
        if (treeChanged) {
          state.nodeDirty = true;
          requestImmediateDraw();
        }
      });
      state.mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-glass', 'class', 'hidden', 'aria-hidden', 'style']
      });
    } catch (e) {}
  }

  /* -------------------------------------------------------------------- API */
  function getConfig() {
    return {
      bend: state.cfg.bend,
      rim: state.cfg.rim,
      rainbow: state.cfg.rainbow,
      zoom: state.cfg.zoom,
      shine: state.cfg.shine,
      maxDpr: state.cfg.maxDpr,
      maxRects: state.maxRects,
      selector: state.cfg.selector,
      background: state.cfg.background,
      activeCount: state.count,
      paused: isAnimationSuspended()
    };
  }

  function init(options) {
    if (state.inited && !state.destroyed) {
      if (options) set(options);
      return getConfig();
    }
    options = options || {};
    var saved = readPersisted();

    state.cfg = {
      bend: clamp(options.bend != null ? options.bend : (saved.bend != null ? saved.bend : DEFAULTS.bend), 0, 4),
      rim: clamp(options.rim != null ? options.rim : (saved.rim != null ? saved.rim : DEFAULTS.rim), 4, 100),
      rainbow: clamp(options.rainbow != null ? options.rainbow : (saved.rainbow != null ? saved.rainbow : DEFAULTS.rainbow), 0, 0.8),
      zoom: clamp(options.zoom != null ? options.zoom : (saved.zoom != null ? saved.zoom : DEFAULTS.zoom), 1, 1.4),
      shine: clamp(options.shine != null ? options.shine : (saved.shine != null ? saved.shine : DEFAULTS.shine), 0, 1.8),
      maxDpr: clamp(options.maxDpr != null ? options.maxDpr : DEFAULTS.maxDpr, 1, 2),
      animSpeed: options.animSpeed != null ? options.animSpeed : DEFAULTS.animSpeed,
      background: options.background || DEFAULTS.background,
      selector: options.selector || DEFAULTS.selector,
      playerSelector: options.playerSelector != null ? options.playerSelector : DEFAULTS.playerSelector,
      reducedMotion: false
    };

    state.maxRects = Math.max(1, Math.min(16, Math.round(options.maxRects || DEFAULTS.maxRects)));
    state.rects = new Float32Array(state.maxRects * 4);
    state.radii = new Float32Array(state.maxRects * 4);
    state.tints = new Float32Array(state.maxRects * 4);
    state.startTs = performance.now();

    try {
      state.cfg.reducedMotion = !!options.reducedMotion ||
        !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {}

    var canvas = document.getElementById('zaiLiquidGlassCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'zaiLiquidGlassCanvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(canvas, document.body.firstChild);
    }
    canvas.className = 'zai-liquid-glass-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:0;display:block;';
    state.canvas = canvas;
    state.winFocused = true;
    state.playerOpen = isPlayerOpen();

    var hasGl = setupWebGL(canvas, state.maxRects);
    state.inited = true;
    state.destroyed = false;

    if (!hasGl) {
      // No WebGL2: leave the canvas empty and let CSS tokens.css take over.
      canvas.style.opacity = '0';
      document.documentElement.setAttribute('data-glass-engine', 'css');
      return getConfig();
    }

    document.documentElement.setAttribute('data-glass-engine', 'webgl2');
    document.documentElement.setAttribute('data-live-bg',
      (state.cfg.background && state.cfg.background !== 'vivid') ? 'image' : 'vivid');

    resizeCanvas();
    wireObservers();
    if (state.cfg.background && state.cfg.background !== 'vivid') loadImageTexture(state.cfg.background);
    state.nodeDirty = true;
    drawFrame(performance.now());
    scheduleRender();
    return getConfig();
  }

  function set(opts) {
    if (!opts || typeof opts !== 'object' || !state.inited) return getConfig();
    if (opts.bend != null) state.cfg.bend = clamp(opts.bend, 0, 4);
    if (opts.rim != null) state.cfg.rim = clamp(opts.rim, 4, 100);
    if (opts.rainbow != null) state.cfg.rainbow = clamp(opts.rainbow, 0, 0.8);
    if (opts.zoom != null) state.cfg.zoom = clamp(opts.zoom, 1, 1.4);
    if (opts.shine != null) state.cfg.shine = clamp(opts.shine, 0, 1.8);
    if (opts.maxDpr != null) { state.cfg.maxDpr = clamp(opts.maxDpr, 1, 2); resizeCanvas(); }
    if (opts.background !== undefined) {
      state.cfg.background = opts.background || 'vivid';
      if (state.cfg.background === 'vivid') {
        state.imgReady = false;
        state.pendingImgUrl = '';
      } else {
        loadImageTexture(state.cfg.background);
      }
    }
    writePersisted();
    state.needsFrame = true;
    drawFrame(performance.now());
    scheduleRender();
    return getConfig();
  }

  function refresh() {
    bindScrollHosts();
    resizeCanvas();
    state.nodeDirty = true;
    state.needsFrame = true;
    measureRects();
    if (state.gl) {
      drawFrame(performance.now());
      scheduleRender();
    }
  }

  function setPaused(paused) {
    state.paused = !!paused;
    if (state.paused) pauseLoop(); else scheduleRender();
  }

  function debugRects() {
    resizeCanvas();
    state.nodeDirty = true;
    measureRects();
    return state.activeRects.map(function (r) {
      return {
        index: r.index, id: r.id, className: r.className,
        left: r.left, top: r.top, width: r.width, height: r.height,
        right: r.right, bottom: r.bottom, radii: r.radii.slice()
      };
    });
  }

  function destroy() {
    state.destroyed = true;
    pauseLoop();
    global.removeEventListener('pointermove', onPointerMove);
    global.removeEventListener('scroll', onScrollOrLayout, { capture: true });
    global.removeEventListener('transitionend', onTransitionEnd, { capture: true });
    global.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    global.removeEventListener('blur', onWindowBlur);
    global.removeEventListener('focus', onWindowFocus);
    for (var i = 0; i < state.scrollHosts.length; i++) {
      try { state.scrollHosts[i].removeEventListener('scroll', onScrollOrLayout); } catch (e) {}
    }
    state.scrollHosts = [];
    if (state.ro) { try { state.ro.disconnect(); } catch (e) {} state.ro = null; }
    if (state.mo) { try { state.mo.disconnect(); } catch (e) {} state.mo = null; }
  }

  var api = {
    get supported() { return !!state.gl; },
    init: init,
    set: set,
    refresh: refresh,
    debugRects: debugRects,
    setPaused: setPaused,
    getConfig: getConfig,
    destroy: destroy
  };

  global.ZaiLiquidGlass = api;
  global.LiquidGlass = api;
})(typeof window !== 'undefined' ? window : this);
