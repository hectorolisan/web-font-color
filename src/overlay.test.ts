// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as fonts from "./fonts";
import { inspect } from "./overlay";

const attachShadow = Element.prototype.attachShadow;
const execCommand = vi.fn<() => boolean>();
let shadow: ShadowRoot;
const $ = (id: string) => shadow.getElementById(id)!;
const fire = (type: string, target: EventTarget = document.querySelector("button")!, init: EventInit = {}) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...init });
  target.dispatchEvent(event);
  return event;
};
const press = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true }));

beforeEach(() => {
  vi.spyOn(fonts, "createFontFinder").mockReturnValue(() => ({ name: "Inter", source: "web" }));
  Element.prototype.attachShadow = function (init) {
    expect(init.mode).toBe("closed");
    return (shadow = attachShadow.call(this, init));
  };
  CSSStyleSheet.prototype.replaceSync = () => {};
  HTMLElement.prototype.showPopover = () => {};
  document.execCommand = execCommand.mockReset().mockReturnValue(true);
  document.body.innerHTML = `<button style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255)">Hola</button>`;
  document.elementsFromPoint = () => [document.querySelector("button")!];
  inspect();
});

afterEach(() => press("Escape"));

it("shows the element under the pointer and hides on scroll", () => {
  expect($("card").hidden).toBe(true);
  fire("pointermove");
  expect($("card").hidden).toBe(false);
  expect($("name").textContent).toBe("Inter");
  expect($("list").textContent).toContain("Texto#000000Fondo#ffffffContraste21:1 AAA");
  fire("scroll", window);
  expect($("card").hidden).toBe(true);
});

it("copies on click without activating the page", () => {
  const onClick = vi.fn<() => void>();
  document.querySelector("button")!.addEventListener("click", onClick);
  fire("pointermove");
  expect(fire("click").defaultPrevented).toBe(true);
  expect(onClick).not.toHaveBeenCalled();
  expect(execCommand).toHaveBeenCalledWith("copy");
  expect($("hint").textContent).toBe("CSS copiado");
});

it("leaves nothing behind on Esc, and never runs twice", () => {
  inspect();
  expect(document.documentElement.querySelectorAll(":scope > div")).toHaveLength(1);
  press("Escape");
  expect(document.documentElement.querySelector(":scope > div")).toBeNull();
  expect(fire("click").defaultPrevented).toBe(false);
});
