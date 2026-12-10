export const CANVAS_DOCUMENT_STYLE = `
  html, body { margin: 0; height: 100%; }
  body {
    overflow: auto;
    font-family: "Noto Sans KR", "Apple SD Gothic Neo", ui-sans-serif, system-ui, sans-serif;
  }
  #root { min-height: 100%; padding: 16px 20px 24px; box-sizing: border-box; }
  *, *::before, *::after { box-sizing: border-box; }
  button, input, select, textarea { font-family: inherit; }
`;

function downloadBase(filename: string): string {
  const trimmed = filename.trim() || "canvas.tsx";
  return trimmed.replace(/\.tsx$/i, "") || "canvas";
}

export function htmlDownloadName(filename: string): string {
  return `${downloadBase(filename)}.html`;
}

export function pdfDownloadName(filename: string): string {
  return `${downloadBase(filename)}.pdf`;
}

function escapeText(value: string): string {
  return value.replace(/[&<>"]/g, (character) => {
    if (character === "&") return "&amp;";
    if (character === "<") return "&lt;";
    if (character === ">") return "&gt;";
    return "&quot;";
  });
}

export function buildInteractiveHtml(options: {
  boot: string;
  code: string;
  filename: string;
  themeKind: string;
  locale?: string;
  state: Record<string, unknown>;
}): string {
  const language = options.locale === "ko" ? "ko" : "en";
  const snapshot = JSON.stringify({
    type: "render",
    code: options.code,
    filename: options.filename,
    themeKind: options.themeKind,
    locale: language,
    state: options.state,
    generation: 1,
  }).replace(/</g, "\\u003c");
  const boot = options.boot.replace(/<\/script/gi, "<\\/script");
  const title = escapeText(options.filename.trim() || "canvas");
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>${CANVAS_DOCUMENT_STYLE}</style>
</head>
<body>
<div id="root"></div>
<script>window.__CANVAS_SNAPSHOT__=${snapshot};</script>
<script>${boot}</script>
</body>
</html>
`;
}

export function downloadHtmlFile(filename: string, html: string) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
