import { type Color, formatColor, toColor } from "./color";
import { blend, contrastLevel, contrastRatio } from "./contrast";
import type { Font } from "./fonts";
import { ownText } from "./scan";

export interface Inspection {
  /** Null when there is an image or a gradient behind, so there is no single color. */
  background: Color | null;
  text: (Font & { weight: string; size: string; lineHeight: string; letterSpacing: string; color: Color }) | null;
}

const MEDIA = "img, picture, video, canvas, iframe, embed, object, svg, svg *";

/**
 * Color behind a point of `element`, joining every translucent layer.
 * shortcut: ignores `opacity`, filters and blend modes, compare pixels of a capture if they ever matter.
 */
export function backgroundAt(element: Element, x: number, y: number, probe: HTMLElement): Color | null {
  const root = element.getRootNode() as Document | ShadowRoot;
  const stack = root.elementsFromPoint(x, y);
  // the background of body covers the whole page, even where body does not reach
  const layers = new Set([...stack.slice(Math.max(stack.indexOf(element), 0)), document.body]);
  const colors: Color[] = [];
  for (const layer of layers) {
    const { backgroundColor, backgroundImage } = getComputedStyle(layer);
    if (backgroundImage !== "none" || layer.matches(MEDIA)) return null;
    const color = toColor(backgroundColor, probe);
    if (color && color[3] > 0) colors.push(color);
    if (color?.[3] === 1) break;
  }
  probe.style.backgroundColor = "Canvas";
  const canvas = toColor(getComputedStyle(probe).backgroundColor, probe) ?? [255, 255, 255, 1];
  return colors.reduceRight((below, color) => blend(color, below), canvas);
}

export function inspectElement(
  element: Element,
  x: number,
  y: number,
  findFont: (stack: string) => Font,
  probe: HTMLElement,
): Inspection {
  const background = backgroundAt(element, x, y, probe);
  const style = getComputedStyle(element);
  const color = toColor(style.color, probe);
  if (!color || !ownText(element)) return { background, text: null };
  const { fontWeight: weight, fontSize: size, lineHeight, letterSpacing } = style;
  return { background, text: { ...findFont(style.fontFamily), weight, size, lineHeight, letterSpacing, color } };
}

export function contrastOf({ background, text }: Inspection) {
  if (!background || !text) return null;
  const ratio = contrastRatio(blend(text.color, background), background);
  // rounded down: 4.499 does not pass AA and must not read as 4.5
  const label = `${(Math.floor(ratio * 100) / 100).toLocaleString("es")}:1`;
  return { label, level: contrastLevel(ratio, parseFloat(text.size), Number(text.weight)) };
}

export function toDeclarations({ background, text }: Inspection) {
  const lines: string[] = [];
  if (text) {
    lines.push(
      `font-family: ${text.source === "generic" ? text.name : `"${text.name}"`};`,
      `font-size: ${text.size};`,
      `font-weight: ${text.weight};`,
      `line-height: ${text.lineHeight};`,
      `letter-spacing: ${text.letterSpacing};`,
      `color: ${formatColor(text.color, "hex")};`,
    );
  }
  if (background) lines.push(`background-color: ${formatColor(background, "hex")};`);
  return lines.join("\n");
}
