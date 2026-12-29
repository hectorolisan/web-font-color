export const FORMATS = ["hex", "rgb", "hsl", "hsv", "oklch"] as const;
export type Format = (typeof FORMATS)[number];

/** Red, green and blue from 0 to 255, alpha from 0 to 1. */
export type Color = [number, number, number, number];
type Triple = [number, number, number];

export const isFormat = (value: unknown): value is Format => FORMATS.some((format) => format === value);

const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
// 359.9 rounds to 360, which is the same hue as 0
const degrees = (value: number, digits = 0) => round((value + 360) % 360, digits) % 360;
const percent = (value: number, digits = 0) => `${round(value * 100, digits)}%`;

function parse(css: string): Color | null {
  const [, name, body = ""] = /^(rgba?|color)\((?:srgb )?(.*)\)$/.exec(css) ?? [];
  const parts = body.match(/none|-?[\d.]+(?:e[+-]?\d+)?/g);
  if (!name || !parts || parts.length < 3) return null;
  // "none" counts as 0
  const [r = 0, g = 0, b = 0, a = 1] = parts.map((part) => Number(part) || 0);
  const scale = name === "color" ? 255 : 1;
  const channel = (value: number) => Math.round(clamp(value * scale, 255));
  return [channel(r), channel(g), channel(b), round(clamp(a, 1), 3)];
}

/** Any computed color as sRGB. The browser converts the modern ones (oklch, lab, p3) through `probe`. */
export function toColor(css: string, probe: HTMLElement): Color | null {
  if (css.startsWith("rgb")) return parse(css);
  probe.style.color = "";
  probe.style.color = `color(from ${css} srgb r g b / alpha)`;
  return probe.style.color ? parse(getComputedStyle(probe).color) : null;
}

function hueMaxMin([red, green, blue]: Color): Triple {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return [0, max, min];
  const sector = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [sector * 60, max, min];
}

function toHsl(color: Color) {
  const [hue, max, min] = hueMaxMin(color);
  const lightness = (max + min) / 2;
  const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1));
  return [degrees(hue), percent(saturation), percent(lightness)];
}

function toHsv(color: Color) {
  const [hue, max, min] = hueMaxMin(color);
  return [degrees(hue), percent(max === 0 ? 0 : (max - min) / max), percent(max)];
}

export const toLinear = (channel: number) => {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

// matrices from https://bottosson.github.io/posts/oklab/
function toOklch(color: Color) {
  const [r, g, b] = [toLinear(color[0]), toLinear(color[1]), toLinear(color[2])];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = round(Math.hypot(a, bb), 3);
  // hue of a gray is only rounding noise
  const hue = chroma === 0 ? 0 : degrees((Math.atan2(bb, a) * 180) / Math.PI, 1);
  return `${percent(lightness, 1)} ${chroma} ${hue}`;
}

const hexByte = (value: number) => Math.round(value).toString(16).padStart(2, "0");

const list = (name: string, values: (number | string)[], alpha: number) =>
  alpha < 1 ? `${name}a(${[...values, alpha].join(", ")})` : `${name}(${values.join(", ")})`;

const formatters: Record<Format, (color: Color) => string> = {
  hex: ([r, g, b, a]) => `#${[r, g, b].map(hexByte).join("")}${a < 1 ? hexByte(a * 255) : ""}`,
  rgb: ([r, g, b, a]) => list("rgb", [r, g, b], a),
  hsl: (color) => list("hsl", toHsl(color), color[3]),
  hsv: (color) => list("hsv", toHsv(color), color[3]),
  oklch: (color) => `oklch(${toOklch(color)}${color[3] < 1 ? ` / ${color[3]}` : ""})`,
};

export const formatColor = (color: Color, format: Format) => formatters[format](color);
