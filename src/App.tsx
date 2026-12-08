import { useEffect, useRef, useState } from "react";
import { compileCanvas } from "./compile";
import { buildInteractiveHtml, CANVAS_DOCUMENT_STYLE, downloadHtmlFile, htmlDownloadName } from "./export-html";
import { GuideBody } from "./guide";
import sampleSource from "./sample.canvas.tsx?raw";

type Frame = {
  key: number;
  code: string;
  filename: string;
};

type CanvasAction = {
  type?: string;
  agentId?: string;
  path?: string;
  userPrompt?: string;
};

function storageKey(filename: string) {
  return `canvas-renderer:v1:${filename}`;
}

function readState(filename: string): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(storageKey(filename));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    /* ignore unreadable state */
  }
  return {};
}

function writeState(filename: string, key: string, value: unknown) {
  const next = readState(filename);
  next[key] = value;
  localStorage.setItem(storageKey(filename), JSON.stringify(next));
}

function formatAction(action: CanvasAction): string {
  if (action.type === "openAgent") return `캔버스가 동작을 요청했습니다: 에이전트 열기 (${action.agentId ?? ""})`;
  if (action.type === "openFile") return `캔버스가 동작을 요청했습니다: 파일 열기 (${action.path ?? ""})`;
  if (action.type === "newComposerChat") {
    return `캔버스가 동작을 요청했습니다: 새 채팅${action.userPrompt ? ` — ${action.userPrompt}` : ""}`;
  }
  return "캔버스가 동작을 요청했습니다.";
}

