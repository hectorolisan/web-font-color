// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import * as fonts from "./fonts";
import { ownText, scan } from "./scan";

beforeEach(() => {
  vi.spyOn(fonts, "createFontFinder").mockReturnValue((stack) => ({ name: stack, source: "system" }));
  Element.prototype.checkVisibility = function () {
    return !this.closest("[hidden]");
  };
  Element.prototype.getBoundingClientRect = () => ({ width: 10, height: 2 }) as DOMRect;
});

it("adds up the characters of each font and color, and the area of each background", () => {
  document.body.innerHTML = `
    <p style="font-family: Arial; font-weight: 700; color: rgb(1, 2, 3)">Hola <b>x</b></p>
    <p style="font-family: Arial; font-weight: 700; color: rgb(1, 2, 3)">Adiós</p>
    <div style="background-color: rgb(9, 9, 9)"></div><div style="background-color: rgb(9, 9, 9)"></div>
    <p hidden style="font-family: Hidden; background-color: rgb(7, 7, 7)">No</p>`;
  const { texts, backgrounds } = scan();
  expect(texts[0]).toEqual({ name: "Arial", source: "system", weight: "700", color: "rgb(1, 2, 3)", amount: 9 });
  expect(texts.map(({ name }) => name)).not.toContain("Hidden");
  expect(backgrounds).toContainEqual({ color: "rgb(9, 9, 9)", amount: 40 });
  expect(backgrounds.map(({ color }) => color)).not.toContain("rgb(7, 7, 7)");
});

it("looks inside open shadow roots", () => {
  document.body.innerHTML = "<div></div>";
  const root = document.querySelector("div")!.attachShadow({ mode: "open" });
  root.innerHTML = `<span style="font-family: Shadow">Hola</span>`;
  expect(scan().texts.map(({ name }) => name)).toEqual(["Shadow"]);
});

it("counts what form fields show", () => {
  document.body.innerHTML = `<input placeholder="Buscar" /><input value="abc" placeholder="Buscar" />`;
  expect([...document.querySelectorAll("input")].map(ownText)).toEqual(["Buscar", "abc"]);
});
