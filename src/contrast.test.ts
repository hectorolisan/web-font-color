import { expect, it } from "vitest";
import type { Color } from "./color";
import { blend, contrastLevel, contrastRatio } from "./contrast";

const BLACK: Color = [0, 0, 0, 1];
const WHITE: Color = [255, 255, 255, 1];

it("measures contrast like WCAG", () => {
  expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21);
  expect(contrastRatio(WHITE, WHITE)).toBe(1);
  // #767676 is the lightest gray that passes AA on white
  expect(contrastRatio([118, 118, 118, 1], WHITE)).toBeCloseTo(4.54, 2);
});

it("asks for less contrast in large text", () => {
  expect([7, 6.99, 4.5, 4.49].map((ratio) => contrastLevel(ratio, 16, 400))).toEqual(["AAA", "AA", "AA", null]);
  expect([4.5, 3, 2.99].map((ratio) => contrastLevel(ratio, 24, 400))).toEqual(["AAA", "AA", null]);
  expect(contrastLevel(3, 18.66, 700)).toBe("AA");
  expect(contrastLevel(3, 18.66, 600)).toBeNull();
});

it("blends translucent colors", () => {
  expect(blend([0, 0, 0, 0.5], WHITE)).toEqual([127.5, 127.5, 127.5, 1]);
});
