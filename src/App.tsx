import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { compileCanvas } from "./compile";
import { buildInteractiveHtml, CANVAS_DOCUMENT_STYLE, downloadHtmlFile, htmlDownloadName, pdfDownloadName } from "./export-html";
import type { PdfSlice, PdfTextRun } from "./pdf";
import { formatHtmlSource } from "./format-html";
import { GuideBody } from "./guide";
import { highlightHtml } from "./highlight-html";
import { copy, readLineNumbersHidden, readLocale, writeLineNumbersHidden, writeLocale, type Copy, type Locale } from "./locale";
import sampleEn from "./sample.canvas.tsx?raw";
import sampleKo from "./sample.ko.canvas.tsx?raw";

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

function clearState(filename: string) {
  try {
    localStorage.removeItem(storageKey(filename));
  } catch {
    /* storage can be blocked */
  }
}

function formatAction(action: CanvasAction, text: Copy): string {
  if (action.type === "openAgent") return text.actionAgent(action.agentId ?? "");
  if (action.type === "openFile") return text.actionFile(action.path ?? "");
  if (action.type === "newComposerChat") return text.actionChat(action.userPrompt);
  return text.actionOther;
}

function systemKind(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function srcDoc(boot: string, locale: Locale): string {
  const script = boot.replace(/<\/script/gi, "<\\/script");
  return `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8"><style>${CANVAS_DOCUMENT_STYLE}</style></head><body><div id="root"></div><script>${script}</script></body></html>`;
}

function sampleSource(locale: Locale): string {
  return locale === "ko" ? sampleKo : sampleEn;
}

const MIN_PANE = 240;
const SPLITTER_WIDTH = 12;

function clampSourceWidth(width: number, available: number) {
  const minPane = Math.min(MIN_PANE, Math.max(120, Math.floor(available / 2)));
  const max = Math.max(minPane, available - minPane);
  return Math.round(Math.min(max, Math.max(minPane, width)));
}

async function writeClipboard(value: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return;
    }
  } catch {
    /* use the selection fallback below */
  }
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy");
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
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceWidth, setSourceWidth] = useState(400);
  const [resizing, setResizing] = useState(false);
  const [copyState, setCopyState] = useState<"copied" | "error" | null>(null);
  const [lineNumbersHidden, setLineNumbersHidden] = useState(readLineNumbersHidden);
  const [previewReady, setPreviewReady] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [stateRevision, setStateRevision] = useState(0);
  const [locale, setLocale] = useState<Locale>(readLocale);
  const guideRef = useRef<HTMLDialogElement>(null);
  const [themeKind, setThemeKind] = useState(systemKind);
  const inputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const frameRef = useRef<Frame | null>(null);
  const themeRef = useRef(themeKind);
  const requestRef = useRef(0);
  const postedKey = useRef<number | null>(null);
  const nextKey = useRef(1);
  const localeRef = useRef(locale);
  const sourceRef = useRef<{ name: string; source: string; kind: "sample" | "file" } | null>(null);
  const copyTimer = useRef<number | null>(null);
  const stageRef = useRef<HTMLElement>(null);
  const splitDrag = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null);
  const pdfRequest = useRef(0);
  const pdfWait = useRef<{
    id: number;
    resolve: (capture: { slices: PdfSlice[]; runs: PdfTextRun[] }) => void;
    reject: (error: Error) => void;
  } | null>(null);
  const text = copy[locale];
  frameRef.current = frame;
  themeRef.current = themeKind;
  localeRef.current = locale;

  useEffect(() => {
    let cancelled = false;
    fetch("/sandbox-boot.js")
      .then((response) => {
        if (!response.ok) throw new Error(copy[localeRef.current].bootError);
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
        id?: number;
        slices?: {
          jpeg?: ArrayBuffer;
          width?: number;
          height?: number;
          offsetY?: number;
          cssWidth?: number;
          cssHeight?: number;
        }[];
        runs?: {
          text?: string;
          x?: number;
          y?: number;
          width?: number;
          height?: number;
          fontSize?: number;
          baseline?: number;
          monospace?: boolean;
        }[];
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
            locale: localeRef.current,
            state: readState(current.filename),
            generation: current.key,
          },
          "*",
        );
        return;
      }
      if (data.type === "runtime-error") {
        const stack = data.stack ? `\n${data.stack}` : "";
        setRuntimeError(`${data.message ?? copy[localeRef.current].runtimeFallback}${stack}`);
        return;
      }
      if (data.type === "rendered") {
        setRuntimeError(null);
        setPreviewReady(true);
        return;
      }
      if (data.type === "capture-pdf-result" || data.type === "capture-pdf-error") {
        const pending = pdfWait.current;
        if (!pending || pending.id !== data.id) return;
        pdfWait.current = null;
        if (data.type === "capture-pdf-error") {
          pending.reject(new Error("capture"));
          return;
        }
        const slices = (data.slices ?? []).flatMap((slice) => {
          if (!(slice.jpeg instanceof ArrayBuffer) || !slice.width || !slice.height || !slice.cssWidth || !slice.cssHeight) return [];
          return [
            {
              jpeg: new Uint8Array(slice.jpeg),
              pixelWidth: slice.width,
              pixelHeight: slice.height,
              offsetY: slice.offsetY ?? 0,
              cssWidth: slice.cssWidth,
              cssHeight: slice.cssHeight,
            },
          ];
        });
        const runs = (data.runs ?? []).flatMap((run) => {
          if (!run.text || !run.width || !run.fontSize || !Number.isFinite(run.x) || !Number.isFinite(run.y)) return [];
          return [
            {
              text: run.text,
              x: run.x ?? 0,
              y: run.y ?? 0,
              width: run.width,
              height: run.height ?? run.fontSize,
              fontSize: run.fontSize,
              baseline: run.baseline ?? (run.y ?? 0) + run.fontSize * 0.8,
              monospace: Boolean(run.monospace),
            },
          ];
        });
        if (slices.length === 0) pending.reject(new Error("capture"));
        else pending.resolve({ slices, runs });
        return;
      }
      if (data.type === "state" && data.filename && data.key) {
        writeState(data.filename, data.key, data.value);
        setStateRevision((revision) => revision + 1);
        return;
      }
      if (data.type === "action" && data.action) {
        setActionNote(formatAction(data.action, copy[localeRef.current]));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  async function openSource(name: string, source: string, kind: "sample" | "file" = "file") {
    const requestId = ++requestRef.current;
    sourceRef.current = { name, source, kind };
    setFilename(name);
    setActionNote(null);
    try {
      const code = await compileCanvas(source, name, localeRef.current);
      if (requestId !== requestRef.current) return;
      setCompileError(null);
      setRuntimeError(null);
      postedKey.current = null;
      setPreviewReady(false);
      setPdfError(null);
      setFrame({ key: nextKey.current++, code, filename: name });
    } catch (error) {
      if (requestId !== requestRef.current) return;
      setCompileError(error instanceof Error ? error.message : String(error));
      setRuntimeError(null);
      postedKey.current = null;
      setFrame(null);
    }
  }

  useEffect(() => {
    writeLineNumbersHidden(lineNumbersHidden);
  }, [lineNumbersHidden]);

  useEffect(() => {
    writeLocale(locale);
    document.documentElement.lang = locale;
    document.title = text.pageTitle;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", text.pageDescription);
    const current = sourceRef.current;
    if (!current) return;
    const source = current.kind === "sample" ? sampleSource(locale) : current.source;
    const name = current.kind === "sample" ? "sample.canvas.tsx" : current.name;
    void openSource(name, source, current.kind);
  }, [locale]);

  const rawHtml = useMemo(() => {
    if (!sourceOpen || !frame || !boot || compileError || runtimeError) return null;
    return buildInteractiveHtml({
      boot,
      code: frame.code,
      filename: frame.filename,
      themeKind,
      locale,
      state: readState(frame.filename),
    });
  }, [sourceOpen, frame, boot, compileError, runtimeError, themeKind, locale, stateRevision]);

  const displayHtml = useMemo(() => (rawHtml ? formatHtmlSource(rawHtml) : null), [rawHtml]);

  const highlightedSource = useMemo(() => (displayHtml ? highlightHtml(displayHtml) : ""), [displayHtml]);

  function saveHtml() {
    if (!frame || !boot || compileError || runtimeError) return;
    const html = buildInteractiveHtml({
      boot,
      code: frame.code,
      filename: frame.filename,
      themeKind,
      locale,
      state: readState(frame.filename),
    });
    downloadHtmlFile(htmlDownloadName(frame.filename), html);
  }

  function cancelPdf() {
    pdfRequest.current += 1;
    const pending = pdfWait.current;
    pdfWait.current = null;
    pending?.reject(new Error("cancelled"));
    setPdfBusy(false);
  }

  async function savePdf() {
    if (!frame || !boot || error || pdfBusy || !previewReady) return;
    const target = iframeRef.current?.contentWindow;
    if (!target) {
      setPdfError(text.savePdfError);
      return;
    }
    const id = ++pdfRequest.current;
    setPdfBusy(true);
    setPdfError(null);
    try {
      const capture = await new Promise<{ slices: PdfSlice[]; runs: PdfTextRun[] }>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          if (pdfWait.current?.id !== id) return;
          pdfWait.current = null;
          reject(new Error("timeout"));
        }, 20000);
        pdfWait.current = {
          id,
          resolve: (value) => {
            window.clearTimeout(timer);
            resolve(value);
          },
          reject: (reason) => {
            window.clearTimeout(timer);
            reject(reason);
          },
        };
        target.postMessage({ type: "capture-pdf", id }, "*");
      });
      if (pdfRequest.current !== id) return;
      const { buildImagePdf, downloadPdfFile } = await import("./pdf");
      downloadPdfFile(pdfDownloadName(frame.filename), await buildImagePdf(capture.slices, capture.runs));
    } catch (reason) {
      if (pdfRequest.current === id && !(reason instanceof Error && reason.message === "cancelled")) {
        setPdfError(text.savePdfError);
      }
    } finally {
      if (pdfRequest.current === id) setPdfBusy(false);
    }
  }

  function splitAvailable() {
    const stage = stageRef.current;
    if (!stage) return 800;
    const style = getComputedStyle(stage);
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    return stage.clientWidth - padding - SPLITTER_WIDTH;
  }

  function onSplitPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    splitDrag.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: sourceWidth };
    setResizing(true);
  }

  function onSplitPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = splitDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const next = drag.startWidth - (event.clientX - drag.startX);
    setSourceWidth(clampSourceWidth(next, splitAvailable()));
  }

  function onSplitPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (splitDrag.current?.pointerId !== event.pointerId) return;
    splitDrag.current = null;
    setResizing(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function copyHtml() {
    if (!displayHtml) return;
    try {
      await writeClipboard(displayHtml);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState(null), 2000);
  }

  function goHome() {
    resetCanvas();
    setGuideOpen(false);
  }

  function resetCanvas() {
    const name = sourceRef.current?.name ?? filename;
    requestRef.current += 1;
    sourceRef.current = null;
    postedKey.current = null;
    if (name) clearState(name);
    if (inputRef.current) inputRef.current.value = "";
    setFilename(null);
    setFrame(null);
    setCompileError(null);
    setRuntimeError(null);
    setActionNote(null);
    setSourceOpen(false);
    setCopyState(null);
    setPreviewReady(false);
    setPdfError(null);
    cancelPdf();
  }

  function readFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".tsx")) {
      setFilename(file.name);
      setCompileError(text.wrongType(file.name));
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
  const errorTitle = compileError ? text.compileError : text.runtimeError;

  return (
    <div className="app">
      <header className="top">
        <h1>
          <button type="button" className="brand" onClick={goHome} title={text.home}>
            {text.title}
          </button>
        </h1>
        <div className="toolbar">
          <div className="lang" role="group" aria-label="Language">
            <button type="button" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>
              EN
            </button>
            <button type="button" aria-pressed={locale === "ko"} onClick={() => setLocale("ko")}>
              KO
            </button>
          </div>
          <button type="button" onClick={() => setGuideOpen(true)}>
            {text.guide}
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => void openSource("sample.canvas.tsx", sampleSource(locale), "sample")}
          >
            {text.openSample}
          </button>
          <button type="button" onClick={() => inputRef.current?.click()}>
            {text.chooseFile}
          </button>
          <button
            type="button"
            onClick={resetCanvas}
            disabled={!filename && !frame && !error}
            title={filename || frame || error ? text.resetReady : text.resetNeedCanvas}
          >
            {text.reset}
          </button>
          <button
            type="button"
            aria-pressed={sourceOpen}
            onClick={() => {
              setCopyState(null);
              setSourceOpen((open) => !open);
            }}
            disabled={!frame || !boot || Boolean(error)}
            title={frame && boot && !error ? text.viewHtmlReady : text.viewHtmlNeedCanvas}
          >
            {sourceOpen ? text.hideHtml : text.viewHtml}
          </button>
          <button
            type="button"
            onClick={saveHtml}
            disabled={!frame || !boot || Boolean(error)}
            title={frame && boot && !error ? text.saveHtmlReady : text.saveHtmlNeedCanvas}
          >
            {text.saveHtml}
          </button>
          <button
            type="button"
            onClick={() => void savePdf()}
            disabled={!frame || !boot || Boolean(error) || !previewReady || pdfBusy}
            title={frame && boot && !error && previewReady ? text.savePdfReady : text.savePdfNeedCanvas}
          >
            {text.savePdf}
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
          {text.currentFile(filename ?? "")}
        </p>
      ) : null}
      {pdfError ? (
        <p className="pdf-error" role="alert">
          {pdfError}
        </p>
      ) : null}
      <main
        ref={stageRef}
        className={
          frame && boot && !error && !bootError
            ? `stage stage-preview${rawHtml ? ` stage-split${resizing ? " is-resizing" : ""}` : ""}`
            : "stage"
        }
      >
        {bootError ? (
          <section className="panel" role="alert">
            <h2>{text.previewError}</h2>
            <pre>{bootError}</pre>
          </section>
        ) : error ? (
          <section className="panel" role="alert">
            <h2>{errorTitle}</h2>
            <pre>{error}</pre>
          </section>
        ) : frame && boot ? (
          <>
            <iframe
              key={frame.key}
              ref={iframeRef}
              title={text.iframeTitle}
              sandbox="allow-scripts allow-popups"
              srcDoc={srcDoc(boot, locale)}
              onLoad={() => iframeRef.current?.contentWindow?.postMessage({ type: "ping" }, "*")}
            />
            {rawHtml ? (
              <>
                <div
                  className="splitter"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={text.splitLabel}
                  aria-valuemin={MIN_PANE}
                  aria-valuenow={sourceWidth}
                  tabIndex={0}
                  onPointerDown={onSplitPointerDown}
                  onPointerMove={onSplitPointerMove}
                  onPointerUp={onSplitPointerEnd}
                  onPointerCancel={onSplitPointerEnd}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const delta = event.key === "ArrowLeft" ? 24 : -24;
                    setSourceWidth((width) => clampSourceWidth(width + delta, splitAvailable()));
                  }}
                />
              <aside
                className="source-panel"
                style={{ ["--source-width" as string]: `${sourceWidth}px` }}
                aria-labelledby="html-source-title"
              >
                <div className="source-bar">
                  <h2 id="html-source-title">{text.htmlSource}</h2>
                  <div className="source-actions">
                    <button
                      type="button"
                      aria-pressed={lineNumbersHidden}
                      onClick={() => setLineNumbersHidden((hidden) => !hidden)}
                    >
                      {lineNumbersHidden ? text.showNumber : text.hideNumber}
                    </button>
                    <button type="button" onClick={() => void copyHtml()}>
                      {copyState === "copied" ? text.copiedHtml : text.copyHtml}
                    </button>
                  </div>
                </div>
                {copyState === "error" ? (
                  <p className="source-error" role="alert">
                    {text.copyHtmlError}
                  </p>
                ) : null}
                <div
                  className={lineNumbersHidden ? "source-code numbers-hidden" : "source-code"}
                  tabIndex={0}
                  dangerouslySetInnerHTML={{ __html: highlightedSource }}
                />
              </aside>
              </>
            ) : null}
          </>
        ) : (
          <section className="empty">
            {boot ? (
              <GuideBody
                text={text}
                drop={
                  <div className="drop-target">
                    <p>{text.dropHere}</p>
                    <button type="button" onClick={() => inputRef.current?.click()}>
                      {text.chooseFile}
                    </button>
                  </div>
                }
              />
            ) : (
              <h2 className="preparing">{text.preparing}</h2>
            )}
          </section>
        )}
      </main>
      {actionNote ? <p className="action">{actionNote}</p> : null}
      {dragging ? <div className="dragover">{filename || frame ? text.drop : text.dropHere}</div> : null}
      <dialog
        ref={guideRef}
        className="guide-dialog"
        aria-labelledby="guide-title"
        onClose={() => setGuideOpen(false)}
      >
        <div className="guide-bar">
          <h2 id="guide-title">{text.guideTitle}</h2>
          <button type="button" onClick={() => setGuideOpen(false)}>
            {text.close}
          </button>
        </div>
        <GuideBody text={text} showTitle={false} />
      </dialog>
    </div>
  );
}
