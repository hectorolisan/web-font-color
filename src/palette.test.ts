import { expect, it } from "vitest";
import type { Color } from "./color";
import { summarize, toCss } from "./palette";
import type { Scan, TextUse } from "./scan";

const COLORS: Record<string, Color> = {
  black: [0, 0, 0, 1],
  "also black": [0, 0, 0, 1],
  red: [255, 0, 0, 1],
  clear: [0, 0, 0, 0],
};
const convert = (css: string) => COLORS[css] ?? null;
const text = (name: string, weight: string, color: string, amount: number): TextUse => ({
  name,
  source: name === "serif" ? "generic" : "web",
  weight,
  color,
  amount,
});
const page: Scan = {
  texts: [text("Inter", "700", "red", 30), text("Inter", "400", "black", 20), text("serif", "400", "also black", 25)],
  backgrounds: [
    { color: "clear", amount: 999 },
    { color: "broken", amount: 999 },
    { color: "red", amount: 5 },
  ],
};
const frame: Scan = { texts: [text("Inter", "400", "black", 25)], backgrounds: [{ color: "black", amount: 50 }] };

it("joins frames, repeated colors and weights, most used first", () => {
  expect(summarize([page, frame], convert)).toEqual({
    fonts: [
      { name: "Inter", source: "web", weights: ["400", "700"], share: 0.75 },
      { name: "serif", source: "generic", weights: ["400"], share: 0.25 },
    ],
    texts: [COLORS.black, COLORS.red],
    backgrounds: [COLORS.black, COLORS.red],
  });
});

it("handles pages without text", () => {
  expect(summarize([{ texts: [], backgrounds: [] }], convert)).toEqual({ fonts: [], texts: [], backgrounds: [] });
});

it("exports CSS variables and a Tailwind theme", () => {
  const summary = summarize([page], convert);
  expect(toCss(summary, "css", "hex")).toBe(`:root {
  --font-1: "Inter";
  --font-2: serif;
  --color-text-1: #000000;
  --color-text-2: #ff0000;
  --color-background-1: #ff0000;
}
`);
  expect(toCss(summary, "tailwind", "oklch")).toMatch(/^@theme \{\n[^]*--color-text-1: oklch\(0% 0 0\);/);
  expect(toCss(summary, "css", "hsv")).toContain("--color-text-2: #ff0000;");
});
