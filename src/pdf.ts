export type PdfSlice = {
  jpeg: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
};

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 28;

function textBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

export function buildImagePdf(pages: PdfSlice[]): Uint8Array {
  if (pages.length === 0) throw new Error("empty");
  for (const page of pages) {
    if (page.pixelWidth < 1 || page.pixelHeight < 1 || page.jpeg.length < 4) throw new Error("image");
  }

  const chunks: Uint8Array[] = [];
  let length = 0;
  const push = (data: Uint8Array) => {
    chunks.push(data);
    length += data.length;
  };
  const offsets: number[] = [];
  const startObject = (id: number) => {
    offsets[id] = length;
    push(textBytes(`${id} 0 obj\n`));
  };
  const endObject = () => push(textBytes("\nendobj\n"));

  push(textBytes("%PDF-1.4\n%\u00ff\u00ff\u00ff\u00ff\n"));

  const pageIds = pages.map((_, index) => ({
    page: 3 + index * 3,
    content: 4 + index * 3,
    image: 5 + index * 3,
  }));
  const maxId = pageIds[pageIds.length - 1].image;

  startObject(1);
  push(textBytes("<< /Type /Catalog /Pages 2 0 R >>"));
  endObject();

  startObject(2);
  push(textBytes(`<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id.page} 0 R`).join(" ")}] >>`));
  endObject();

  pages.forEach((page, index) => {
    const id = pageIds[index];
    const contentWidth = PAGE_WIDTH - PAGE_MARGIN * 2;
    const scale = contentWidth / page.pixelWidth;
    const drawWidth = contentWidth;
    const drawHeight = page.pixelHeight * scale;
    const x = PAGE_MARGIN;
    const y = PAGE_HEIGHT - PAGE_MARGIN - drawHeight;
    const content = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm\n/Im0 Do\nQ\n`;
    const contentBytes = textBytes(content);

    startObject(id.page);
    push(
      textBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${id.content} 0 R /Resources << /XObject << /Im0 ${id.image} 0 R >> >> >>`,
      ),
    );
    endObject();

    startObject(id.content);
    push(textBytes(`<< /Length ${contentBytes.length} >>\nstream\n`));
    push(contentBytes);
    push(textBytes("endstream"));
    endObject();

    startObject(id.image);
    push(
      textBytes(
        `<< /Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      ),
    );
    push(page.jpeg);
    push(textBytes("\nendstream"));
    endObject();
  });

  const xrefAt = length;
  let xref = `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= maxId; id += 1) {
    xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  push(textBytes(xref));

  const output = new Uint8Array(length);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  return output;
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
