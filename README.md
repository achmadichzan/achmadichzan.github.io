# Achmad Ichzan, Portfolio

Personal portfolio for Achmad Ichzan, a full-stack developer in Makassar. The site is a statically served, single-page catalogue on warm paper with one hairline frame, a large Archivo name wordmark, per-project signal colours, and real captures of the shipped apps.

## Design and build

- Direction: framed editorial catalogue, ArtCraft-inspired, light by default.
- Type: self-hosted Archivo (display), Inter (body), and Geist Mono (CLI and telemetry values) WOFF2 files in `assets/fonts/`.
- Themes: dark (default on first visit) and light. The floating button switches between them; old saved matrix and Windows 95 values migrate to dark.
- Stack: semantic HTML, plain CSS with tokens in `tokens.css`, vanilla ES modules in `src/`, a service worker, and a web manifest. No CDN calls. Lenis 1.3.32 and GSAP 3.15.1 (with ScrollTrigger) are vendored in `assets/vendor/` and loaded from the same origin.
- Hero motion: a shared intro clock drives wordmark formation (glyph A fade, letters emerging from behind A with clipping), navbar stagger, ruler tick cascade, copy reveal, and the card wave. Fast-forward is 4x on wheel, pointer, touch, or key during the intro; repeat visits run the intro 2x and the flag is saved in localStorage. The galaxy uses a custom WebGL renderer (`src/modules/hero-galaxy.js`) with 17 monochrome tech-stack logos in a single atlas, spiral arms for desktop and mobile, guide lines, construction circle, ticks, pulses, pointer hold/tug/tilt/warp/flare, click ripple/punch/boost, scroll scrub, and an FPS governor. Without WebGL or with reduced motion, the hero stays static with no cards.
- Motion below the hero: Lenis smooth scroll (`lerp: 0.12`) driven by the GSAP ticker, a blurred sticky header after scroll, and ArtCraft-style reveals (`autoAlpha`, `y: 28px`, `blur(8px)` to rest, `power3.out`, 0.9s) driven by `[data-reveal]` and `[data-reveal-group]`. Reduced-motion users get the static page.
- Scrollbar: on screens 64rem and wider with a fine hover pointer, `src/modules/ruler.js` hides the native scrollbar and builds the ArtCraft-style 60px frosted rail with a document ruler (1% ticks, labels every 5%), an accent needle, and a rolling 3-digit percentage. In full mode a 3px ink ghost line follows the pointer across the rail, fast scrolling stretches the ticks near the scroll position, and 150ms of hover intent compresses the ruler into a viewport-sized overview (0–100% between the top guide and the bottom edge) with a damped zoom and a translucent band for the visible span. Leaving the rail relaxes the overview after a 150ms grace. The tick intro follows ArtCraft timing (1s, 0.01s stagger, 0.7s delay) and click jumps last up to 1.25s. Section titles live beside the rail: upcoming sections wait in a bottom-right queue, the active section is a large right-aligned heading, passed sections stack at the top right, and a section whose top enters the viewport rides vertically on the rail. The labels follow the page language, animate letter by letter between slots, and jump to their section on click. Touch devices, mobile browsers, and narrow screens keep the native thin scrollbar. Reduced-motion users get a static rail with no zoom, ghost, or band. Click, drag, or use the keyboard on the rail to scroll.
- Hover: ArtCraft-style feedback with separate CSS `scale` and `translate` properties. Project cards and rows draw a 2px line in their signal colour from the left on hover or focus. Project captures zoom to 1.03 over 500ms, the portrait does the same, and stack chips lift 4px over 300ms. The logo fades to 0.7. Project links carry a decorative ↗ arrow that shifts 2px right and up on hover or focus. These effects only run on pointer hover and keep reduced-motion users still.
- Build: `npm run build` bundles and minifies into `dist/` (git-ignored). Tokens, base styles, fonts, screens, and icons are copied alongside.

## Files

```text
index.html              Main page: hero, about, stack, projects, experience, contact, telemetry, footer, CLI
404.html                Error page with its own layout
tokens.css              Colour, type, spacing, radius, and motion tokens for all themes
base.css                Reset, focus-visible ring, reduced-motion fallback
style.css               Stamp, font faces, components, responsive rules
src/main.js             Module wiring
src/modules/            theme, i18n (English and Indonesian), telemetry, ui, cli, motion (Lenis + GSAP), ruler (scrollbar rail), hero-intro, hero-galaxy, hero-logos
assets/vendor/          Local Lenis, GSAP, and ScrollTrigger minified builds
src/utils/dom.js        DOM helpers and toast
theme-init.js           Applies the saved theme and language before first paint
sw.js                   Service worker cache
manifest.webmanifest    PWA manifest
assets/screens/         Captures of Silsilahku, Rangkum, and EduReflect
.hallmark/              Audit record, screenshots, and compare view
```

## Run locally

```bash
cd /home/achmadichzan/achmadichzan
python3 -m http.server 3000
```

Open `http://localhost:3000`.

## CLI

Press `Ctrl+K`, the backtick key, or the Terminal button in the footer. Commands: `help`, `status`, `stack`, `skills`, `projects`, `experience`, `contact`, `email`, `repo`, `lang en|id`, `whoami`, `sudo`, `clear`.

## Logo attribution

Hero galaxy logos use path data from Simple Icons (https://simpleicons.org). The icon files are CC0 1.0 Universal; all brand names and trademarks belong to their owners. WSL2 is excluded because it has no clean official mark.
