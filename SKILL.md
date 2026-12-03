---
name: superbox-liquid-glass
description: Apply the SuperBox v2.0.0 Rich Classic Liquid Glass art style (Obsidian Dark + Warm Gold + Vivid Rich Color WebGL2 refraction + luminous translucent frosted drawers + strict 8px geometry + adaptive Desktop/Mobile/TV performance tiers) to any web, Electron, desktop, mobile, or TV app UI.
---

# SuperBox Liquid Glass (v2.0.0)

A complete, opinionated art direction for dark cinematic app shells. It is one
unified "Live Glass" language: a vivid moving color field behind the app, real
optical refraction inside a handful of stationary chrome surfaces, and luminous
frosted glass for anything that floats above HTML.

Every value in this file was extracted from the shipped SuperBox `v2.0.0`
sources (`desktop/styles.css`, `desktop/liquid-glass.js`, `desktop/index.html`,
`android/assets/style.css`, `android/assets/tv-mode.css`). Do not substitute
"close enough" colors, blurs, or shader math. The numbers are the design.

## When to use this skill

Use it when the user asks for any of:

- dark "premium streaming app" / media library UI, Electron desktop shell, TV UI
- glassmorphism that must not look like flat frosted plastic
- a vivid animated gradient backdrop with real lens refraction on chrome
- review/fix of existing glass UI that has ghost glass rectangles, washed-out
  drawers, blurry scrolling grids, misaligned glass at 125%/150% scaling, or
  "AI slop" neon clutter

## Non-negotiables

1. **One aesthetic, no hybrids.** Obsidian Dark base + Warm Gold primary +
   Cool Steel secondary. No flat matte-black slabs, no harsh opaque borders, no
   neon rainbow clutter, no noise/grain/stripe backgrounds, no glass on every
   card.
2. **Glass is for chrome, not content.** 3–5 stationary surfaces maximum.
   Scrollable grids are always blur-free.
3. **Two different glass technologies, never mixed up:**
   - `data-glass` → WebGL2 refraction for surfaces that sit *behind* or *beside*
     HTML.
   - `backdrop-filter` → luminous frosted glass for drawers/modals/sheets that
     sit *over* HTML.
4. **Strict 8px geometry.** 12px outer gutter, 28px content gutter, 12px card
   radius, 20px rail radius, 24px overlay radius, 64px top bar.
5. **Motion is crisp ease-out, under 260ms, transform/opacity only.**
6. **Text contrast ≥ 4.5:1** against the brightest point of the backdrop.

---

## 1. Color palette and visual identity

### 1.1 Core tokens (desktop/styles.css)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#0a0b0f` | Obsidian base |
| `--bg-2` | `#0f1119` | Raised obsidian |
| `--surface` | `rgba(18, 20, 28, 0.78)` | Panel fill |
| `--surface-solid` | `#12141c` | Opaque fallback |
| `--surface-hover` | `#1a1e2b` | Hover fill |
| `--glass` | `rgba(16, 19, 28, 0.72)` | Generic glass |
| `--glass-strong` | `rgba(14, 16, 24, 0.9)` | Player/sticky bars |
| `--line` | `rgba(255, 255, 255, 0.09)` | Hairline divider |
| `--line-2` | `rgba(255, 255, 255, 0.17)` | Strong hairline / control border |
| `--text` | `#f3f5fa` | Primary text |
| `--muted` | `#98a1b5` | Secondary text (Cool Steel) |
| `--dim` | `#8994ad` | Tertiary text |
| `--accent` | `#f5c518` | Warm Gold primary |
| `--accent-2` | `#ff9f1c` | Warm Gold gradient end |
| `--accent-glow` | `rgba(245, 197, 24, 0.24)` | Gold bloom |
| `--shield` | `#2ee88a` | Success / VPN on |
| `--shield-glow` | `rgba(46, 232, 138, 0.22)` | Success bloom |
| `--danger` | `#ff5c72` | Destructive |
| `--danger-glow` | `rgba(255, 92, 114, 0.22)` | Destructive bloom |
| `--adult` | `#ff4d7d` | Restricted-content accent |

Radii: `--r-sm: 12px`, `--r-md: 16px`, `--r-lg: 22px`, `--r-xl: 26px`.
Motion: `--ease-spring` and `--ease-smooth` are both
`cubic-bezier(0.22, 1, 0.36, 1)`. `--nav-h: 72px` is the legacy dock height.

