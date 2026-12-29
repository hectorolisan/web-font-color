// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import type { Font } from "./fonts";
import { backgroundAt, contrastOf, inspectElement, type Inspection, toDeclarations } from "./inspect";

const probe = document.createElement("i");
const findFont = (): Font => ({ name: "Inter", source: "web" });
const $ = (id: string) => document.getElementById(id)!;
const inspect = (id: string) => inspectElement($(id), 0, 0, findFont, probe);

beforeEach(() => {
  document.body.removeAttribute("style");
  document.body.innerHTML = `
    <div id="black" style="background-color: rgb(0, 0, 0)"></div>
    <div id="photo" style="background-image: linear-gradient(red, blue)"></div>
    <p id="text" style="color: rgb(255, 255, 255); font-size: 16px; font-weight: 400">Hola</p>
    <img id="image" />`;
  setStack("text", "black");
});

function setStack(...ids: string[]) {
  document.elementsFromPoint = () => [...ids.map($), document.body, document.documentElement];
}

it("uses the first opaque color behind the element, ignoring what is above it", () => {
  setStack("photo", "text", "black", "photo");
  expect(backgroundAt($("text"), 0, 0, probe)).toEqual([0, 0, 0, 1]);
});

it("joins translucent layers with the background of the page", () => {
  setStack("text");
  $("text").style.backgroundColor = "rgba(0, 0, 0, 0.5)";
  document.body.style.backgroundColor = "rgb(200, 100, 0)";
  expect(backgroundAt($("text"), 0, 0, probe)).toEqual([100, 50, 0, 1]);
});

it("gives no color over images and gradients", () => {
  for (const behind of ["photo", "image"]) {
    setStack("text", behind, "black");
    const inspection = inspect("text");
    expect(inspection.background).toBeNull();
    expect(contrastOf(inspection)).toBeNull();
    expect(toDeclarations(inspection)).not.toContain("background");
  }
});

it("reads the text and its contrast", () => {
  const inspection = inspect("text");
  expect(inspection.text).toMatchObject({ name: "Inter", weight: "400", size: "16px", color: [255, 255, 255, 1] });
  expect(contrastOf(inspection)).toEqual({ label: "21:1", level: "AAA" });
  expect(toDeclarations(inspection)).toMatch(/^font-family: "Inter";\nfont-size: 16px;[^]*background-color: #000000;$/);
});

it("shows only the background of elements without text", () => {
  setStack("black");
  expect(toDeclarations(inspect("black"))).toBe("background-color: #000000;");
});

it("never rounds a failing contrast up", () => {
  // 4.478:1
  const text = { ...findFont(), weight: "400", size: "16px", lineHeight: "normal", letterSpacing: "normal" };
  const inspection: Inspection = {
    background: [255, 255, 255, 1],
    text: { ...text, color: [119, 119, 119, 1] },
  };
  expect(contrastOf(inspection)).toEqual({ label: "4,47:1", level: null });
});
