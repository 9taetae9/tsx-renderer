import React, {
  Component,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { CanvasRuntimeHost, resolveTheme, type CanvasAction } from "../runtime/host";
import { canvasSdk } from "../runtime/sdk";
import { capturePreview } from "./capture";

type RenderMessage = {
  type: "render";
  code: string;
  filename: string;
  themeKind: string;
  locale?: string;
  state?: Record<string, unknown>;
  generation: number;
};

const runtimeCopy = {
  en: {
    failed: "Could not render the canvas.",
    notComponent: "The default export is not a React component.",
    network: "Network requests are not available in a canvas.",
  },
  ko: {
    failed: "캔버스를 그리지 못했습니다.",
    notComponent: "기본 내보내기가 React 컴포넌트가 아닙니다.",
    network: "캔버스에서는 네트워크 요청을 사용할 수 없습니다.",
  },
};

function runtimeLocale(locale: string | undefined): "en" | "ko" {
  return locale === "ko" ? "ko" : "en";
}

let activeLocale: "en" | "ko" = "en";

function report(error: unknown) {
  const resolved =
    error instanceof Error ? error : new Error(typeof error === "string" ? error : runtimeCopy[activeLocale].failed);
  parent.postMessage(
    {
      type: "runtime-error",
      message: resolved.message,
      stack: resolved.stack ?? "",
    },
    "*",
  );
}

class Boundary extends Component<{ children: ReactNode; onError: (error: Error) => void }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}

function renderExported(exported: unknown): ReactNode {
  if (isValidElement(exported)) return exported;
  if (typeof exported === "function") {
    const Exported = exported as ComponentType;
    return <Exported />;
  }
  if (exported && typeof exported === "object" && "$$typeof" in exported) {
    const Exported = exported as ComponentType;
    return <Exported />;
  }
  throw new Error(runtimeCopy[activeLocale].notComponent);
}

function blockNetwork() {
  const blocked = () => Promise.reject(new Error(runtimeCopy[activeLocale].network));
  window.fetch = blocked as typeof window.fetch;
}

let renderExternal: ((message: RenderMessage) => void) | null = null;
let setKindExternal: ((kind: string) => void) | null = null;
let pendingRender: RenderMessage | null = null;

const snapshot = (window as Window & { __CANVAS_SNAPSHOT__?: RenderMessage }).__CANVAS_SNAPSHOT__;
if (snapshot?.type === "render" && typeof snapshot.code === "string") {
  activeLocale = runtimeLocale(snapshot.locale);
  pendingRender = snapshot;
}

function SandboxRoot() {
  const [kind, setKind] = useState("dark");
  const [node, setNode] = useState<ReactNode>(null);
  const [generation, setGeneration] = useState(0);
  const storeRef = useRef(new Map<string, unknown>());
  const filenameRef = useRef("canvas.tsx");

  useEffect(() => {
    const paint = (nextKind: string) => {
      const theme = resolveTheme({ kind: nextKind });
      document.body.style.background = theme.bg.editor;
      document.body.style.color = theme.text.primary;
    };
    const renderCanvas = (message: RenderMessage) => {
      activeLocale = runtimeLocale(message.locale);
      filenameRef.current = message.filename || "canvas.tsx";
      storeRef.current = new Map(Object.entries(message.state ?? {}));
      setKind(message.themeKind || "dark");
      paint(message.themeKind || "dark");
      try {
        const factory = new Function("React", "sdk", message.code) as (
          react: typeof React,
          sdk: typeof canvasSdk,
        ) => unknown;
        const exported = factory(React, canvasSdk);
        setNode(renderExported(exported));
        setGeneration(message.generation);
      } catch (error) {
        setNode(null);
        setGeneration(message.generation);
        report(error);
      }
    };
    renderExternal = renderCanvas;
    setKindExternal = (nextKind: string) => {
      setKind(nextKind);
      paint(nextKind);
    };
    if (pendingRender) {
      const queued = pendingRender;
      pendingRender = null;
      renderCanvas(queued);
    }
    parent.postMessage({ type: "ready" }, "*");
  }, []);

  useEffect(() => {
    if (node) parent.postMessage({ type: "rendered" }, "*");
  }, [node, generation]);

  return (
    <CanvasRuntimeHost
      kind={kind}
      store={storeRef.current}
      onState={(key, value) => {
        let payload: unknown;
        try {
          payload = JSON.parse(JSON.stringify(value)) as unknown;
        } catch {
          return;
        }
        parent.postMessage({ type: "state", filename: filenameRef.current, key, value: payload }, "*");
      }}
      onAction={(action: CanvasAction) => {
        parent.postMessage({ type: "action", action }, "*");
      }}
    >
      <Boundary key={generation} onError={report}>
        {node}
      </Boundary>
    </CanvasRuntimeHost>
  );
}

blockNetwork();

window.addEventListener("error", (event) => {
  if (event.error || event.message) report(event.error ?? event.message);
});
window.addEventListener("unhandledrejection", (event) => {
  report(event.reason);
});
window.addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const data = event.data as { type?: string; themeKind?: string; id?: number } | null;
  if (!data || typeof data !== "object") return;
  if (data.type === "capture-pdf") {
    const id = data.id ?? 0;
    void capturePreview()
      .then((capture) => {
        const transfers = capture.slices.map((slice) => slice.jpeg);
        parent.postMessage({ type: "capture-pdf-result", id, slices: capture.slices, runs: capture.runs }, "*", transfers);
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "capture";
        parent.postMessage({ type: "capture-pdf-error", id, message }, "*");
      });
    return;
  }
  if (data.type === "ping") {
    parent.postMessage({ type: "ready" }, "*");
    return;
  }
  if (data.type === "render") {
    const message = event.data as RenderMessage;
    if (renderExternal) renderExternal(message);
    else pendingRender = message;
    return;
  }
  if (data.type === "theme" && data.themeKind) setKindExternal?.(data.themeKind);
});

const rootElement = document.getElementById("root");
if (rootElement) createRoot(rootElement).render(<SandboxRoot />);
