const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 28;

export type CapturedSlice = {
  jpeg: ArrayBuffer;
  width: number;
  height: number;
  offsetY: number;
  cssWidth: number;
  cssHeight: number;
};

export type CapturedTextRun = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  baseline: number;
  monospace: boolean;
};

export type CaptureResult = {
  slices: CapturedSlice[];
  runs: CapturedTextRun[];
};

let textRuns: CapturedTextRun[] = [];
let recordingText = false;
let captureOrigin: DOMRect | null = null;

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("jpeg"));
          return;
        }
        blob.arrayBuffer().then(resolve, reject);
      },
      "image/jpeg",
      0.92,
    );
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = url;
  });
}

async function canExport(draw: (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void): Promise<boolean> {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const context = canvas.getContext("2d");
  if (!context) return false;
  try {
    draw(context, canvas);
    await canvasToJpeg(canvas);
    return true;
  } catch {
    return false;
  }
}

async function svgImage(svg: SVGSVGElement): Promise<HTMLImageElement | null> {
  const rect = svg.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute("xmlns")) clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(Math.ceil(rect.width)));
  clone.setAttribute("height", String(Math.ceil(rect.height)));
  clone.style.color = getComputedStyle(svg).color;
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = await loadImage(url);
    const safe = await canExport((context, canvas) => {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    });
    return safe ? image : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function roundedPath(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  if (r <= 0) {
    context.rect(x, y, width, height);
    return;
  }
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function paintBox(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, style: CSSStyleDeclaration) {
  if (width < 1 || height < 1) return;
  const radius = parseFloat(style.borderTopLeftRadius) || 0;
  roundedPath(context, x, y, width, height, radius);
  const background = style.backgroundColor;
  if (background && background !== "transparent" && background !== "rgba(0, 0, 0, 0)") {
    context.fillStyle = background;
    context.fill();
  }
  const border = parseFloat(style.borderTopWidth) || 0;
  if (border > 0 && style.borderTopStyle !== "none" && style.borderTopStyle !== "hidden") {
    context.lineWidth = border;
    context.strokeStyle = style.borderTopColor;
    roundedPath(context, x + border / 2, y + border / 2, Math.max(0, width - border), Math.max(0, height - border), Math.max(0, radius - border / 2));
    context.stroke();
  }
}

function canvasFont(style: CSSStyleDeclaration): string {
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}

function clippedAway(element: Element, x: number, y: number, width: number, height: number, origin: DOMRect): boolean {
  let current: Element | null = element;
  while (current) {
    if (current === document.body || current === document.documentElement) {
      current = current.parentElement;
      continue;
    }
    const style = getComputedStyle(current);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      const rect = current.getBoundingClientRect();
      const left = rect.left - origin.left;
      const top = rect.top - origin.top;
      const right = left + rect.width;
      const bottom = top + rect.height;
      const overlaps = x < right && x + width > left && y < bottom && y + height > top;
      if (!overlaps) return true;
    }
    current = current.parentElement;
  }
  return false;
}

function rememberText(
  context: CanvasRenderingContext2D,
  element: Element,
  text: string,
  x: number,
  y: number,
  height: number,
  style: CSSStyleDeclaration,
  monospace: boolean,
) {
  if (!recordingText || !captureOrigin || !text.trim()) return;
  const fontSize = Number.parseFloat(style.fontSize);
  if (!Number.isFinite(fontSize) || fontSize <= 0) return;
  const metrics = context.measureText(text);
  const width = metrics.width;
  if (!Number.isFinite(width) || width <= 0) return;
  const boxHeight = height > 0 ? height : fontSize;
  if (clippedAway(element, x, y, width, boxHeight, captureOrigin)) return;
  const alphabetic = metrics.alphabeticBaseline;
  const shift = Number.isFinite(alphabetic) && alphabetic !== 0 ? -alphabetic : fontSize * 0.8;
  textRuns.push({
    text,
    x,
    y,
    width,
    height: boxHeight,
    fontSize,
    baseline: y + shift,
    monospace,
  });
}

