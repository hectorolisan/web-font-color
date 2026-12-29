import { scan } from "./scan";

const api = { scan };

declare global {
  // only var declares a property of globalThis
  var webFontColor: typeof api | undefined;
}

// lives in the isolated world of the extension: the page cannot see it
globalThis.webFontColor ??= api;
