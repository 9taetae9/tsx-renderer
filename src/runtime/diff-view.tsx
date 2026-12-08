import type { CSSProperties, JSX } from "react";
import { useHostTheme } from "./host";

export type DiffStatsProps = {
  additions?: number;
  deletions?: number;
  style?: CSSProperties;
};

export function DiffStats({ additions = 0, deletions = 0, style }: DiffStatsProps): JSX.Element | null {
  const theme = useHostTheme();
  if (additions <= 0 && deletions <= 0) return null;
  return (
    <span
      style={{
        display: "inline-flex",
        gap: 8,
        fontSize: 12,
        lineHeight: "16px",
        fontVariantNumeric: "tabular-nums",
        fontFamily: theme.typography.fontFamily,
        ...style,
      }}
    >
      <span style={{ color: theme.diff.stripAdded }}>+{Math.max(0, additions)}</span>
      <span style={{ color: theme.diff.stripRemoved }}>-{Math.max(0, deletions)}</span>
    </span>
  );
}

export type DiffLineType = "added" | "removed" | "unchanged";

export type DiffLineData = {
  type: DiffLineType;
  content: string;
  lineNumber?: number;
};

export type DiffViewProps = {
  lines?: DiffLineData[];
  path?: string;
  language?: string;
  showLineNumbers?: boolean;
  coloredLineNumbers?: boolean;
  showAccentStrip?: boolean;
  style?: CSSProperties;
};

export function DiffView({
  lines = [],
  showLineNumbers = true,
  coloredLineNumbers = true,
  showAccentStrip = true,
  style,
}: DiffViewProps) {
  const theme = useHostTheme();
  const maxNumber = lines.reduce((max, line, index) => Math.max(max, line.lineNumber ?? index + 1), 1);
  const gutter = `${String(maxNumber).length + 1}ch`;
  return (
    <div
      style={{
        margin: 0,
        overflow: "auto",
        background: theme.bg.editor,
        color: theme.text.primary,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 12,
        lineHeight: "20px",
        ...style,
      }}
    >
      {lines.map((line, index) => {
        const lineNumber = line.lineNumber ?? index + 1;
        const background =
          line.type === "added" ? theme.diff.insertedLine : line.type === "removed" ? theme.diff.removedLine : "transparent";
        const strip =
          line.type === "added" ? theme.diff.stripAdded : line.type === "removed" ? theme.diff.stripRemoved : "transparent";
        const numberColor = !coloredLineNumbers
          ? theme.text.quaternary
          : line.type === "added"
            ? theme.diff.stripAdded
            : line.type === "removed"
              ? theme.diff.stripRemoved
              : theme.text.quaternary;
        return (
          <div key={`${lineNumber}-${index}`} style={{ display: "flex", minHeight: 20, background }}>
            {showAccentStrip ? <div style={{ width: 3, flex: "0 0 auto", background: strip }} /> : null}
            {showLineNumbers ? (
              <div
                style={{
                  width: gutter,
                  flex: "0 0 auto",
                  textAlign: "right",
                  padding: "0 8px",
                  color: numberColor,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {lineNumber}
              </div>
            ) : null}
            <div style={{ whiteSpace: "pre", paddingRight: 12 }}>{line.content}</div>
          </div>
        );
      })}
    </div>
  );
}
