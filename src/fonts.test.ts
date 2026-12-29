// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createFontFinder, splitFamilies } from "./fonts";

const setFonts = (...fonts: [string, string][]) =>
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: new Set(fonts.map(([family, status]) => ({ family, status }))),
  });

beforeEach(() => {
  setFonts();
  const context = {
    font: "",
    // only Arial is installed
    measureText: () => ({ width: context.font.includes("Arial") ? 10 : context.font.endsWith("serif") ? 20 : 30 }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as null);
});

afterEach(() => vi.restoreAllMocks());

it("splits font stacks, commas in quotes included", () => {
  expect(splitFamilies('"Open Sans", Arial, "A, B", sans-serif')).toEqual(["Open Sans", "Arial", "A, B", "sans-serif"]);
});

it("finds loaded web fonts, whatever the case and quotes", () => {
  setFonts(['"Open Sans"', "unloaded"], ['"Open Sans"', "loaded"]);
  expect(createFontFinder()('"open sans", Arial')).toEqual({ name: "open sans", source: "web" });
});

it("skips web fonts that did not load and fonts that are not installed", () => {
  setFonts(["Inter", "error"]);
  expect(createFontFinder()("Inter, Missing, Arial, sans-serif")).toEqual({ name: "Arial", source: "system" });
});

it("ends in the generic family, or in the default one", () => {
  const find = createFontFinder();
  expect(find("ui-sans-serif, Missing, sans-serif")).toEqual({ name: "sans-serif", source: "generic" });
  expect(find("Missing")).toEqual({ name: "serif", source: "generic" });
});
