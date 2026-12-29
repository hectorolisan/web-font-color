# Web Font Color

Minimal Chrome and Brave extension to find out the fonts and colors of any website, inspect its texts and copy the palette as CSS or Tailwind.

- **Manifest V3** — only `activeTab` and `scripting`: it reads a page when you open the popup, and nothing leaves the browser.
- **Vite** + **TypeScript** — build, no framework.
- **Tailwind CSS 4** — design tokens, light/dark mode following the system.
- **Fontsource** — self-hosted fonts.
- **Vitest** — unit tests; **Oxlint** + **Prettier** — linting and formatting.
- **pnpm** — package manager.

![cover](./public/cover.webp)

## Features

- **Fonts** — the ones the browser really uses, not the whole `font-family`: where they come from (web, system or generic), their weights and their share of the text.
- **Colors** — text and background, most used first, in Hex, RGB, HSL, HSV or OKLCH. Click to copy.
- **Export** — fonts and colors as CSS variables or as a Tailwind CSS 4 `@theme`.
- **Inspector** — font, weight, size, line height, letter spacing, colors and WCAG contrast (AA/AAA) of the text under the pointer. Click copies its CSS, `Esc` leaves.

> [!NOTE]
> Not read: frames from other sites, closed shadow roots, `::before` and `::after`, and the colors of SVG, borders and gradients. The inspector does not enter frames. Windows shows Arial when a page asks for Helvetica, and it counts as Helvetica.

## Installation

1. Download `web-font-color-vX.Y.Z.zip` from the [latest release](https://github.com/hectorolisan/web-font-color/releases/latest) and unzip it.
2. Open `chrome://extensions` (or `brave://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.

## Project Structure

```
/
├── .github/workflows/
│   ├── ci.yml              # Lint, format, test and build
│   └── release.yml         # Zip + GitHub release on v* tags
├── public/
│   ├── cover.webp
│   ├── icons/              # Extension icons (PNG only)
│   └── manifest.json       # Extension manifest, holds the version
├── src/                    # Each module has its *.test.ts next to it
│   ├── color.ts            # Computed colors → sRGB → Hex, RGB, HSL, HSV and OKLCH
│   ├── contrast.ts         # WCAG contrast
│   ├── fonts.ts            # Font really used from a font-family
│   ├── inspect.ts          # Data of one element
│   ├── main.ts             # Popup entry: fonts, styles and popup
│   ├── overlay.ts          # Inspector drawn over the page
│   ├── page.ts             # Entry of the script injected in the page
│   ├── palette.ts          # Summary of the page and export
│   ├── popup.ts            # Popup
│   ├── scan.ts             # Fonts and colors of the whole page
│   └── style.css           # Tailwind + design tokens
├── index.html              # Popup markup and credits
├── AGENTS.md
├── LICENSE
├── package.json
└── vite.config.ts
```

## Available Scripts

| Command             | Action                                                    |
| :------------------ | :-------------------------------------------------------- |
| `pnpm install`      | Install all dependencies                                  |
| `pnpm dev`          | Serve the popup as a page at `localhost:5173`             |
| `pnpm build`        | Type-check and build the unpacked extension into `./dist` |
| `pnpm lint`         | Run Oxlint                                                |
| `pnpm format`       | Format with Prettier                                      |
| `pnpm format:check` | Check formatting                                          |
| `pnpm test`         | Run Vitest                                                |

> You can also use `npm` or `bun` if you prefer.

## Releasing

Bump `version` in `public/manifest.json`, commit, then push the matching tag (`v1.2.3`). The release workflow fails if they differ.

---

Developed by Héctor Olivares Sánchez.
Inspired by [Font Finder](https://chromewebstore.google.com/detail/font-finder/bhiichidigehdgphoambhjbekalahgha) and [Fontpair](https://chromewebstore.google.com/detail/fontpair/kaofbfeoidjckolmddiafkmaiggonmop).
