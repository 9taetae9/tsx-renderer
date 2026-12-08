export type Locale = "en" | "ko";

const STORAGE_KEY = "canvas-renderer:locale";

export function readLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ko") return stored;
  } catch {
    /* storage can be blocked */
  }
  return "en";
}

export function writeLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* storage can be blocked */
  }
}

export type Copy = {
  pageTitle: string;
  pageDescription: string;
  title: string;
  subtitle: string;
  guide: string;
  openSample: string;
  chooseFile: string;
  saveHtml: string;
  saveHtmlReady: string;
  saveHtmlNeedCanvas: string;
  reset: string;
  resetReady: string;
  resetNeedCanvas: string;
  currentFile: (name: string) => string;
  previewError: string;
  compileError: string;
  runtimeError: string;
  preparing: string;
  drop: string;
  close: string;
  iframeTitle: string;
  bootError: string;
  wrongType: (name: string) => string;
  runtimeFallback: string;
  guideTitle: string;
  guideHeading: string;
  guideLead: string;
  steps: { title: string; body: string }[];
  acceptedTitle: string;
  accepted: string[];
  privacyTitle: string;
  privacy: string[];
  actionAgent: (id: string) => string;
  actionFile: (path: string) => string;
  actionChat: (prompt?: string) => string;
  actionOther: string;
};

const en: Copy = {
  pageTitle: "Canvas renderer — preview .canvas.tsx in the browser",
  pageDescription:
    "Preview .canvas.tsx and .tsx files in the browser. Files are not uploaded, and you can save an interactive HTML file.",
  title: "Canvas renderer",
  subtitle: "Preview a .canvas.tsx file in this browser. The file is not uploaded.",
  guide: "Guide",
  openSample: "Open sample",
  chooseFile: "Choose file",
  saveHtml: "Save HTML",
  saveHtmlReady: "Save an HTML file that stays interactive",
  saveHtmlNeedCanvas: "Open a canvas before saving",
  reset: "Reset",
  resetReady: "Clear the open canvas so you can attach another file",
  resetNeedCanvas: "No canvas is open",
  currentFile: (name) => `Current file: ${name}. Opening another file replaces this canvas.`,
  previewError: "Preview error",
  compileError: "Compile error",
  runtimeError: "Runtime error",
  preparing: "Preparing the preview",
  drop: "Drop a file to replace the current canvas",
  close: "Close",
  iframeTitle: "Canvas preview",
  bootError: "Could not load the preview runtime.",
  wrongType: (name) => `${name}\nOnly .canvas.tsx and .tsx files can be opened.`,
  runtimeFallback: "Runtime error",
  guideTitle: "Guide",
  guideHeading: "Preview a canvas file in the browser",
  guideLead:
    "Drop a .canvas.tsx or .tsx file and it renders on this page. The file contents are not sent to a server.",
  steps: [
    {
      title: "1. Open a file",
      body: "Drop a file on this page, or press Choose file. Press Open sample to see an example first.",
    },
    {
      title: "2. Preview",
      body: "Buttons, tables, and charts run in this browser. Scroll inside the preview when the canvas is long.",
    },
    {
      title: "3. Save HTML",
      body: "After a canvas is open, press Save HTML. The downloaded file keeps working when you open it in a browser later.",
    },
  ],
  acceptedTitle: "Files you can open",
  accepted: [
    "A canvas built with cursor/canvas components.",
    "A component that uses react hooks such as useState. It needs export default, or a component named App.",
  ],
  privacyTitle: "The file stays in this browser",
  privacy: [
    "The file you choose stays on this device. It is not stored on a server.",
    "Values a canvas saves are kept in this browser, under that file name.",
    "Save HTML downloads a file to your computer. A file you already downloaded does not change when this site is updated.",
  ],
  actionAgent: (id) => `The canvas requested an action: open agent (${id})`,
  actionFile: (path) => `The canvas requested an action: open file (${path})`,
  actionChat: (prompt) => `The canvas requested an action: new chat${prompt ? ` — ${prompt}` : ""}`,
  actionOther: "The canvas requested an action.",
};

