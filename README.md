<div align="center">

<img src="./assets/hero-banner.svg" alt="SuperBox Liquid Glass — WebGL2 Optical Refraction &amp; Frosted Glass UI Skill" width="100%" />

<br /><br />

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-f5c518?style=for-the-badge&logo=githubpages&logoColor=0b0c0f)](https://mohdziauddin2006-cloud.github.io/superbox-liquid-glass/)
[![WebGL2](https://img.shields.io/badge/Shader-WebGL2_SDF-2e3ab8?style=for-the-badge&logo=webgl&logoColor=white)](#whats-inside)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-0d9e8a?style=for-the-badge)](#whats-inside)
[![License: MIT](https://img.shields.io/badge/License-MIT-8a2edb?style=for-the-badge)](./LICENSE)
[![Agents](https://img.shields.io/badge/Works_With-Claude_%7C_Gemini_%7C_Antigravity_%7C_OpenCode_%7C_Cursor-1e293b?style=for-the-badge)](#install)

<p>
A drop-in AI agent skill and zero-dependency WebGL2 + CSS glass system extracted from <a href="https://github.com/mohdziauddin2006-cloud/superbox">SuperBox v2.0.0</a>. Built around Obsidian Dark + Warm Gold, it pairs real curved SDF lens refraction and rainbow edge dispersion on stationary chrome with luminous frosted overlays that keep text crisp over busy backgrounds.
</p>

</div>

---

## Install

```bash
npx skills add mohdziauddin2006-cloud/superbox-liquid-glass -g
```

Then ask your coding agent:

```text
Build this UI using the superbox-liquid-glass skill.
```

<details>
<summary>Manual install paths (Claude Code, Antigravity, OpenCode, Gemini CLI, Cursor)</summary>

Clone or copy `SKILL.md` and `references/` into your tool's skill directory:

```bash
git clone https://github.com/mohdziauddin2006-cloud/superbox-liquid-glass.git
```

| Agent / CLI | Global Skill Path |
|---|---|
| Shared / `npx skills` | `~/.agents/skills/superbox-liquid-glass/` |
| Claude Code | `~/.claude/skills/superbox-liquid-glass/` |
| Gemini CLI | `~/.gemini/skills/superbox-liquid-glass/` |
| Antigravity | `~/.antigravity/skills/superbox-liquid-glass/` |
| OpenCode | `~/.opencode/skills/superbox-liquid-glass/` |
| Cursor | `~/.cursor/skills/superbox-liquid-glass/` |

</details>

---

## Live Demo &amp; Real Screenshots

**[Try the interactive WebGL2 live demo on GitHub Pages &rarr;](https://mohdziauddin2006-cloud.github.io/superbox-liquid-glass/)**

Drag the lens cards across the silk mesh, tweak `Bend` / `Rim` / `Rainbow` / `Zoom` / `Shine` uniforms in real time, open the frosted drawer, or toggle between Desktop, Mobile, and TV tiers.

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://mohdziauddin2006-cloud.github.io/superbox-liquid-glass/">
        <img src="./assets/preview-desktop.png" alt="SuperBox Liquid Glass WebGL2 refraction across floating rail, search pill, borderless 2:3 cards, and shader inspector" />
      </a>
      <br />
      <sub><strong>Desktop WebGL2 Optics:</strong> Real SDF refraction on the rail, search pill, draggable lenses, and inspector pane — with zero blur on the 2:3 cards.</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://mohdziauddin2006-cloud.github.io/superbox-liquid-glass/">
        <img src="./assets/preview-drawer.png" alt="Luminous translucent frosted CSS drawer open over media cards without opaque black slabs or poster bleed-through" />
      </a>
      <br />
      <sub><strong>Luminous Frosted Drawer:</strong> <code>blur(44px) saturate(210%)</code> CSS glass over HTML content — bright enough to read, never an opaque black box.</sub>
    </td>
  </tr>
</table>

---

## Why This Exists (The 4 Real Bugs It Solves)

Most "glassmorphism" snippets look fine on a static mockup and fall apart the moment real users open them on Windows, scroll a list, or plug into a TV. Every rule in `SKILL.md` comes from fixing these four production bugs:

1. **125% / 150% Windows DPI Drift** — Dividing `gl_FragCoord` by raw `uDpr` double-scales coordinates, shrinking glass rectangles and sliding them downward by ~20–33% on Windows laptops. Mapping fragments through `uCanvasSize` (`canvas.width`, `canvas.height`) locks every glass rim pixel-for-pixel to its DOM element.
2. **Floating Ghost Boxes** — Caching DOM rects or leaving stale entries in WebGL uniform arrays leaves phantom translucent rectangles floating over the UI after tab switches or scrolls. The engine enforces a strict stationary-chrome allowlist, re-reads `getBoundingClientRect()` live, and zeroes unused `uRects` / `uRadii` / `uTints` slots every frame.
3. **Opaque Black Drawers vs. Text Bleed** — Because the WebGL2 canvas lives at `z-index: 0` behind the DOM, putting `data-glass` on a drawer skips `backdrop-filter` and lets poster artwork bleed straight through body text. The system splits the two technologies cleanly: WebGL2 `data-glass` for stationary chrome, and `blur(44px) saturate(210%)` CSS frost for drawers, modals, and sheets over HTML.
4. **Battery &amp; TV Box Lag** — Running a full-screen fragment shader and 40 blurry poster cards on a phone or Android TV box kills frame pacing. `tokens.css` and `SKILL.md` split into three tiers automatically and ban `backdrop-filter` on all scrollable grids and D-pad targets.

---

## Adaptive Device Tiers

| Tier | Backdrop | Chrome Glass | Cards / Targets |
|---|---|---|---|
| **Desktop** (`Web` / `Electron`) | Full WebGL2 vivid silk mesh + pointer glow (`maxDpr: 1.25`) | `data-glass` SDF lens refraction (3–5 stationary surfaces max) | Zero `backdrop-filter`, borderless `2:3` art, Warm Gold hover rim |
| **Mobile** (`Phone` / `Tablet`) | GPU-composited `#appBg` CSS radial mesh (no RAF shader loop) | CSS `backdrop-filter: blur(26–28px) saturate(180%)` on top bar &amp; dock | Zero blur, `content-visibility: auto`, `44px` frosted bottom sheets |
| **TV / 10-Foot** (`html.tv-mode`) | `#appBg` radial mesh, `3.2vw` overscan-safe padding | Stationary chrome blur only (`blur(22px)`), zero on `low-ram` (`<= 2 GB`) | Zero blur on every D-pad target, `3px` Warm Gold focus ring, `160ms` transform-only |

---

## What's Inside

```text
superbox-liquid-glass/
├── SKILL.md                         # Full design system spec, contrast table & 12 verification gates
├── index.html                       # Standalone interactive WebGL2 demo (GitHub Pages)
├── references/
│   ├── tokens.css                   # Copy-paste Obsidian + Gold tokens, frosted overlays, 2:3 cards, Mobile/TV tiers
│   └── liquid-glass-engine.js       # Zero-dependency DPI-locked WebGL2 SDF refraction engine
├── assets/
│   ├── hero-banner.svg              # Vector hero artwork
│   ├── preview-desktop.png          # Captured desktop WebGL2 showcase
│   └── preview-drawer.png           # Captured luminous frosted drawer showcase
└── LICENSE                          # MIT
```

---

## Credits &amp; Origin

Extracted from **[SuperBox v2.0.0](https://github.com/mohdziauddin2006-cloud/superbox)** (`desktop/styles.css`, `desktop/liquid-glass.js`, `android/assets/style.css`, and `android/assets/tv-mode.css`). The WebGL2 rounded-box SDF refraction and chromatic edge dispersion approach was inspired by DivveFlow's SDF glass concept, hardened here with `uCanvasSize` DPI locking, strict allowlisting, auto-pausing, and WCAG 2.1 AAA contrast bounds.
