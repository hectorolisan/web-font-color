import { createFontFinder, type Font } from "./fonts";

export interface TextUse extends Font {
  weight: string;
  color: string;
  /** Characters written with it. */
  amount: number;
}
export interface BackgroundUse {
  color: string;
  /** Pixels covered by it. */
  amount: number;
}
export interface Scan {
  texts: TextUse[];
  backgrounds: BackgroundUse[];
}

/** Text the element shows by itself, not through its children. */
export function ownText(element: Element) {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    return (element.value || element.placeholder).trim();
  }
  let text = "";
  for (const node of element.childNodes) if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue;
  return text.trim();
}

function* htmlElements(root: Document | ShadowRoot): Generator<HTMLElement> {
  for (const element of root.querySelectorAll("*")) {
    if (element instanceof HTMLElement) yield element;
    if (element.shadowRoot) yield* htmlElements(element.shadowRoot);
  }
}

function add<T extends { amount: number }>(uses: Map<string, T>, key: string, use: T) {
  const known = uses.get(key);
  if (known) known.amount += use.amount;
  else uses.set(key, use);
}

/** Runs in the page. Colors go as the browser computes them: the popup converts them. */
export function scan(): Scan {
  const findFont = createFontFinder();
  const texts = new Map<string, TextUse>();
  const backgrounds = new Map<string, BackgroundUse>();

  for (const element of htmlElements(document)) {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { backgroundColor, color, fontFamily, fontWeight: weight } = getComputedStyle(element);

    const { width, height } = element.getBoundingClientRect();
    if (width * height > 0) add(backgrounds, backgroundColor, { color: backgroundColor, amount: width * height });

    const { length } = ownText(element);
    if (length) {
      const font = findFont(fontFamily);
      add(texts, [font.name, weight, color].join("|"), { ...font, weight, color, amount: length });
    }
  }
  return { texts: [...texts.values()], backgrounds: [...backgrounds.values()] };
}