### 1.2 Mobile tokens (android/assets/style.css)

| Token | Value |
|---|---|
| `--bg` | `#060812` |
| `--bg-2` | `#0b1024` |
| `--glass` | `rgba(16, 20, 38, 0.52)` |
| `--glass-heavy` | `rgba(14, 18, 34, 0.72)` |
| `--glass-rim` | `rgba(255, 255, 255, 0.22)` |
| `--glass-fill` | `linear-gradient(155deg, rgba(255,255,255,0.11) 0%, rgba(22,26,52,0.44) 55%, rgba(12,16,34,0.58) 100%)` |
| `--glass-spec` | `inset 0 1px 0 rgba(255,255,255,0.30), inset 0 -1px 0 rgba(245,197,24,0.10)` |
| `--line` / `--line-2` | `rgba(255,255,255,0.12)` / `rgba(255,255,255,0.20)` |
| `--muted` / `--muted-2` | `#9aa4ba` / `#8994ad` |
| `--radius` | `20px` |
| `--card-w` | `114px` |
| `--nav-h` | `66px` |

### 1.3 Measured contrast (WCAG 2.1, computed from the tokens above)

| Foreground | Background | Ratio | Verdict |
|---|---|---|---|
| `#f3f5fa` text | `#0a0b0f` | **18.03:1** | AAA |
| `#98a1b5` muted | `#0a0b0f` | **7.59:1** | AAA |
| `#8994ad` dim | `#0a0b0f` | **6.47:1** | AAA |
| `#f5c518` accent | `#0a0b0f` | **12.07:1** | AAA |
| `#ff9f1c` accent-2 | `#0a0b0f` | **9.58:1** | AAA |
| `#2ee88a` shield | `#0a0b0f` | **12.20:1** | AAA |
| `#ff5c72` danger | `#0a0b0f` | **6.58:1** | AAA |
| `#9aa4ba` mobile muted | `#060812` | **7.98:1** | AAA |
| `#cbd5e1` rail labels | `#0a0b0f` | **13.25:1** | AAA |
| `#0b0c0f` on gold button | `#f5c518` | **12.00:1** | AAA |

Never place `--muted` text directly on a bright refraction hotspot. The shader
caps luminance for this reason (see 2.3), and body copy over glass carries
`text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45)`.

### 1.4 Typography hierarchy

