# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Project

**Web Font Color** is a Manifest V3 extension for Chrome and Brave: it lists the fonts and colors of a page, inspects its
texts and exports everything as CSS or Tailwind. Vite + TypeScript + Tailwind CSS 4, no framework, no runtime
dependencies. All visible content is in Spanish.

## Commands

pnpm is the package manager (`pnpm-lock.yaml` is committed; npm/bun also work).

- `pnpm dev` — serves the popup as a normal page at localhost:5173 (layout only, there is no `chrome` API there)
- `pnpm build` — type-check + unpacked extension in `./dist` (load it from `chrome://extensions`)
- `pnpm lint` — Oxlint
- `pnpm format` / `pnpm format:check` — Prettier
- `pnpm test` — Vitest, node environment by default; DOM tests opt into jsdom with `// @vitest-environment jsdom`

CI: `.github/workflows/ci.yml` runs lint, format check, tests and build on PRs and `main`. Actions are pinned to a SHA.
No Dependabot: dependencies are updated by hand. `pnpm-workspace.yaml` sets `minimumReleaseAge: 1440` (no package
published less than a day ago).

Release: bump `version` in `public/manifest.json` (its only home, `package.json` has none), then push the tag
`v<version>`. `.github/workflows/release.yml` checks that both match and publishes the zip.

## Architecture

Two bundles. The popup (`index.html`, `main.ts`, `popup.ts`) injects `page.js` in the tab and then calls
`webFontColor.scan()` or `webFontColor.inspect()` there. `scan.ts` returns raw data, `palette.ts` sums it up in the popup.

- **`page.js` is built apart** (`vite build --mode page`), as a single file, because injected scripts cannot use imports.
  Anything `page.ts` imports ends up in it: keep it small.
- **Isolated world**: `globalThis.webFontColor` is not visible to the page. It is injected again each time the popup
  opens and `??=` keeps the first one, so there is a single inspector.
- **Colors**: computed styles can be `oklch()`, `lab()` or `color()`. `toColor()` lets the browser convert them with a
  relative color on a probe element. No canvas: Brave alters what is read from it.
- **Fonts**: `createFontFinder()` takes the first family available: a loaded `document.fonts` face, a font whose text
  measures differently from the fallbacks (installed), or a generic one.
- **Contrast**: `backgroundAt()` joins the layers of `elementsFromPoint()`, and gives no color over images or gradients
  instead of a wrong ratio.
- **Page data is untrusted**: render it with `textContent`, never as markup or as a URL.
- **Overlay**: closed shadow root with `adoptedStyleSheets` (the CSP of the page does not affect them), shown as a
  popover to be above dialogs. It has its own styles, without Tailwind.
- **Storage**: `localStorage` keeps only `format`, validated on read (`isFormat`).
- **Permissions**: `src/manifest.test.ts` enforces the list. `activeTab` gives access only to the tab where the popup
  is opened, and not to frames from other sites.
- **CSP**: `public/manifest.json` only allows the extension's own files. No inline scripts or styles, no `data:` URLs
  (hence `assetsInlineLimit: 0`) and no network.
- **Tests** mock `chrome`, layout and canvas. Check changes to detection by hand on real sites.
- **Body font**: Chrome injects its own unlayered `body` font on extension pages, so ours is set outside `@layer`.
- **Icons**: PNG only, black rounded square with a white border like the other extensions. Chrome does not accept SVG or
  WebP.
- **Design tokens**: same system as `color-picker`, in `src/style.css`. Light/dark follows `prefers-color-scheme`. Use
  the tokens, not hardcoded colors.

## Conventions

- Conventional Commits, in English, lowercase, no body.
- Features go in a `feat/<slug>` branch with a pull request; everything else goes straight to `main`.
- Code, comments and docs in English.
