type Mode = "text" | "comment" | "script" | "style";

function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (character) => {
    if (character === "&") return "&amp;";
    if (character === "<") return "&lt;";
    return "&gt;";
  });
}

function span(kind: string, value: string): string {
  if (!value) return "";
  return `<span class="tok-${kind}">${escapeHtml(value)}</span>`;
}

function highlightTag(tag: string): string {
  const parts = tag.match(/<\/?|[a-zA-Z][\w:-]*|"[^"]*"|'[^']*'|=|\/?>|\s+|./g);
  if (!parts) return span("punct", tag);
  let expectName = false;
  let expectValue = false;
  let out = "";
  for (const part of parts) {
    if (part.startsWith("<")) {
      out += span("punct", part);
      expectName = true;
      continue;
    }
    if (part === ">" || part === "/>") {
      out += span("punct", part);
      continue;
    }
    if (part === "=") {
      out += span("punct", part);
      expectValue = true;
      continue;
    }
    if (/^\s+$/.test(part)) {
      out += escapeHtml(part);
      continue;
    }
    if (part.startsWith('"') || part.startsWith("'")) {
      out += span("string", part);
      expectValue = false;
      continue;
    }
    if (expectName) {
      out += span("name", part);
      expectName = false;
      continue;
    }
    if (expectValue) {
      out += span("string", part);
      expectValue = false;
      continue;
    }
    out += span("attr", part);
  }
  return out;
}

function readTagEnd(line: string, start: number): number {
  let quote: '"' | "'" | null = null;
  for (let index = start + 1; index < line.length; index += 1) {
    const character = line[index];
    if (quote) {
      if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (character === ">") return index + 1;
  }
  return line.length;
}

function tagInfo(tag: string): { name: string; closing: boolean; selfClosing: boolean; complete: boolean } {
  const match = /^<\s*(\/)?\s*([a-zA-Z][\w:-]*)/.exec(tag);
  return {
    name: match?.[2]?.toLowerCase() ?? "",
    closing: Boolean(match?.[1]),
    selfClosing: /\/\s*>$/.test(tag),
    complete: tag.endsWith(">"),
  };
}

function colorLine(line: string, mode: Mode): { html: string; mode: Mode } {
  let index = 0;
  let html = "";
  while (index < line.length) {
    if (mode === "comment") {
      const end = line.indexOf("-->", index);
      if (end === -1) {
        html += span("comment", line.slice(index));
        return { html, mode };
      }
      html += span("comment", line.slice(index, end + 3));
      index = end + 3;
      mode = "text";
      continue;
    }
    if (mode === "script" || mode === "style") {
      const closer = mode === "script" ? /<\/script\s*>/i : /<\/style\s*>/i;
      const rest = line.slice(index);
      const found = closer.exec(rest);
      if (!found) {
        html += span("code", rest);
        return { html, mode };
      }
      html += span("code", rest.slice(0, found.index));
      html += highlightTag(found[0]);
      index += found.index + found[0].length;
      mode = "text";
      continue;
    }
    if (line.startsWith("<!--", index)) {
      mode = "comment";
      continue;
    }
    if (/^<!doctype\b/i.test(line.slice(index))) {
      const end = line.indexOf(">", index);
      const chunk = end === -1 ? line.slice(index) : line.slice(index, end + 1);
      html += span("doctype", chunk);
      index += chunk.length;
      if (end === -1) return { html, mode };
      continue;
    }
    if (line[index] === "<") {
      const end = readTagEnd(line, index);
      const chunk = line.slice(index, end);
      html += highlightTag(chunk);
      const info = tagInfo(chunk);
      if (info.complete && !info.closing && !info.selfClosing) {
        if (info.name === "script") mode = "script";
        else if (info.name === "style") mode = "style";
      }
      index = end;
      continue;
    }
    const next = line.indexOf("<", index);
    const chunk = next === -1 ? line.slice(index) : line.slice(index, next);
    html += escapeHtml(chunk);
    index += chunk.length;
  }
  return { html, mode };
}

export function highlightHtml(source: string): string {
  const lines = source.split("\n");
  let mode: Mode = "text";
  const items: string[] = [];
  for (const line of lines) {
    const colored = colorLine(line, mode);
    mode = colored.mode;
    items.push(`<li><code>${colored.html}</code></li>`);
  }
  return `<ol>${items.join("")}</ol>`;
}
