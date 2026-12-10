import fontkit from "@pdf-lib/fontkit/dist/fontkit.es.js";
import type { Font } from "@pdf-lib/fontkit";
import { PDFDocument, setCharacterSqueeze, setTextRenderingMode, TextRenderingMode, type PDFFont, type PDFPage } from "pdf-lib";

export type PdfSlice = {
  jpeg: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
  offsetY: number;
  cssWidth: number;
  cssHeight: number;
};

export type PdfTextRun = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  baseline: number;
  monospace: boolean;
};

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 28;

type FontBytes = {
  text: Uint8Array;
  mono: Uint8Array;
};

let fontBytes: Promise<FontBytes> | null = null;

function fontUrl(file: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}fonts/${file}`;
}

async function readFont(file: string): Promise<Uint8Array> {
  const response = await fetch(fontUrl(file));
  if (!response.ok) throw new Error("font");
  return new Uint8Array(await response.arrayBuffer());
}

function loadFonts(): Promise<FontBytes> {
  if (!fontBytes) {
    fontBytes = Promise.all([readFont("IBMPlexSansKR-Regular.ttf"), readFont("IBMPlexMono-Regular.ttf")])
      .then(([text, mono]) => ({ text, mono }))
      .catch((error: unknown) => {
        fontBytes = null;
        throw error;
      });
  }
  return fontBytes;
}

function supports(font: Font, text: string): boolean {
  for (const char of text) {
    if (char === " " || char === "\t") continue;
    const glyph = font.glyphForCodePoint(char.codePointAt(0) ?? 0);
    if (!glyph || glyph.id === 0) return false;
  }
  return true;
}

function drawable(font: Font, text: string): string {
  let result = "";
  for (const char of text) {
    if (char === "\u0000" || char === "\n" || char === "\r" || char === "\f" || char === "\v") continue;
    const glyph = font.glyphForCodePoint(char.codePointAt(0) ?? 0);
    if (!glyph || glyph.id === 0) continue;
    result += char;
  }
  return result;
}

function drawRun(page: PDFPage, run: PdfTextRun, drawn: string, font: PDFFont, scale: number, offsetY: number) {
  const size = Math.max(1, run.fontSize * scale);
  const natural = font.widthOfTextAtSize(drawn, size);
  const target = run.width * scale;
  let squeeze = 100;
  if (natural > 1 && target > 1) {
    const next = (target / natural) * 100;
    if (Number.isFinite(next)) squeeze = Math.min(400, Math.max(25, next));
  }
  const x = PAGE_MARGIN + run.x * scale;
  const y = PAGE_HEIGHT - PAGE_MARGIN - (run.baseline - offsetY) * scale;
  page.pushOperators(setTextRenderingMode(TextRenderingMode.Invisible), setCharacterSqueeze(squeeze));
  page.drawText(drawn, { font, size, x, y });
}

export async function buildImagePdf(pages: PdfSlice[], runs: PdfTextRun[] = [], fonts?: FontBytes): Promise<Uint8Array> {
  if (pages.length === 0) throw new Error("empty");
  for (const page of pages) {
    if (page.pixelWidth < 1 || page.pixelHeight < 1 || page.jpeg.length < 4 || page.cssWidth < 1 || page.cssHeight < 1) {
      throw new Error("image");
    }
  }

  const bytes = fonts ?? (await loadFonts());
  const textFace = fontkit.create(bytes.text);
  const monoFace = fontkit.create(bytes.mono);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const textFont = await pdf.embedFont(bytes.text, { subset: true, features: { liga: false, calt: false } });
  const monoFont = await pdf.embedFont(bytes.mono, { subset: true, features: { liga: false, calt: false } });
  const contentWidth = PAGE_WIDTH - PAGE_MARGIN * 2;

  for (const slice of pages) {
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const scale = contentWidth / slice.cssWidth;
    const drawHeight = slice.cssHeight * scale;
    const image = await pdf.embedJpg(slice.jpeg);
    page.drawImage(image, {
      x: PAGE_MARGIN,
      y: PAGE_HEIGHT - PAGE_MARGIN - drawHeight,
      width: contentWidth,
      height: drawHeight,
    });

    const placed = runs
      .filter((run) => {
        const mid = run.y + run.height / 2;
        const end = slice.offsetY + slice.cssHeight;
        return mid >= slice.offsetY && mid < end;
      })
      .sort((a, b) => a.baseline - b.baseline || a.x - b.x);

    for (const run of placed) {
      const face = run.monospace && supports(monoFace, run.text) ? monoFace : textFace;
      const font = face === monoFace ? monoFont : textFont;
      const drawn = drawable(face, run.text);
      if (!drawn.trim()) continue;
      try {
        drawRun(page, run, drawn, font, scale, slice.offsetY);
      } catch {
        continue;
      }
    }
  }

  return pdf.save();
}

export function downloadPdfFile(filename: string, bytes: Uint8Array) {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
