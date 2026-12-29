export type Source = "web" | "system" | "generic";
export interface Font {
  name: string;
  source: Source;
}

// without ui-serif, ui-monospace and the like: Chrome skips them
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|math|emoji|system-ui)$/i;
const SAMPLE = "mmmmmmmmmmlli10WQ@&";

/** Names of a computed `font-family`, without quotes. Escapes stay as they are. */
export function splitFamilies(stack: string) {
  return [...stack.matchAll(/"((?:\\.|[^"\\])*)"|[^\s,"][^,]*/g)].map(([whole, quoted]) => quoted ?? whole.trim());
}

/** Finds the font that the browser really uses from each `font-family`: the first one available. */
export function createFontFinder() {
  const context = document.createElement("canvas").getContext("2d");
  const web = new Map<string, boolean>();
  for (const { family, status } of document.fonts) {
    const name = (splitFamilies(family)[0] ?? "").toLowerCase();
    web.set(name, web.get(name) || status === "loaded");
  }

  const width = (font: string) => {
    if (!context) return 0;
    context.font = `72px ${font}`;
    return context.measureText(SAMPLE).width;
  };
  // an installed font changes the width of at least one of the two fallbacks
  const isInstalled = (name: string) =>
    ["monospace", "serif"].some((fallback) => width(`"${name}", ${fallback}`) !== width(fallback));

  const sources = new Map<string, Source | null>();
  const sourceOf = (name: string) => {
    let source = sources.get(name);
    if (source === undefined) {
      const loaded = web.get(name.toLowerCase());
      if (GENERIC.test(name)) source = "generic";
      else if (loaded !== undefined) source = loaded ? "web" : null;
      else source = isInstalled(name) ? "system" : null;
      sources.set(name, source);
    }
    return source;
  };

  const found = new Map<string, Font>();
  return (stack: string): Font => {
    let font = found.get(stack);
    if (!font) {
      const names = splitFamilies(stack);
      // with none available the browser uses its default font, a serif unless the user changes it
      const name = names.find((candidate) => sourceOf(candidate) !== null) ?? "serif";
      font = { name, source: sourceOf(name) ?? "generic" };
      found.set(stack, font);
    }
    return font;
  };
}