Family: `"Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.

| Element | Size / weight / tracking |
|---|---|
| Body | `14px / 1.5`, regular |
| App brand word | `17.5px / 800 / -0.02em` |
| Page / section title | `17.5px / 800 / -0.02em` |
| Detail title | `clamp(28px, 3.6vw, 46px) / 900 / -0.035em / 1.05` |
| Panel heading | `22px / 850 / -0.02em` |
| Card title | `13px / 700 / 1.35`, 18px tall, one clamped line |
| Card meta | `11.5px / 700 / 1.35`, 16px tall, `--muted` |
| Kicker / eyebrow | `10px / 800 / 0.18em`, uppercase, `--accent` |
| Rail label | `10px / 700` |
| Rail brand label | `9.5px / 850 / 0.03em` |
| Search input | `13.5px / 500` |
| Keyboard hint | `10.5px / 700`, monospace |

Weights in use: 650, 700, 750, 800, 850, 900. Nothing below 650 for UI labels.

---

## 2. Desktop: vivid backdrop + real optical WebGL2 glass

### 2.1 The silk-mesh backdrop

`references/liquid-glass-engine.js` renders it in `silkMeshScene()`. Exact
palette and weights:

| Layer | Linear RGB | Contribution |
|---|---|---|
| Base obsidian | `vec3(0.024, 0.030, 0.068)` | full base |
| Royal indigo | `vec3(0.18, 0.23, 0.72)` | `× 0.54` |
| Electric violet | `vec3(0.54, 0.18, 0.86)` | `× 0.48` |
| Emerald-teal | `vec3(0.05, 0.62, 0.54)` | `× 0.46` |
| Sapphire | `vec3(0.09, 0.42, 0.90)` | `× 0.36` |
| Warm gold | `vec3(0.92, 0.66, 0.14)` | `× (goldGlow*0.32 + cursorGlow*0.28)` |

Three octave-offset `waveField()` samples (`f1`, `f2`, `f3`) drive the masks;
`smoothstep` ranges are `0.24→0.86`, `0.32→0.92`, `0.34→0.90`. The gold lobe
orbits on `sin(t*0.23)` / `cos(t*0.19)`. A cursor-coupled glow is
`exp(-3.4 * dist) * 0.24`.

**Legibility taming (required, not optional):**

```glsl
float vig = 1.0 - smoothstep(0.38, 1.38, length(uv * vec2(0.74, 1.0)));
col *= mix(0.68, 1.0, vig);
col = col / (1.0 + col * 0.36);        // tonal ceiling / soft shoulder
return clamp(col, vec3(0.015), vec3(0.62));
```

The `0.62` ceiling is what keeps white text at ≥ 4.5:1 over the brightest
ribbon. Do not raise it.

### 2.2 Lens refraction (rounded-box SDF: `sdBox` / `sdRoundRect4`)

The shipped engine names it `sdRoundRect4`; in generic SDF notation this is the
rounded-box `sdBox` with four independent corner radii. Same math either way.

Defaults, exactly as shipped:

```js
{ bend: 1.4, rim: 38, rainbow: 0.22, zoom: 1.06, shine: 0.9 }
```

Pipeline per glass rect, in order:

1. `sdRoundRect4(local, halfSize, radii)` with per-corner radii clamped to
   `min(w,h) * 0.5`. Skip the fragment when `d > 2.0`.
2. `mask = 1.0 - smoothstep(-1.5, 1.2, d)` — 3px anti-aliased edge.
3. `edge = clamp((-d) / max(uRim, 4.0), 0.0, 1.0)` and
   `bevel = pow(1.0 - edge, 1.85)`.
4. Normal via 4-tap finite difference, `eps = 1.5`.
5. **Zoom**: `local * (1.0 / max(uZoom, 1.0) - 1.0)`.
6. **Bend**: `n * (bevel * uBend * 22.0)` subtracted from the sample point.
7. **Rainbow**: 3-channel split `bevel * uRainbow * 18.0`, R sampled `+disp`,
   G at center, B at `−disp`.
8. **Frosted scatter**: 5 taps at `blurRad = mix(5.5, 2.2, bevel)`, averaged
   `× 0.2`.
9. **Tint**: `mix(glassBg, tint.rgb, tint.a)`.

Shipped tints (RGBA):

| Surface | Tint |
|---|---|
| Left rail / search pill (default) | `[0.055, 0.070, 0.125, 0.44]` |
| Detail pane / detail stage | `[0.045, 0.058, 0.112, 0.36]` |
| Glass lab card | `[0.06, 0.08, 0.15, 0.24]` |

10. **Fresnel + shine**, exact expressions:

```glsl
float fresnel    = pow(1.0 - edge, 3.2);
float directional = clamp(0.55 - 0.45 * (n.x + n.y), 0.15, 1.0);
float ptr         = exp(-length(px - mousePx) / 260.0) * (0.28 + 0.72 * fresnel);
float crispBorder = smoothstep(2.2, 0.0, abs(d + 0.7));
vec3  rimCol      = mix(vec3(0.86,0.92,1.0), vec3(1.0,0.93,0.76),
                        clamp(n.x * 0.5 + 0.5, 0.0, 1.0));
tinted += rimCol * (fresnel * directional * 0.26 * uShine + ptr * 0.18 * uShine);
tinted += vec3(0.95,0.97,1.0) * (crispBorder * 0.22 * max(uShine, 0.4));
```

`rimCol` mixes Cool Steel white-blue on one edge with Warm Gold on the other —
this is the signature dual-edge Fresnel. It must stay.

### 2.3 MANDATORY anti-bug guardrails

**A. DPI / Windows-scaling lock (the #1 bug in every port).**

```glsl
// CORRECT
vec2 fragUv = gl_FragCoord.xy / max(uCanvasSize, vec2(1.0));
vec2 px     = vec2(fragUv.x * uRes.x, (1.0 - fragUv.y) * uRes.y);
```

`uCanvasSize` is the **drawing-buffer size** = CSS size × clamped DPR, uploaded
as `gl.uniform2f(u.uCanvasSize, canvas.width, canvas.height)`. Never divide
`gl_FragCoord` by `uDpr` alone. Dividing by DPR double-applies the scale factor:
at 125% the glass boxes shift down and shrink by ~20%, at 150% by ~33%.
`uRes` stays in CSS pixels; that is the space `uRects` live in.
Also cap the buffer with `maxDpr: 1.25` and re-check on
`matchMedia('(resolution: Xdppx)')` changes, not only on `resize`.

**B. Zero ghost boxes.**

- Allowlist only 3–5 **stationary top-level** chrome containers. Shipped desktop
  allowlist: `#sideRail`, `#globalSearchForm`, `.detail-glass-pane`.
