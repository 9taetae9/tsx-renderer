import { init, parse } from "es-module-lexer";
import { transform } from "sucrase";

export class CompileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CompileError";
  }
}

const ALLOWED_MODULES = new Set([
  "cursor/canvas",
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom/server",
]);

let lexerReady: Promise<void> | null = null;

function declaresApp(code: string): boolean {
  return /(?:^|[^\w$])function\s+App\s*\(/.test(code) || /(?:^|[^\w$])(?:const|let|var)\s+App\s*=/.test(code);
}

function ensureLexer(): Promise<void> {
  lexerReady ??= init;
  return lexerReady;
}

function formatTransformError(error: unknown, filename: string): CompileError {
  if (error instanceof CompileError) return error;
  const loc = (error as { loc?: { line?: number; column?: number } }).loc;
  const raw = error instanceof Error ? error.message : String(error);
  const cleaned = raw.replace(/^Error transforming [^:]+:\s*/, "");
  if (loc?.line != null) {
    const column = loc.column != null ? `:${loc.column}` : "";
    return new CompileError(`${filename}:${loc.line}${column}\n${cleaned}`);
  }
  return new CompileError(`${filename}\n${cleaned}`);
}

export async function compileCanvas(source: string, filename: string): Promise<string> {
  const stripped = source.replace(/^\uFEFF/, "");
  if (stripped.trim().length === 0) {
    throw new CompileError(`${filename}\n파일이 비어 있습니다.`);
  }

  let javascript: string;
  try {
    javascript = transform(stripped, {
      transforms: ["typescript", "jsx"],
      jsxRuntime: "classic",
      production: true,
      filePath: filename,
    }).code;
  } catch (error) {
    throw formatTransformError(error, filename);
  }

  await ensureLexer();
  let imports: ReturnType<typeof parse>[0];
  let exports: ReturnType<typeof parse>[1];
  try {
    [imports, exports] = parse(javascript, filename);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CompileError(`${filename}\n모듈 구문을 분석하지 못했습니다.\n${message}`);
  }

  for (const item of imports) {
    if (item.d >= 0 || item.n == null) {
      throw new CompileError(`${filename}\n동적 import는 사용할 수 없습니다.`);
    }
    if (!ALLOWED_MODULES.has(item.n)) {
      throw new CompileError(
        `${filename}\n허용되지 않는 import입니다: "${item.n}". cursor/canvas, react, react-dom/server만 가져올 수 있습니다.`,
      );
    }
  }
  if (!exports.some((item) => item.n === "default") && !declaresApp(javascript)) {
    throw new CompileError(
      `${filename}\n기본 내보내기(default export)가 없습니다. export default를 두거나, 화면에 그릴 컴포넌트 이름을 App으로 두세요.`,
    );
  }

  let commonjs: string;
  try {
    commonjs = transform(javascript, {
      transforms: ["imports"],
      filePath: filename,
    }).code;
  } catch (error) {
    throw formatTransformError(error, filename);
  }

  const sourceName = filename.replace(/[\r\n*]/g, " ").trim() || "canvas.tsx";
  const body = `"use strict";
const exports = {};
const module = { exports };
function jsx(type, props, key) {
  const next = props == null ? {} : Object.assign({}, props);
  if (key !== undefined) next.key = key;
  return React.createElement(type, next);
}
const jsxRuntime = { Fragment: React.Fragment, jsx: jsx, jsxs: jsx, jsxDEV: jsx, __esModule: true };
function require(id) {
  if (id === "react") {
    return new Proxy(React, {
      get(target, prop, receiver) {
        if (prop === "__esModule") return true;
        if (prop === "default") return target;
        return Reflect.get(target, prop, receiver);
      },
    });
  }
  if (id === "react/jsx-runtime" || id === "react/jsx-dev-runtime") return jsxRuntime;
  if (id === "react-dom/server") {
    return {
      renderToStaticMarkup: function () {
        return "";
      },
    };
  }
  if (id !== "cursor/canvas") {
    throw new Error("허용되지 않는 모듈입니다: " + JSON.stringify(String(id)) + ". cursor/canvas, react, react-dom/server만 가져올 수 있습니다.");
  }
  return new Proxy(sdk, {
    get(target, prop, receiver) {
      if (prop === "__esModule") return true;
      if (typeof prop === "symbol") return Reflect.get(target, prop, receiver);
      if (Object.prototype.hasOwnProperty.call(target, prop)) return target[prop];
      throw new Error('cursor/canvas에 "' + String(prop) + '" 내보내기가 없습니다.');
    },
    has(target, prop) {
      return prop === "__esModule" || prop in target;
    }
  });
}
${commonjs}
const __canvas_default = module.exports.default != null
  ? module.exports.default
  : (typeof App === "function" ? App : null);
if (__canvas_default == null) {
  throw new Error("기본 내보내기(default export)가 없습니다. export default를 두거나, 화면에 그릴 컴포넌트 이름을 App으로 두세요.");
}
return __canvas_default;
//# sourceURL=${sourceName}
`;

  try {
    // Parse only. The canvas runs later, inside the sandbox.
    new Function("React", "sdk", body);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CompileError(`${filename}\n${message}`);
  }
  return body;
}
