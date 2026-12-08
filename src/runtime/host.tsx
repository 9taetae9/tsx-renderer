import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildHostTokens,
  parseCanvasHostThemeBrand,
  type CanvasHostThemeBrand,
  type CanvasTokens,
} from "./tokens";
import {
  canvasRadiusForBrand,
  canvasTypographyForBrand,
  type CanvasRadius,
  type CanvasTypography,
} from "./theme";
import { chartThemeForBrand, type ChartPalette } from "./tokens";

export type CanvasHostTheme = CanvasTokens & {
  readonly kind: string;
  readonly brand: CanvasHostThemeBrand;
  readonly tokens: CanvasTokens;
  readonly palette: ReturnType<typeof buildHostTokens>["palette"];
  readonly radius: CanvasRadius;
  readonly typography: CanvasTypography;
  readonly chart: {
    readonly palette: ChartPalette;
    readonly sequence: readonly string[];
  };
};

export type SetCanvasState<T> = (action: T | ((prev: T) => T)) => void;

export type CanvasAction =
  | { type: "openAgent"; agentId: string }
  | { type: "newComposerChat"; userPrompt?: string }
  | {
      type: "openFile";
      path: string;
      selection?: {
        startLineNumber: number;
        startColumn?: number;
        endLineNumber?: number;
        endColumn?: number;
      };
    };

type ThemeContextValue = {
  kind?: string;
  brand?: CanvasHostThemeBrand;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const StoreContext = createContext<Map<string, unknown> | null>(null);
const OnStateContext = createContext<((key: string, value: unknown) => void) | null>(null);
const OnActionContext = createContext<((action: CanvasAction) => void) | null>(null);

export function systemColorScheme(): "light" | "dark" {
  try {
    if (typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: light)").matches) {
      return "light";
    }
  } catch {
    /* matchMedia can throw in locked-down documents */
  }
  return "dark";
}

export function resolveTheme(raw: unknown): CanvasHostTheme {
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const kind = typeof record.kind === "string" && record.kind.length > 0 ? record.kind : systemColorScheme();
  const brand = parseCanvasHostThemeBrand(record.brand);
  const built = buildHostTokens(kind, {
    brand,
    primary: typeof record.primary === "string" ? record.primary : undefined,
    editorBackground: typeof record.editorBackground === "string" ? record.editorBackground : undefined,
    editorForeground: typeof record.editorForeground === "string" ? record.editorForeground : undefined,
  });
  const tokens = built.tokens;
  return {
    ...tokens,
    kind,
    brand: built.brand,
    tokens,
    palette: built.palette,
    radius: canvasRadiusForBrand(built.brand),
    typography: canvasTypographyForBrand(built.brand),
    chart: chartThemeForBrand(built.brand),
  };
}

export function useHostTheme(): CanvasHostTheme {
  const ctx = useContext(ThemeContext);
  const fallback = useMemo(() => systemColorScheme(), []);
  const kind = ctx?.kind || fallback;
  const brand = ctx?.brand;
  return useMemo(() => resolveTheme({ kind, brand }), [kind, brand]);
}

export function useCanvasState<T>(key: string, defaultValue: T): [T, SetCanvasState<T>] {
  const store = useContext(StoreContext);
  const onState = useContext(OnStateContext);
  const [value, setValue] = useState<T>(() => {
    if (store?.has(key)) return store.get(key) as T;
    return defaultValue;
  });
  const set = useCallback(
    (action: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof action === "function" ? (action as (prev: T) => T)(prev) : action;
        store?.set(key, next);
        onState?.(key, next);
        return next;
      });
    },
    [key, onState, store],
  );
  return [value, set];
}

export function useCanvasAction(): (action: CanvasAction) => void {
  const onAction = useContext(OnActionContext);
  return useCallback(
    (action: CanvasAction) => {
      onAction?.(action);
    },
    [onAction],
  );
}

export function CanvasRuntimeHost({
  kind,
  brand,
  store,
  onState,
  onAction,
  children,
}: {
  kind: string;
  brand?: CanvasHostThemeBrand;
  store: Map<string, unknown>;
  onState: (key: string, value: unknown) => void;
  onAction: (action: CanvasAction) => void;
  children: ReactNode;
}) {
  const theme = useMemo(() => ({ kind, brand }), [brand, kind]);
  return (
    <ThemeContext.Provider value={theme}>
      <StoreContext.Provider value={store}>
        <OnStateContext.Provider value={onState}>
          <OnActionContext.Provider value={onAction}>{children}</OnActionContext.Provider>
        </OnStateContext.Provider>
      </StoreContext.Provider>
    </ThemeContext.Provider>
  );
}