- **NEVER** nest `data-glass` inside `data-glass`. Strip the attribute from
  anything matching inside a glass ancestor, and from anything outside the
  allowlist (`rebuildNodeCache()` does this).
- **NEVER** cache bounding rects across scrolling, tab switches, route changes,
  drawer opens, or font loads. Re-read `getBoundingClientRect()` every frame,
  and force `nodeDirty = true` on `scroll`, `resize`, `transitionend`,
  `MutationObserver`, and `ResizeObserver`.
- **Zero out every unused `uRects[]`, `uRadii[]`, `uTints[]` slot** each frame.
  A stale slot is a permanent translucent rectangle floating over the UI.
- Skip hidden nodes: `display:none`, `visibility:hidden`, `offsetParent === null`
  for non-fixed, `width < 24`, `height < 24`, fully off-screen.
- Tell the DOM the surface is clear: when the engine is live, set the element's
  inline `background: transparent` so CSS fill does not stack on top of the
  shader.

**C. Auto-pause.** Suspend the RAF loop when any of these is true:
`document.hidden`, window blurred, a media player overlay is open, or a
fullscreen `<video>` is playing. Shipped check:
`#playerView` / `#playerOverlay` lacking `.hidden` and not `display:none`.
Resume on focus/visibility with a single forced draw.

**D. Graceful degradation.** If `getContext('webgl2')` or shader compilation
fails, hide the canvas and set `html[data-glass-engine="css"]`; the CSS fallback
(`rgba(14,17,26,0.78)` + `blur(14px) saturate(145%)`) takes over.

---

## 3. Luminous translucent frosted glass (drawers, modals, overlays)

**Forbidden:** putting WebGL2 `data-glass` on a drawer, modal, sheet, popover,
toast, or command palette that floats **over** HTML. The shader canvas is fixed
at `z-index: 0` behind the DOM. Sampling such an element does not give you its
backdrop; it gives you the shader's own color field, and you lose
`backdrop-filter` — so the page content behind the panel bleeds straight through
the text.

**Required recipe** (`#vpnPanel` / `.vpn-panel-card` / `.modal .box` / sheets).
Use these exact values:

```css
.frosted-overlay {
  border-radius: 24px;
  background: linear-gradient(
    155deg,
    rgba(255, 255, 255, 0.12) 0%,   /* top specular wash      */
    rgba(22, 26, 48, 0.34) 50%,     /* mid translucent slate  */
    rgba(12, 16, 32, 0.44) 100%     /* bottom denser obsidian */
  );
  backdrop-filter: blur(44px) saturate(210%) brightness(1.06);
  -webkit-backdrop-filter: blur(44px) saturate(210%) brightness(1.06);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    0 28px 80px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}
```

Scrim behind it: `rgba(6, 8, 18, 0.26)` + `backdrop-filter: blur(8px)`. That is
a soft dim, not a blackout.

Drawer shell geometry (`#vpnPanel`): `top/right/bottom: 14px`, `width: 392px`,
`max-width: calc(100vw - 28px)`, `border-radius: 24px`, `z-index: 9510`,
closed `translateX(calc(100% + 32px))`, `transition: transform 260ms
cubic-bezier(0.22,1,0.36,1), opacity 220ms ease-out`.

**Never** use an opaque `rgba(..., 0.85)`–`0.90` dark slab for a drawer or modal.
It reads as a dead black box, kills the live backdrop, and destroys the product's
identity. The only allowed heavy values are the player chrome gradients
(`rgba(16,20,34,0.84) → rgba(10,13,24,0.90)`), which sit over video, not over UI.

Mobile sheets use the same recipe with `blur(44px) saturate(210%)
brightness(1.06)` and a **top-only** rim:
`border-radius: 26px 26px 0 0; border-top: 1px solid rgba(255,255,255,0.24);
box-shadow: 0 -24px 70px rgba(0,0,0,0.54), inset 0 1px 0 rgba(255,255,255,0.34);`

---

## 4. Strict geometry and component rules

### 4.1 Shell

```
grid-template-columns: 92px minmax(0, 1fr);
padding: 12px;  gap: 12px;      /* outer gutter */
height: 100vh;  overflow: hidden; background: transparent;
```

