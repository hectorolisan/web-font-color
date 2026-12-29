import { type Color, toLinear } from "./color";

/** Color seen when `top` is painted over `bottom`, which is opaque. */
export function blend(top: Color, bottom: Color): Color {
  const mix = (i: 0 | 1 | 2) => top[i] * top[3] + bottom[i] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
}

const luminance = ([r, g, b]: Color) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

/** WCAG 2 contrast between two opaque colors, from 1 to 21. */
export function contrastRatio(a: Color, b: Color) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type Level = "AAA" | "AA" | null;

/** Large text, from 24px or 18.66px in bold, asks for less contrast. */
export function contrastLevel(ratio: number, fontSize: number, fontWeight: number): Level {
  const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
  if (ratio >= (isLarge ? 4.5 : 7)) return "AAA";
  return ratio >= (isLarge ? 3 : 4.5) ? "AA" : null;
}
