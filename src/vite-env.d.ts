/// <reference types="vite/client" />

declare module "@pdf-lib/fontkit/dist/fontkit.es.js" {
  import type { Font } from "@pdf-lib/fontkit";
  interface Fontkit {
    create(buffer: Uint8Array, postscriptName?: string): Font;
  }
  const fontkit: Fontkit;
  export default fontkit;
}