- **Left rail:** `88–92px` wide (shipped `92px` desktop, `80px` tablet,
  `84px` TV), `border-radius: 20px`, `padding: 0 8px 14px`, vertical
  `space-between`. Buttons: `border-radius: 13px`, `padding: 8px 4px`,
  `font-size: 10px`, icon `20px`, `stroke-width: 1.9`. Active state:
  `color: var(--accent)`, `background: rgba(245,197,24,0.16)`,
  `border-color: rgba(245,197,24,0.40)`, `box-shadow: 0 6px 18px rgba(245,197,24,0.16)`.
- **Top bar:** exactly `height: 64px`, three symmetric columns
  `minmax(0,1fr) minmax(320px,520px) minmax(0,1fr)`, `gap: 16px`,
  `padding: 0 28px`. Left = history buttons, center = search pill, right = meta.
- **Search pill:** `height: 44px`, `border-radius: 999px`,
  `padding: 0 12px 0 15px`, `gap: 10px`. Focus:
  `border-color: rgba(245,197,24,0.56)` + `0 0 0 3px rgba(245,197,24,0.15)`.
- **Content:** `padding: 8px 28px 68px`.

### 4.2 Media cards

- Borderless `2:3`: `.card` has no background, no border, no shadow. The `.art`
  carries `aspect-ratio: 2/3`, `border-radius: 12px`,
  `border: 1.5px solid rgba(255,255,255,0.09)`,
  `box-shadow: 0 10px 24px rgba(0,0,0,0.38)`.
- **Zero resting corner badge clutter.** No rating chips, no quality badges, no
  play overlay at rest. `.badge { display: none; }`,
  `.play-badge { opacity: 0; }`.
- Hover: card `translate3d(0,-4px,0)` in `200ms`; art border becomes
  `var(--accent)` with `0 18px 36px rgba(0,0,0,0.56), 0 0 18px rgba(245,197,24,0.22)`.
- Text below art: one clamped line at `13px/700`, then one meta line at
  `11.5px`, both `nowrap` + ellipsis, `min-height: 44px` on the meta block.
- Row is a flex scroller with `scroll-snap-type: x proximity`; hide the native
  OS scrollbar (`scrollbar-width: none`, `::-webkit-scrollbar { display:none }`).
- Right-edge `mask-image` fade:
  `linear-gradient(90deg, #000 0%, #000 calc(100% - 42px), transparent 100%)`;
  left twin appears at `28px` once scrolled. Use CSS masks, not overlay
  gradients — masks do not tint the artwork.
- Chevrons: 40px circles, `rgba(16,19,28,0.80)` + `blur(22px) saturate(175%)`,
  1px `rgba(255,255,255,0.2)` border. Resting opacity `0.42`, `1` on row
  hover/focus, `is-edge` → hidden. Gold hover fills.
- **No `backdrop-filter` on cards or any descendant**, ever:
  `.card, .card * { backdrop-filter: none !important; }`.

### 4.3 Split-pane detail

- Wrapper: `border-radius: 24px`, `overflow: hidden`,
  `padding: 28px 30px`, `min-height: calc(100vh - 104px)`,
  `border: 1px solid var(--line)`.
- Full-bleed backdrop at `center 22%`, `transform: scale(1.03)`; when the shader
  owns the image (`[data-live-bg="image"]`), the DOM backdrop goes `opacity: 0`.
- Vignette, both layers at once:
  `linear-gradient(90deg, rgba(8,10,16,0.92) 0%, rgba(8,10,16,0.70) 48%, rgba(8,10,16,0.14) 100%)`
  plus
  `linear-gradient(180deg, rgba(8,10,16,0.76) 0%, rgba(8,10,16,0.14) 24%, rgba(8,10,16,0.18) 66%, rgba(8,10,16,0.86) 100%)`.
- Grid: `minmax(300px,1fr) minmax(370px,480px)`, `gap: 28px`.
- Left: logo (`max-width: 380px`, `max-height: 98px`) or title
  (`clamp(28px,3.6vw,46px)/900`), meta line `13px/650 #cbd5e1`, synopsis
  `13.8px/1.64 #e9eef8 max-width 620px`, tag pills.
- Right: floating glass pane `border-radius: 24px`, `padding: 18px`,
  `max-height: calc(100vh - 156px)`, internal scroller only.
- Collapse to a single column at `max-width: 960px`.

