import { type Color, formatColor, type Format, isFormat, toColor } from "./color";
import type { Source } from "./fonts";
import { type FontSummary, summarize, type Target, toCss } from "./palette";

const SOURCES: Record<Source, [string, string]> = {
  web: ["Web", "La carga la página"],
  system: ["Sistema", "Instalada en este equipo"],
  generic: ["Genérica", "La elige el navegador"],
};
const share = new Intl.NumberFormat("es", { style: "percent" });

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Missing #${id}`);
  return found;
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

async function scanTab(tabId: number) {
  const target = { tabId, allFrames: true };
  await chrome.scripting.executeScript({ target, files: ["page.js"] });
  const frames = await chrome.scripting.executeScript({ target, func: () => globalThis.webFontColor?.scan() });
  return frames.flatMap(({ result }) => result ?? []);
}

function createCopyButton(className: string, value: string, copy: (text: string) => void) {
  const button = create("button", className);
  button.type = "button";
  button.title = `Copiar ${value}`;
  button.addEventListener("click", () => copy(value));
  return button;
}

function renderFont({ name, source, weights, share: part }: FontSummary, copy: (text: string) => void) {
  const item = create("li", "");
  const button = createCopyButton("row", name, copy);
  const title = create("span", "flex items-center gap-1.5");
  const [label, hint] = SOURCES[source];
  const tag = create("span", "rounded-sm bg-muted px-1 text-[10px] text-muted-foreground", label);
  tag.title = hint;
  title.append(create("span", "min-w-0 truncate text-sm font-medium", name), tag);
  const details = create("span", "font-mono text-[11px] text-muted-foreground", weights.join(" · "));
  const text = create("span", "flex min-w-0 flex-1 flex-col");
  text.append(title, details);
  button.append(
    text,
    create("span", "font-mono text-[11px] text-muted-foreground", part < 0.01 ? "< 1 %" : share.format(part)),
  );
  item.append(button);
  return item;
}

function renderColor(color: Color, format: Format, copy: (text: string) => void) {
  const item = create("li", "");
  const value = formatColor(color, format);
  const button = createCopyButton("row", value, copy);
  const swatch = create("span", "size-5 shrink-0 rounded-md border");
  swatch.style.backgroundColor = formatColor(color, "hex");
  button.append(swatch, create("span", "min-w-0 font-mono text-[11px] wrap-break-word", value));
  item.append(button);
  return item;
}

export async function initPopup() {
  const status = element("status", HTMLElement);
  const results = element("results", HTMLElement);
  const select = element("format", HTMLSelectElement);
  const saved = localStorage.getItem("format");
  if (isFormat(saved)) select.value = saved;
  const format = () => (isFormat(select.value) ? select.value : "hex");

  const copy = async (text: string, message = `Copiado: ${text}`) => {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = message;
    } catch {
      status.textContent = "No se pudo copiar. Inténtalo de nuevo.";
    }
  };

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const tabId = tab?.id;
    if (tabId === undefined) throw new Error("There is no tab");
    const scans = await scanTab(tabId);
    const summary = summarize(scans, (css) => toColor(css, status));
    status.style.color = "";

    const { fonts, texts, backgrounds } = summary;
    const copyValue = (text: string) => void copy(text);
    const render = (color: Color) => renderColor(color, format(), copyValue);
    const renderColors = () => {
      element("texts", HTMLElement).replaceChildren(...texts.map(render));
      element("backgrounds", HTMLElement).replaceChildren(...backgrounds.map(render));
    };
    element("fonts", HTMLElement).replaceChildren(...fonts.map((font) => renderFont(font, copyValue)));
    renderColors();
    select.addEventListener("change", () => {
      localStorage.setItem("format", format());
      renderColors();
    });

    const exportTo = (target: Target, name: string) =>
      element(target, HTMLButtonElement).addEventListener(
        "click",
        () => void copy(toCss(summary, target, format()), `${name} copiado`),
      );
    exportTo("css", "CSS");
    exportTo("tailwind", "Tema de Tailwind");

    const inspect = element("inspect", HTMLButtonElement);
    inspect.disabled = false;
    inspect.addEventListener("click", async () => {
      try {
        await chrome.scripting.executeScript({ target: { tabId }, func: () => globalThis.webFontColor?.inspect() });
        window.close();
      } catch {
        status.textContent = "No se pudo inspeccionar. Recarga la página y prueba de nuevo.";
      }
    });

    const colors = new Set([...texts, ...backgrounds].map((color) => color.join())).size;
    status.textContent = `${fonts.length} ${fonts.length === 1 ? "fuente" : "fuentes"} y ${colors} ${colors === 1 ? "color" : "colores"}`;
    results.hidden = false;
  } catch {
    status.textContent = "El navegador no permite analizar esta página. Abre otra web y prueba de nuevo.";
  }
}
