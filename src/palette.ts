import { type Color, formatColor, type Format } from "./color";
import type { Font } from "./fonts";
import type { Scan } from "./scan";

export interface FontSummary extends Font {
  weights: string[];
  /** Part of the characters of the page, from 0 to 1. */
  share: number;
}
export interface Summary {
  fonts: FontSummary[];
  texts: Color[];
  backgrounds: Color[];
}

type Convert = (css: string) => Color | null;

/** Most used first. The same color can come written in several ways. */
function rankColors(uses: { color: string; amount: number }[], convert: Convert) {
  const colors = new Map<string, { color: Color; amount: number }>();
  for (const use of uses) {
    const color = convert(use.color);
    if (!color || color[3] === 0) continue;
    const key = color.join();
    colors.set(key, { color, amount: (colors.get(key)?.amount ?? 0) + use.amount });
  }
  return [...colors.values()].toSorted((a, b) => b.amount - a.amount).map(({ color }) => color);
}

/** Joins the scans of every frame of the page. */
export function summarize(scans: Scan[], convert: Convert): Summary {
  const texts = scans.flatMap((scan) => scan.texts);
  const total = texts.reduce((sum, { amount }) => sum + amount, 0);
  const fonts = new Map<string, FontSummary>();
  for (const { name, source, weight, amount } of texts) {
    const key = `${source}|${name}`;
    const font = fonts.get(key) ?? { name, source, weights: [], share: 0 };
    if (!font.weights.includes(weight)) font.weights.push(weight);
    font.share += amount / total;
    fonts.set(key, font);
  }
  for (const font of fonts.values()) font.weights.sort((a, b) => Number(a) - Number(b));
  return {
    fonts: [...fonts.values()].toSorted((a, b) => b.share - a.share),
    texts: rankColors(texts, convert),
    backgrounds: rankColors(
      scans.flatMap((scan) => scan.backgrounds),
      convert,
    ),
  };
}

export type Target = "css" | "tailwind";

/** CSS variables for a plain stylesheet or for a Tailwind CSS 4 theme. */
export function toCss({ fonts, texts, backgrounds }: Summary, target: Target, format: Format) {
  // hsv does not exist in CSS
  const print = (color: Color) => formatColor(color, format === "hsv" ? "hex" : format);
  const lines = [
    ...fonts.map(({ name, source }, i) => `--font-${i + 1}: ${source === "generic" ? name : `"${name}"`};`),
    ...texts.map((color, i) => `--color-text-${i + 1}: ${print(color)};`),
    ...backgrounds.map((color, i) => `--color-background-${i + 1}: ${print(color)};`),
  ];
  return `${target === "css" ? ":root" : "@theme"} {\n${lines.map((line) => `  ${line}\n`).join("")}}\n`;
}