### 4.4 Sticky two-column settings

```css
.settings-page { display: grid; grid-template-columns: 230px minmax(0,1fr);
                gap: 24px; align-items: start; }
.settings-nav  { height: fit-content; align-self: start;
                 position: sticky; top: 16px; }
```

`height: fit-content` is mandatory — a stretched grid item cannot stick.
Nav and panel share `rgba(16,20,36,0.42)` + `blur(28px) saturate(185%)` +
`1px rgba(255,255,255,0.14)` + `0 18px 46px rgba(0,0,0,0.34)`.
Active nav item is a gold gradient with `#0b0c0f` text.

### 4.5 Motion discipline

| Interaction | Duration | Easing |
|---|---|---|
| Color / border / background | `160–180ms` | `ease-out` |
| Card lift, rail press, nav button | `200ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Drawer slide | `260ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Modal pop | `240ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| TV focus | `≤ 160ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Bans: `ease-in`, durations ≥ 300ms on chrome, animating `top/left/width/height`
(use `transform`), `backdrop-filter` transitions on scrolling content,
`prefers-reduced-motion` ignored. Under reduced motion, collapse all durations
to `0.001ms`.

---

## 5. Adaptive performance tiers (mandatory)

Detect once at boot and set `html[data-perf="desktop|mobile|tv|low-ram"]` plus
`html[data-glass-engine="webgl2|css"]`. Never ship the desktop shader to a TV.

### Desktop (Web / Electron)

- Full WebGL2 vivid silk mesh + SDF refraction.
- `MAX_RECTS = 16` array, ≤ 5 active.
- `maxDpr: 1.25` (clamped, never raw 2×/3×).
- Continuous RAF, auto-paused on `document.hidden`, window blur, player open,
  fullscreen video.
- `prefers-reduced-motion` → time scale `0.25`, not a hard freeze.

### Mobile / phone / tablet

- **Lightweight GPU-composited CSS radial mesh** (`#appBg` gradient stack in
  `references/tokens.css`). No continuous WebGL2 loop.
- If you do port the shader: `maxDpr 1.25`, DPR clamped to `[0.5, 1.25]`,
  `shaderAnim` user toggle, Canvas2D fallback, pause on hidden/blur/player.
  The shipped Android app uses exactly this.
- `backdrop-filter` **only** on stationary chrome: top bar, bottom dock, drawer,
  sheet. Scrollable grids get `none !important`.
- `content-visibility: auto` + `contain-intrinsic-size: 130px 210px` on sections,
  rows, cards.
- Images `loading="lazy"`, `decoding="async"`, explicit `width`/`height`;
  posters `aspect-ratio: 2/3` so no layout shift.
- Tap feedback via `transform: scale(0.97)`, `-webkit-tap-highlight-color:
  transparent`, `overscroll-behavior-y: contain`.

### TV / 10-foot

- `html.tv-mode`: `--card-w: 178px`, `--nav-h: 76px`, `--radius: 22px`,
  root `font-size: 17px`, page title `46px`, detail title `52px`.
- `3.2vw` overscan-safe side padding; content max-width `1720px`.
- Focus ring `3px solid #f5c518`, `outline-offset: 3px`; focused cards
  `translateY(-4px) scale(1.055)` with a `4px` gold ring on the poster.
- **Zero `backdrop-filter` on every D-pad target** (cards, rows, chips,
  episodes, streams). Stationary chrome may keep `blur(22px) saturate(175%)`.
- Focus motion is `transform`-only, `160ms cubic-bezier(0.22,1,0.36,1)`.
- Hide touch-only affordances (`#pRotate`, theme toggle, mobile tab dock).

### Low-RAM floor (≤ 2 GB, `navigator.deviceMemory <= 2`)

Force `html[data-perf="low-ram"]`:

- **Zero `backdrop-filter` anywhere.** No exceptions.
- Pre-tinted translucent obsidian panels:
  `linear-gradient(155deg, rgba(22,26,52,0.72), rgba(12,16,34,0.84))`.
- `1px rgba(255,255,255,0.22)` specular hairline + `inset 0 1px 0
  rgba(255,255,255,0.30)`.
- Cap DOM slices (render ≤ 40 cards, then window-in on scroll).
- No shader loop, no CSS animations; `will-change` only on the active row.

---

## 6. Implementation order

1. Paste `references/tokens.css` after your reset. Set `--accent`, `--bg`, and
   the radii; do not restyle individual glass surfaces by hand.