function systemKind(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function srcDoc(boot: string): string {
  const script = boot.replace(/<\/script/gi, "<\\/script");
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>${CANVAS_DOCUMENT_STYLE}</style></head><body><div id="root"></div><script>${script}</script></body></html>`;
}

export function App() {
  const [boot, setBoot] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideRef = useRef<HTMLDialogElement>(null);
  const [themeKind, setThemeKind] = useState(systemKind);
  const inputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const frameRef = useRef<Frame | null>(null);
  const themeRef = useRef(themeKind);
  const requestRef = useRef(0);
  const postedKey = useRef<number | null>(null);
  const nextKey = useRef(1);
  frameRef.current = frame;
  themeRef.current = themeKind;

  useEffect(() => {
    let cancelled = false;
    fetch("/sandbox-boot.js")
      .then((response) => {
        if (!response.ok) throw new Error("미리보기 런타임을 불러오지 못했습니다.");
        return response.text();
      })
      .then((text) => {
        if (!cancelled) setBoot(text);
      })
      .catch((error: unknown) => {
        if (!cancelled) setBootError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const dialog = guideRef.current;
    if (!dialog) return;
    if (guideOpen && !dialog.open) dialog.showModal();
    if (!guideOpen && dialog.open) dialog.close();
  }, [guideOpen]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => setThemeKind(media.matches ? "light" : "dark");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: "theme", themeKind }, "*");
  }, [themeKind]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as {
        type?: string;
        message?: string;
        stack?: string;
        filename?: string;
        key?: string;
        value?: unknown;
        action?: CanvasAction;
      };
      if (!data || typeof data !== "object") return;
      if (data.type === "ready") {
        const current = frameRef.current;
        const target = iframeRef.current?.contentWindow;
        if (!current || !target) return;
        if (postedKey.current === current.key) return;
        postedKey.current = current.key;
        target.postMessage(
          {
            type: "render",
            code: current.code,
            filename: current.filename,
            themeKind: themeRef.current,
            state: readState(current.filename),
            generation: current.key,
          },
          "*",
        );
        return;
      }
      if (data.type === "runtime-error") {
        const stack = data.stack ? `\n${data.stack}` : "";
        setRuntimeError(`${data.message ?? "런타임 오류"}${stack}`);
        return;
      }
      if (data.type === "rendered") {
        setRuntimeError(null);
        return;
      }
      if (data.type === "state" && data.filename && data.key) {
        writeState(data.filename, data.key, data.value);
        return;
      }
      if (data.type === "action" && data.action) {
        setActionNote(formatAction(data.action));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  async function openSource(name: string, source: string) {
    const requestId = ++requestRef.current;
    setFilename(name);
    setActionNote(null);
    try {
      const code = await compileCanvas(source, name);
      if (requestId !== requestRef.current) return;
      setCompileError(null);
      setRuntimeError(null);
      postedKey.current = null;
      setFrame({ key: nextKey.current++, code, filename: name });
    } catch (error) {
      if (requestId !== requestRef.current) return;
      setCompileError(error instanceof Error ? error.message : String(error));
      setRuntimeError(null);
      postedKey.current = null;
      setFrame(null);
    }
  }

  function saveHtml() {
    if (!frame || !boot || compileError || runtimeError) return;
    const html = buildInteractiveHtml({
      boot,
      code: frame.code,
      filename: frame.filename,
      themeKind,
      state: readState(frame.filename),
    });
    downloadHtmlFile(htmlDownloadName(frame.filename), html);
  }

  function readFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".tsx")) {
      setFilename(file.name);
      setCompileError(`${file.name}\n.canvas.tsx 또는 .tsx 파일만 열 수 있습니다.`);
      setRuntimeError(null);
      setFrame(null);
      setActionNote(null);
      return;
    }
    void file.text().then((text) => openSource(file.name, text));
  }

  useEffect(() => {
    const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(true);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer?.files?.[0];
      if (file) readFile(file);
    };
    const onDragEnd = () => setDragging(false);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragend", onDragEnd);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", onDragEnd);
    };
  }, []);

  const error = compileError ?? runtimeError;
  const errorTitle = compileError ? "컴파일 오류" : "런타임 오류";

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>캔버스 렌더러</h1>
          <p>.canvas.tsx 파일을 서버로 보내지 않고 이 브라우저에서 그립니다.</p>
        </div>
        <div className="toolbar">
          <button type="button" onClick={() => setGuideOpen(true)}>
            사용 안내
          </button>
          <button type="button" className="primary" onClick={() => void openSource("sample.canvas.tsx", sampleSource)}>
            샘플 열기
          </button>
          <button type="button" onClick={() => inputRef.current?.click()}>
            파일 선택
          </button>
          <button
            type="button"
            onClick={saveHtml}
            disabled={!frame || !boot || Boolean(error)}
            title={frame && boot && !error ? "클릭이 되는 HTML 파일로 저장합니다" : "캔버스를 연 뒤 저장할 수 있습니다"}
          >
            HTML 저장
          </button>
          <input
            ref={inputRef}
            className="file-input"
            type="file"
            accept=".tsx,.canvas.tsx"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) readFile(file);
            }}
          />
        </div>
      </header>
      {filename ? (
        <p className="current">
          현재 파일 <strong>{filename}</strong>. 새 파일을 열면 이 캔버스가 바뀝니다.
        </p>
      ) : null}
      <main className="stage">
        {bootError ? (
          <section className="panel" role="alert">
            <h2>미리보기 오류</h2>
            <pre>{bootError}</pre>
          </section>
        ) : error ? (
          <section className="panel" role="alert">
            <h2>{errorTitle}</h2>
            <pre>{error}</pre>
          </section>
        ) : frame && boot ? (
          <iframe
            key={frame.key}
            ref={iframeRef}
            title="캔버스 미리보기"
            sandbox="allow-scripts allow-popups"
            srcDoc={srcDoc(boot)}
            onLoad={() => iframeRef.current?.contentWindow?.postMessage({ type: "ping" }, "*")}
          />
        ) : (
          <section className="empty">
            {boot ? <GuideBody /> : <h2>미리보기를 준비하는 중</h2>}
          </section>
        )}
      </main>
      {actionNote ? <p className="action">{actionNote}</p> : null}
      {dragging ? <div className="dragover">파일을 놓으면 현재 캔버스가 바뀝니다</div> : null}
      <dialog
        ref={guideRef}
        className="guide-dialog"
        aria-labelledby="guide-title"
        onClose={() => setGuideOpen(false)}
      >
        <div className="guide-bar">
          <h2 id="guide-title">사용 안내</h2>
          <button type="button" onClick={() => setGuideOpen(false)}>
            닫기
          </button>
        </div>
        <GuideBody showTitle={false} />
      </dialog>
    </div>
  );
}
