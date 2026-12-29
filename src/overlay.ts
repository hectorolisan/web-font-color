import { type Color, formatColor } from "./color";
import { createFontFinder } from "./fonts";
import { contrastOf, inspectElement, type Inspection, toDeclarations } from "./inspect";

const STYLES = `
:host {
  all: initial !important;
  color-scheme: inherit !important;
  position: fixed !important;
  inset: 0 !important;
  display: block !important;
  width: 100vw !important;
  height: 100vh !important;
  overflow: hidden !important;
  background: none !important;
  pointer-events: none !important;
  z-index: 2147483647 !important;
}
#probe { display: none; }
#box { position: absolute; box-sizing: border-box; border: 2px solid #12b5ff; border-radius: 2px; background: rgb(18 181 255 / 0.12); }
#card {
  position: absolute; top: 0; left: 0; box-sizing: border-box; width: 264px; padding: 10px 12px;
  border: 1px solid rgb(255 255 255 / 0.15); border-radius: 12px; background: #171717; color: #fafafa;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.35); font: 12px/1.6 system-ui, sans-serif;
}
#name { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 0 12px; margin: 0; }
dt, #hint { color: #a3a3a3; }
dd { margin: 0; text-align: right; font-family: ui-monospace, Consolas, monospace; }
i { display: inline-block; width: 10px; height: 10px; margin-right: 6px; border: 1px solid rgb(255 255 255 / 0.3); border-radius: 3px; vertical-align: -1px; }
#hint { margin-top: 6px; padding-top: 6px; border-top: 1px solid rgb(255 255 255 / 0.1); font-size: 11px; }
`;
const HINT = "Clic: copiar · Esc: salir";

type Row = [label: string, value: string, swatch?: Color];

function rowsOf(inspection: Inspection): Row[] {
  const { background, text } = inspection;
  const rows: Row[] = [];
  if (text) {
    rows.push(["Peso", text.weight], ["Tamaño", text.size], ["Interlineado", text.lineHeight]);
    rows.push(["Espaciado", text.letterSpacing], ["Texto", formatColor(text.color, "hex"), text.color]);
  }
  rows.push(background ? ["Fondo", formatColor(background, "hex"), background] : ["Fondo", "imagen o degradado"]);
  const contrast = contrastOf(inspection);
  if (contrast) rows.push(["Contraste", `${contrast.label} ${contrast.level ?? "insuficiente"}`]);
  return rows;
}

// on the other side of the pointer when there is no room
const fit = (point: number, size: number, limit: number) =>
  Math.max(point + 16 + size > limit ? point - 16 - size : point + 16, 8);

// works on http pages too, where navigator.clipboard does not exist
function copyText(text: string) {
  const onCopy = (event: ClipboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.clipboardData?.setData("text/plain", text);
  };
  window.addEventListener("copy", onCopy, { capture: true, once: true });
  const copied = document.execCommand("copy");
  window.removeEventListener("copy", onCopy, { capture: true });
  return copied;
}

let stop: (() => void) | null = null;

/** Shows the details of the element under the pointer until Esc. */
export function inspect() {
  stop?.();
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLES);
  shadow.adoptedStyleSheets = [sheet];

  const add = (tag: string, id: string, parent: Node = shadow) => {
    const node = document.createElement(tag);
    node.id = id;
    parent.appendChild(node);
    return node;
  };
  const probe = add("div", "probe");
  const box = add("div", "box");
  const card = add("div", "card");
  const name = add("div", "name", card);
  const list = add("dl", "list", card);
  const hint = add("div", "hint", card);
  document.documentElement.append(host);
  // the top layer is the only place above dialogs
  host.popover = "manual";
  host.showPopover();

  const findFont = createFontFinder();
  let current: Element | null = null;
  let inspection: Inspection | null = null;

  const hide = () => {
    current = null;
    inspection = null;
    box.hidden = card.hidden = true;
  };

  const show = (element: Element, x: number, y: number) => {
    current = element;
    inspection = inspectElement(element, x, y, findFont, probe);
    name.textContent = inspection.text?.name ?? `<${element.localName}>`;
    hint.textContent = HINT;
    list.replaceChildren(
      ...rowsOf(inspection).flatMap(([label, value, swatch]) => {
        const term = document.createElement("dt");
        const details = document.createElement("dd");
        term.textContent = label;
        if (swatch) {
          const sample = document.createElement("i");
          sample.style.backgroundColor = formatColor(swatch, "hex");
          details.append(sample);
        }
        details.append(value);
        return [term, details];
      }),
    );
    const { left, top, width, height } = element.getBoundingClientRect();
    Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    box.hidden = card.hidden = false;
  };

  const move = (event: PointerEvent) => {
    const [target] = event.composedPath();
    if (!(target instanceof Element)) return;
    const { clientX: x, clientY: y } = event;
    if (target !== current) show(target, x, y);
    card.style.left = `${fit(x, card.offsetWidth, innerWidth)}px`;
    card.style.top = `${fit(y, card.offsetHeight, innerHeight)}px`;
  };

  const leave = (event: PointerEvent) => {
    if (!event.relatedTarget) hide();
  };

  const block = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== "click" || !inspection) return;
    hint.textContent = copyText(toDeclarations(inspection)) ? "CSS copiado" : "No se pudo copiar";
  };

  const exit = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    stop?.();
  };

  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerout", leave, options);
  window.addEventListener("scroll", hide, options);
  window.addEventListener("keydown", exit, options);
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "auxclick"]) {
    window.addEventListener(type, block, options);
  }
  stop = () => {
    listeners.abort();
    host.remove();
    stop = null;
  };
  hide();
}