function insideClosedDetails(element: Element): boolean {
  for (let current: Element | null = element; current; current = current.parentElement) {
    if (!(current instanceof HTMLDetailsElement) || current.open) continue;
    if (element === current) return false;
    let summary: Element | null = null;
    for (const child of current.children) {
      if (child.localName === "summary") {
        summary = child;
        break;
      }
    }
    if (summary && (element === summary || summary.contains(element))) return false;
    return true;
  }
  return false;
}

function paintPreformatted(context: CanvasRenderingContext2D, node: Text, origin: DOMRect, style: CSSStyleDeclaration) {
  const raw = node.textContent ?? "";
  const tab = " ".repeat(Math.max(1, Number.parseInt(style.tabSize, 10) || 4));
  const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.6 || 20;
  const parent = node.parentElement;
  const parentRect = parent?.getBoundingClientRect();
  const fallbackX = parentRect ? parentRect.left - origin.left + (Number.parseFloat(style.paddingLeft) || 0) : 0;
  context.font = canvasFont(style);
  context.fillStyle = style.color;
  context.textBaseline = "top";
  context.textAlign = "left";
  let offset = 0;
  let lastY: number | null = null;
  let lastX = fallbackX;
  for (const line of raw.split("\n")) {
    const start = Math.min(offset, node.length);
    const end = Math.min(start + line.length, node.length);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    const rect = range.getClientRects()[0];
    let y = 0;
    let x = lastX;
    if (rect && rect.height > 0) {
      y = rect.top - origin.top;
      x = rect.left - origin.left;
    } else if (lastY != null) {
      y = lastY + lineHeight;
    } else {
      offset += line.length + 1;
      continue;
    }
    const drawn = line.replace(/\t/g, tab);
    if (drawn && parent) {
      context.fillText(drawn, x, y);
      rememberText(context, parent, drawn, x, y, lineHeight, style, true);
    }
    lastY = y;
    lastX = x;
    offset += line.length + 1;
  }
}

function paintText(context: CanvasRenderingContext2D, node: Text, origin: DOMRect) {
  const parent = node.parentElement;
  if (!parent) return;
  const style = getComputedStyle(parent);
  if (style.display === "none" || style.visibility === "hidden" || insideClosedDetails(parent)) return;
  if (style.whiteSpace.startsWith("pre")) {
    paintPreformatted(context, node, origin, style);
    return;
  }
  const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!text) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rects = [...range.getClientRects()].filter((rect, index, list) => {
    if (rect.width <= 0 || rect.height <= 0) return false;
    const previous = list[index - 1];
    return !previous || Math.abs(previous.top - rect.top) > 1;
  });
  if (rects.length === 0) return;
  context.font = canvasFont(style);
  context.fillStyle = style.color;
  context.textBaseline = "top";
  context.textAlign = "left";
  if (rects.length === 1) {
    const x = rects[0].left - origin.left;
    const y = rects[0].top - origin.top;
    context.fillText(text, x, y);
    rememberText(context, parent, text, x, y, rects[0].height, style, false);
    return;
  }
  let rest = text;
  rects.forEach((rect, index) => {
    if (!rest) return;
    if (index === rects.length - 1) {
      const drawn = rest.trimStart();
      const x = rect.left - origin.left;
      const y = rect.top - origin.top;
      context.fillText(drawn, x, y);
      rememberText(context, parent, drawn, x, y, rect.height, style, false);
      rest = "";
      return;
    }
    let low = 0;
    let high = rest.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (context.measureText(rest.slice(0, mid)).width <= rect.width + 2) low = mid;
      else high = mid - 1;
    }
    let cut = low || 1;
    const space = rest.lastIndexOf(" ", cut);
    if (space > 0) cut = space;
    const drawn = rest.slice(0, cut).trimEnd();
    const x = rect.left - origin.left;
    const y = rect.top - origin.top;
    context.fillText(drawn, x, y);
    rememberText(context, parent, drawn, x, y, rect.height, style, false);
    rest = rest.slice(cut).trimStart();
  });
}

