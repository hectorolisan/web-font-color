// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import html from "../index.html?raw";
import { initPopup } from "./popup";
import type { Scan } from "./scan";

const query = vi.fn<() => Promise<{ id?: number }[]>>();
const executeScript = vi.fn<(injection: { files?: string[] }) => Promise<{ result?: Scan }[]>>();
const writeText = vi.fn<(text: string) => Promise<void>>();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const labels = (id: string) => [...$(id).querySelectorAll("button")].map((button) => button.textContent);

const SCAN: Scan = {
  texts: [
    { name: "Inter", source: "web", weight: "700", color: "rgb(255, 0, 0)", amount: 1 },
    { name: "Inter", source: "web", weight: "400", color: "rgb(0, 0, 0)", amount: 2 },
    { name: "<img src=x>", source: "system", weight: "400", color: "rgb(0, 0, 0)", amount: 1 },
  ],
  backgrounds: [{ color: "rgb(0, 0, 0)", amount: 1 }],
};

beforeEach(() => {
  localStorage.clear();
  query.mockReset().mockResolvedValue([{ id: 7 }]);
  executeScript.mockReset().mockImplementation(async ({ files }) => (files ? [{}] : [{ result: SCAN }, {}]));
  writeText.mockReset().mockResolvedValue();
  vi.stubGlobal("chrome", { tabs: { query }, scripting: { executeScript } });
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  document.documentElement.innerHTML = html;
});

it("shows fonts and colors, and never what the page sends as markup", async () => {
  await initPopup();
  expect($("status").textContent).toBe("2 fuentes y 2 colores");
  expect($("results").hidden).toBe(false);
  expect($("fonts").textContent).toContain("InterWeb400 · 70075");
  expect($("fonts").textContent).toContain("<img src=x>Sistema");
  expect($("fonts").querySelector("img")).toBeNull();
  expect(labels("texts")).toEqual(["#000000", "#ff0000"]);
  expect(labels("backgrounds")).toEqual(["#000000"]);
});

it("changes the format of the colors and remembers it", async () => {
  await initPopup();
  $<HTMLSelectElement>("format").value = "rgb";
  $("format").dispatchEvent(new Event("change"));
  expect(labels("texts")).toEqual(["rgb(0, 0, 0)", "rgb(255, 0, 0)"]);
  document.documentElement.innerHTML = html;
  await initPopup();
  expect(labels("backgrounds")).toEqual(["rgb(0, 0, 0)"]);
});

it("copies values and exports", async () => {
  await initPopup();
  $("texts").querySelector("button")!.click();
  await vi.waitFor(() => expect($("status").textContent).toBe("Copiado: #000000"));
  $("tailwind").click();
  await vi.waitFor(() => expect($("status").textContent).toBe("Tema de Tailwind copiado"));
  expect(writeText.mock.calls.map(([text]) => text.split("\n")[0])).toEqual(["#000000", "@theme {"]);

  writeText.mockRejectedValueOnce(new Error("denied"));
  $("css").click();
  await vi.waitFor(() => expect($("status").textContent).toContain("No se pudo copiar"));
});

it("starts the inspector and closes", async () => {
  const close = vi.spyOn(window, "close").mockReturnValue();
  await initPopup();
  executeScript.mockRejectedValueOnce(new Error("The tab was closed"));
  $("inspect").click();
  await vi.waitFor(() => expect($("status").textContent).toContain("No se pudo inspeccionar"));
  expect(close).not.toHaveBeenCalled();
  $("inspect").click();
  await vi.waitFor(() => expect(close).toHaveBeenCalled());
  expect(executeScript).toHaveBeenLastCalledWith(expect.objectContaining({ target: { tabId: 7 } }));
});

it("explains pages it cannot read", async () => {
  executeScript.mockRejectedValue(new Error("Cannot access"));
  await initPopup();
  expect($("status").textContent).toContain("no permite analizar");
  expect($("results").hidden).toBe(true);
  expect($<HTMLButtonElement>("inspect").disabled).toBe(true);
});