2. Build the shell: `#appBg` mesh → rail → body → 64px top bar → content gutter.
3. Add `data-glass` to **only** the rail, the search pill, and the detail pane.
4. If Desktop, load `references/liquid-glass-engine.js` and
   `SuperBoxGlass.init({ selector: '#sideRail, #globalSearchForm, .detail-glass-pane', maxRects: 6, maxDpr: 1.25 })`.
5. Build cards, rows, masks, chevrons. Verify zero blur on `.card *`.
6. Build drawers/modals with the frosted recipe — no `data-glass`.
7. Add the mobile/TV overrides and the perf-tier switch.
8. Run the gates below before declaring done.

---

## 7. Verification gates (all must pass)

| # | Gate | How to check |
|---|---|---|
| 1 | **100% DPR alignment** | At `devicePixelRatio 1`, every glass rim sits exactly on its element border. No 1px offset. |
| 2 | **125% / 150% DPR alignment** | Windows display scaling 125% and 150%: glass boxes stay on their elements, same size, no downward drift. If they shift, you divided by DPR instead of `uCanvasSize`. |
| 3 | **Zero ghost rects** | Scroll every row, switch all tabs, open/close drawer and player, resize. `SuperBoxGlass.debugRects().length` must equal the visible allowlisted count. No floating translucent rectangles. |
| 4 | **Zero nested glass** | `document.querySelectorAll('[data-glass] [data-glass]').length === 0`. |
| 5 | **Zero opaque drawers** | Every overlay computes to the `0.12/0.34/0.44` gradient. Grep for `rgba(…, 0.85)` / `0.90` on drawer/modal classes: must be none. |
| 6 | **Contrast** | `#f3f5fa` ≥ 4.5:1 over the brightest refraction point; muted text ≥ 4.5:1. Sample a screenshot over the gold lobe, not just over `--bg`. |
| 7 | **Blur only on chrome** | `getComputedStyle(card).backdropFilter === 'none'` for every `.card`, `.tor-row`, `.dl-item-card`, `.chip`. |
| 8 | **Pause on hidden** | Switch tabs / open the player → `getConfig().paused === true` and RAF stopped. |
| 9 | **WebGL2 failure path** | Block `webgl2` (devtools) → canvas hidden, `data-glass-engine="css"`, fallback fill visible, no console errors. |
| 10 | **Reduced motion** | Emulate `prefers-reduced-motion: reduce` → no transitions > 1ms, shader time slowed, no spinners. |
| 11 | **TV legibility** | 3m from a 1080p panel: focused card ring and title readable; D-pad sweep shows no frame drops (no blur on targets). |
| 12 | **Low-RAM floor** | Force `data-perf="low-ram"` → `backdrop-filter` is `none` on every element. |

## 8. Hard bans (AI-slop checklist)

- Flat matte-black `#000` page with no color field.
- `backdrop-filter` on poster grids, rows, chips, or anything that scrolls.
- Glass on every card, badge, pill, and input.
- Opaque `0.85–0.90` drawer/modal slabs.
- Neon cyan/magenta rainbow gradients, glowing borders on everything.
- Noise, grain, scanline, or stripe overlays on the backdrop.
- `border: 1px solid #333` solid grey borders; use translucent white hairlines.
- Multiple competing corner radii (`6px` next to `28px`).
- `ease-in`, `transition: all`, 400ms+ hover states.
- Icons at mixed stroke widths; keep `1.9` on rail, `2` on search.
- Caching glass rects, or leaving stale `uRects` slots — the classic ghost-box bug.
- Putting `data-glass` on `#vpnPanel`, `.modal`, `.sheet-panel`, or any overlay.

## 9. Reference files

- `references/tokens.css` — full copy-paste stylesheet: tokens, rail, 3-column
  top bar, glass contract, frosted overlays, 2:3 cards, masks, chevrons, split
  detail, sticky settings, mobile/TV/low-RAM overrides, reduced motion.
- `references/liquid-glass-engine.js` — standalone DPI-fixed WebGL2 engine with
  the exact vivid shader, SDF refraction, RGB fringe, Fresnel/pointer shine,
  allowlist enforcement, stale-slot zeroing, and visibility/fullscreen pausing.
  API: `SuperBoxGlass.init | set | refresh | debugRects | setPaused | getConfig | destroy`.

Invoke with: **"Use the `superbox-liquid-glass` skill to restyle this app's shell."**
