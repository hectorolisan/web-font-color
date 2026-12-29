// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { type Color, formatColor, FORMATS, isFormat, toColor } from "./color";

const all = (color: Color) => FORMATS.map((format) => formatColor(color, format));

it("formats opaque and translucent colors", () => {
  expect(all([102, 51, 153, 1])).toEqual([
    "#663399",
    "rgb(102, 51, 153)",
    "hsl(270, 50%, 40%)",
    "hsv(270, 67%, 60%)",
    "oklch(44% 0.16 303.4)",
  ]);
  expect(all([255, 0, 0, 0.5])).toEqual([
    "#ff000080",
    "rgba(255, 0, 0, 0.5)",
    "hsla(0, 100%, 50%, 0.5)",
    "hsva(0, 100%, 100%, 0.5)",
    "oklch(62.8% 0.258 29.2 / 0.5)",
  ]);
});

it("gives grays no hue", () => {
  expect(all([0, 0, 0, 1]).slice(2)).toEqual(["hsl(0, 0%, 0%)", "hsv(0, 0%, 0%)", "oklch(0% 0 0)"]);
  expect(formatColor([255, 255, 255, 1], "oklch")).toBe("oklch(100% 0 0)");
});

it("reads the legacy colors of computed styles", () => {
  const probe = document.createElement("i");
  expect(toColor("rgb(1, 2, 3)", probe)).toEqual([1, 2, 3, 1]);
  expect(toColor("rgba(1, 2, 3, 0.25)", probe)).toEqual([1, 2, 3, 0.25]);
  expect(toColor("rgba(0, 0, 0, 0)", probe)).toEqual([0, 0, 0, 0]);
});

it("reads modern colors as the browser converts them", () => {
  const style = { color: "" };
  const probe = { style } as HTMLElement;
  const computed = vi.spyOn(window, "getComputedStyle");
  const convert = (color: string) => {
    computed.mockReturnValueOnce({ color } as CSSStyleDeclaration);
    return toColor("oklch(0.5 0.1 200)", probe);
  };
  expect(convert("color(srgb 1 0.5 0)")).toEqual([255, 128, 0, 1]);
  expect(convert("color(srgb 1.2 -0.1 1e-7 / 0.5)")).toEqual([255, 0, 0, 0.5]);
  expect(convert("color(srgb none 0 1)")).toEqual([0, 0, 255, 1]);
  expect(convert("nonsense")).toBeNull();
  expect(style.color).toBe("color(from oklch(0.5 0.1 200) srgb r g b / alpha)");
});

it("recognizes the stored formats", () => {
  expect(isFormat("oklch")).toBe(true);
  expect(isFormat("cmyk")).toBe(false);
});
