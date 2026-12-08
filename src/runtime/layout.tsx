import type { CSSProperties, ReactNode } from "react";
import { useHostTheme } from "./host";

export function mergeStyle(base: CSSProperties, override?: CSSProperties): CSSProperties {
  if (!override) return { ...base };
  return { ...base, ...override };
}

export type StackProps = {
  children?: ReactNode;
  gap?: number;
  style?: CSSProperties;
};

export function Stack({ children, gap = 0, style }: StackProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap,
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export type RowProps = {
  children?: ReactNode;
  gap?: number;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "space-between";
  wrap?: boolean;
  style?: CSSProperties;
};

const alignMap = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
} as const;

const justifyMap = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  "space-between": "space-between",
} as const;

export function Row({ children, gap = 0, align = "stretch", justify = "start", wrap = false, style }: RowProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: alignMap[align],
        justifyContent: justifyMap[justify],
        flexWrap: wrap ? "wrap" : "nowrap",
        gap,
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export type GridProps = {
  children?: ReactNode;
  columns: number | string;
  gap?: number;
  align?: "start" | "center" | "end" | "stretch";
  style?: CSSProperties;
};

export function Grid({ children, columns, gap = 0, align = "stretch", style }: GridProps) {
  const template = typeof columns === "number" ? `repeat(${columns}, minmax(0, 1fr))` : columns;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: template,
        alignItems: alignMap[align],
        gap,
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export type DividerProps = {
  style?: CSSProperties;
};

export function Divider({ style }: DividerProps) {
  const theme = useHostTheme();
  return (
    <hr
      style={{
        width: "100%",
        height: 0,
        border: 0,
        borderTop: `1px solid ${theme.stroke.tertiary}`,
        margin: 0,
        ...style,
      }}
    />
  );
}

export function Spacer() {
  return <div style={{ flex: "1 1 auto", minWidth: 0, alignSelf: "stretch" }} />;
}