function paintNode(
  context: CanvasRenderingContext2D,
  node: Node,
  origin: DOMRect,
  images: Map<Element, HTMLImageElement>,
) {
  if (node.nodeType === Node.TEXT_NODE) {
    paintText(context, node as Text, origin);
    return;
  }
  if (!(node instanceof HTMLElement) && !(node instanceof SVGElement)) return;
  if (node instanceof HTMLElement) {
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden" || insideClosedDetails(node)) return;
    const opacity = Number(style.opacity);
    const rect = node.getBoundingClientRect();
    context.save();
    if (Number.isFinite(opacity) && opacity < 1) context.globalAlpha *= opacity;
    paintBox(context, rect.left - origin.left, rect.top - origin.top, rect.width, rect.height, style);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      context.beginPath();
      context.rect(rect.left - origin.left, rect.top - origin.top, rect.width, rect.height);
      context.clip();
    }
    if (node instanceof HTMLImageElement) {
      const src = node.currentSrc || node.src;
      if (src.startsWith("data:") || src.startsWith("blob:")) {
        context.drawImage(node, rect.left - origin.left, rect.top - origin.top, rect.width, rect.height);
      }
    }
    for (const child of node.childNodes) paintNode(context, child, origin, images);
    context.restore();
    return;
  }
  const image = images.get(node);
  const rect = node.getBoundingClientRect();
  if (image && rect.width > 0 && rect.height > 0) {
    context.drawImage(image, rect.left - origin.left, rect.top - origin.top, rect.width, rect.height);
  }
}

export async function capturePreview(): Promise<CaptureResult> {
  const root = document.getElementById("root");
  if (!root || root.childElementCount === 0) throw new Error("empty");
  if (document.fonts?.ready) await document.fonts.ready;
  textRuns = [];
  recordingText = false;

  const origin = root.getBoundingClientRect();
  const width = Math.ceil(Math.max(root.scrollWidth, origin.width, document.documentElement.scrollWidth, 1));
  const height = Math.ceil(
    Math.max(root.scrollHeight, origin.height, document.documentElement.scrollHeight, document.body.scrollHeight, 1),
  );
  const bodyStyle = getComputedStyle(document.body);
  const background = bodyStyle.backgroundColor && bodyStyle.backgroundColor !== "rgba(0, 0, 0, 0)" ? bodyStyle.backgroundColor : "#ffffff";
  const images = new Map<Element, HTMLImageElement>();
  for (const svg of root.querySelectorAll("svg")) {
    const image = await svgImage(svg);
    if (image) images.set(svg, image);
  }

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const contentWidth = PAGE_WIDTH - PAGE_MARGIN * 2;
  const contentHeight = PAGE_HEIGHT - PAGE_MARGIN * 2;
  const sliceCss = Math.max(1, Math.floor((width * contentHeight) / contentWidth));
  const slices: CapturedSlice[] = [];

  for (let offsetY = 0; offsetY < height; offsetY += sliceCss) {
    const sliceHeight = Math.min(sliceCss, height - offsetY);
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(sliceHeight * ratio));
    if (pixelWidth > 16384 || pixelHeight > 16384) throw new Error("large");
    const canvas = document.createElement("canvas");
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.setTransform(ratio, 0, 0, ratio, 0, -offsetY * ratio);
    context.fillStyle = background;
    context.fillRect(0, offsetY, width, sliceHeight);
    captureOrigin = origin;
    recordingText = slices.length === 0;
    paintNode(context, root, origin, images);
    recordingText = false;
    const jpeg = await canvasToJpeg(canvas);
    slices.push({ jpeg, width: pixelWidth, height: pixelHeight, offsetY, cssWidth: width, cssHeight: sliceHeight });
  }

  const runs = textRuns;
  textRuns = [];
  captureOrigin = null;
  return { slices, runs };
}
