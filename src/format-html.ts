const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

function readTagEnd(source: string, start: number): number {
  let quote: '"' | "'" | null = null;
  for (let index = start + 1; index < source.length; index += 1) {
    const character = source[index];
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
  return source.length;
}

function tagName(tag: string): { name: string; closing: boolean; selfClosing: boolean } {
  const match = /^<\s*(\/)?\s*([a-zA-Z][\w:-]*)/.exec(tag);
  return {
    name: match?.[2]?.toLowerCase() ?? "",
    closing: Boolean(match?.[1]),
    selfClosing: /\/\s*>$/.test(tag),
  };
}

function readJsonString(source: string, start: number): { pieces: string[]; end: number } {
  if (source[start] !== '"') throw new Error("string");
  let index = start + 1;
  let piece = "";
  const pieces: string[] = [];
  while (index < source.length) {
    const character = source[index];
    if (character === "\\") {
      const next = source[index + 1];
      if (next === undefined) throw new Error("escape");
      if (next === "n") {
        piece += "\\n";
        pieces.push(piece);
        piece = "";
        index += 2;
        continue;
      }
      piece += character + next;
      index += 2;
      continue;
    }
    if (character === '"') {
      if (piece.length > 0 || pieces.length === 0) pieces.push(piece);
      return { pieces, end: index + 1 };
    }
    piece += character;
    index += 1;
  }
  throw new Error("unterminated");
}

function emitString(pieces: string[], indent: string): string {
  return pieces
    .map((piece, index) => {
      const literal = `"${piece}"`;
      return index === 0 ? literal : `\n${indent}+ ${literal}`;
    })
    .join("");
}

function prettyJson(input: string): string {
  let index = 0;
  let depth = 0;
  const pad = () => "  ".repeat(depth);

  function skip() {
    while (index < input.length && /\s/.test(input[index])) index += 1;
  }

  function parseValue(): string {
    skip();
    const character = input[index];
    if (character === '"') return parseString();
    if (character === "{") return parseObject();
    if (character === "[") return parseArray();
    const literal = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|^true|^false|^null/.exec(input.slice(index));
    if (!literal) throw new Error("value");
    index += literal[0].length;
    return literal[0];
  }

  function parseString(): string {
    const read = readJsonString(input, index);
    index = read.end;
    return emitString(read.pieces, pad());
  }

  function parseObject(): string {
    index += 1;
    skip();
    if (input[index] === "}") {
      index += 1;
      return "{}";
    }
    depth += 1;
    const items: string[] = [];
    while (index < input.length) {
      skip();
      const key = readJsonString(input, index);
      index = key.end;
      const keyText = `"${key.pieces.join("")}"`;
      skip();
      if (input[index] !== ":") throw new Error("colon");
      index += 1;
      const value = parseValue();
      items.push(`${pad()}${keyText}: ${value}`);
      skip();
      if (input[index] === ",") {
        index += 1;
        continue;
      }
      if (input[index] === "}") {
        index += 1;
        break;
      }
      throw new Error("object");
    }
    depth -= 1;
    return `{\n${items.join(",\n")}\n${pad()}}`;
  }

  function parseArray(): string {
    index += 1;
    skip();
    if (input[index] === "]") {
      index += 1;
      return "[]";
    }
    depth += 1;
    const items: string[] = [];
    while (index < input.length) {
      const value = parseValue();
      items.push(`${pad()}${value}`);
      skip();
      if (input[index] === ",") {
        index += 1;
        continue;
      }
      if (input[index] === "]") {
        index += 1;
        break;
      }
      throw new Error("array");
    }
    depth -= 1;
    return `[\n${items.join(",\n")}\n${pad()}]`;
  }

  const result = parseValue();
  skip();
  if (index !== input.length) throw new Error("trailing");
  return result;
}

function formatSnapshot(source: string): string | null {
  const match = /^window\.__CANVAS_SNAPSHOT__\s*=\s*/.exec(source);
  if (!match || !source.slice(match[0].length).trimStart().startsWith("{")) return null;
  const json = source.slice(match[0].length).replace(/;\s*$/, "");
  try {
    return `window.__CANVAS_SNAPSHOT__ = ${prettyJson(json)};`;
  } catch {
    return null;
  }
}

function formatScript(body: string): string {
  const trimmed = body.replace(/^\n/, "").replace(/\n$/, "");
  return formatSnapshot(trimmed) ?? trimmed;
}

function formatBlock(body: string): string {
  return body.replace(/^\n/, "").replace(/\n$/, "");
}

export function formatHtmlSource(html: string): string {
  const lines: string[] = [];
  let indent = 0;
  let index = 0;
  const pad = () => "  ".repeat(indent);

  while (index < html.length) {
    if (html.startsWith("<!--", index)) {
      const end = html.indexOf("-->", index);
      const chunk = end === -1 ? html.slice(index) : html.slice(index, end + 3);
      const text = chunk.trim();
      if (text) lines.push(pad() + text);
      index += chunk.length;
      continue;
    }
    if (/^<!doctype\b/i.test(html.slice(index))) {
      const end = html.indexOf(">", index);
      const chunk = end === -1 ? html.slice(index) : html.slice(index, end + 1);
      lines.push(pad() + chunk.trim());
      index += chunk.length;
      continue;
    }
    if (html[index] === "<") {
      const end = readTagEnd(html, index);
      const tag = html.slice(index, end);
      const info = tagName(tag);
      if ((info.name === "script" || info.name === "style") && !info.closing && !info.selfClosing && tag.endsWith(">")) {
        const closer = info.name === "script" ? /<\/script\s*>/i : /<\/style\s*>/i;
        const rest = html.slice(end);
        const found = closer.exec(rest);
        const body = found ? rest.slice(0, found.index) : rest;
        const close = found ? found[0] : "";
        lines.push(pad() + tag.trim());
        indent += 1;
        const inner = info.name === "script" ? formatScript(body) : formatBlock(body);
        for (const line of inner.split("\n")) lines.push(line.length ? pad() + line : "");
        indent -= 1;
        if (close) lines.push(pad() + close.trim());
        index = end + (found ? found.index + found[0].length : rest.length);
        continue;
      }
      if (info.closing) indent = Math.max(0, indent - 1);
      lines.push(pad() + tag.trim());
      if (!info.closing && !info.selfClosing && tag.endsWith(">") && !VOID_TAGS.has(info.name)) indent += 1;
      index = end;
      continue;
    }
    const next = html.indexOf("<", index);
    const chunk = next === -1 ? html.slice(index) : html.slice(index, next);
    const text = chunk.trim();
    if (text) lines.push(pad() + text);
    index += chunk.length;
  }

  return lines.join("\n");
}