const ko: Copy = {
  pageTitle: "캔버스 렌더러 — 브라우저에서 .canvas.tsx 미리보기",
  pageDescription:
    ".canvas.tsx와 .tsx 파일을 브라우저에서 미리봅니다. 파일은 서버로 전송되지 않고, 클릭이 되는 HTML로 저장할 수 있습니다.",
  title: "캔버스 렌더러",
  subtitle: ".canvas.tsx 파일을 서버로 보내지 않고 이 브라우저에서 그립니다.",
  guide: "사용 안내",
  openSample: "샘플 열기",
  chooseFile: "파일 선택",
  saveHtml: "HTML 저장",
  saveHtmlReady: "클릭이 되는 HTML 파일로 저장합니다",
  saveHtmlNeedCanvas: "캔버스를 연 뒤 저장할 수 있습니다",
  reset: "새로고침",
  resetReady: "열린 캔버스를 지우고 다른 파일을 첨부할 수 있습니다",
  resetNeedCanvas: "열린 캔버스가 없습니다",
  currentFile: (name) => `현재 파일 ${name}. 새 파일을 열면 이 캔버스가 바뀝니다.`,
  previewError: "미리보기 오류",
  compileError: "컴파일 오류",
  runtimeError: "런타임 오류",
  preparing: "미리보기를 준비하는 중",
  drop: "파일을 놓으면 현재 캔버스가 바뀝니다",
  close: "닫기",
  iframeTitle: "캔버스 미리보기",
  bootError: "미리보기 런타임을 불러오지 못했습니다.",
  wrongType: (name) => `${name}\n.canvas.tsx 또는 .tsx 파일만 열 수 있습니다.`,
  runtimeFallback: "런타임 오류",
  guideTitle: "사용 안내",
  guideHeading: "브라우저에서 캔버스 파일을 미리봅니다",
  guideLead:
    ".canvas.tsx 또는 .tsx 파일을 놓으면 이 화면 안에서 바로 그려집니다. 파일 내용은 서버로 전송되지 않습니다.",
  steps: [
    {
      title: "1. 파일 열기",
      body: "파일을 이 화면에 놓거나 파일 선택을 누릅니다. 처음이면 샘플 열기로 예시를 볼 수 있습니다.",
    },
    {
      title: "2. 미리보기",
      body: "버튼, 표, 차트가 이 브라우저에서 동작합니다. 화면이 길면 미리보기 안에서 스크롤합니다.",
    },
    {
      title: "3. HTML 저장",
      body: "캔버스가 열린 뒤 HTML 저장을 누르면 클릭이 되는 HTML 파일이 받아집니다. 그 파일은 나중에 브라우저로 열어도 버튼이 동작합니다.",
    },
  ],
  acceptedTitle: "받을 수 있는 파일",
  accepted: [
    "cursor/canvas의 컴포넌트로 만든 캔버스.",
    "react의 useState 같은 훅을 쓰는 컴포넌트. 그릴 컴포넌트는 export default이거나 이름이 App이어야 합니다.",
  ],
  privacyTitle: "파일은 이 브라우저 안에만 있습니다",
  privacy: [
    "선택한 파일은 변환과 렌더링이 끝난 뒤에도 이 기기에 남고, 서버에 저장되지 않습니다.",
    "캔버스가 이 브라우저에 남긴 상태 값은 파일 이름별로 이 브라우저의 저장소에만 기록됩니다.",
    "HTML 저장은 내 컴퓨터로 파일을 받는 동작입니다. 이미 받은 HTML은 이 사이트를 고쳐도 바뀌지 않습니다.",
  ],
  actionAgent: (id) => `캔버스가 동작을 요청했습니다: 에이전트 열기 (${id})`,
  actionFile: (path) => `캔버스가 동작을 요청했습니다: 파일 열기 (${path})`,
  actionChat: (prompt) => `캔버스가 동작을 요청했습니다: 새 채팅${prompt ? ` — ${prompt}` : ""}`,
  actionOther: "캔버스가 동작을 요청했습니다.",
};

export const copy: Record<Locale, Copy> = { en, ko };

export function compileText(locale: Locale) {
  if (locale === "ko") {
    return {
      empty: "파일이 비어 있습니다.",
      parse: "모듈 구문을 분석하지 못했습니다.",
      dynamic: "동적 import는 사용할 수 없습니다.",
      deniedImport: (name: string) =>
        `허용되지 않는 import입니다: "${name}". cursor/canvas, react, react-dom/server만 가져올 수 있습니다.`,
      noDefault:
        "기본 내보내기(default export)가 없습니다. export default를 두거나, 화면에 그릴 컴포넌트 이름을 App으로 두세요.",
      badModule: "허용되지 않는 모듈입니다: ",
      badModuleTail: ". cursor/canvas, react, react-dom/server만 가져올 수 있습니다.",
      missingExportPrefix: 'cursor/canvas에 "',
      missingExportSuffix: '" 내보내기가 없습니다.',
    };
  }
  return {
    empty: "The file is empty.",
    parse: "Could not parse the module.",
    dynamic: "Dynamic import is not allowed.",
    deniedImport: (name: string) =>
      `Import "${name}" is not allowed. Only cursor/canvas, react, and react-dom/server can be imported.`,
    noDefault: "This file has no default export. Add export default, or name the component App.",
    badModule: "Disallowed module: ",
    badModuleTail: ". Only cursor/canvas, react, and react-dom/server can be imported.",
    missingExportPrefix: 'cursor/canvas has no export "',
    missingExportSuffix: '".',
  };
}
