import { useState, type CSSProperties, type ReactNode } from "react";
import { CalloutToneIcon } from "./callout-icons";
import { useHostTheme } from "./host";
import { colorForTone } from "./tone";

export type ButtonProps = {
  children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  style?: CSSProperties;
  onClick?: () => void;
};

export function Button({ children, variant = "secondary", disabled = false, type = "button", style, onClick }: ButtonProps) {
  const theme = useHostTheme();
  const [hover, setHover] = useState(false);
  const palette = {
    primary: {
      background: hover && !disabled ? theme.accent.controlHover : theme.accent.control,
      color: theme.text.onAccent,
      border: "transparent",
    },
    secondary: {
      background: hover && !disabled ? theme.fill.secondary : theme.fill.tertiary,
      color: theme.text.primary,
      border: theme.stroke.secondary,
    },
    ghost: {
      background: hover && !disabled ? theme.fill.tertiary : "transparent",
      color: theme.text.secondary,
      border: "transparent",
    },
  }[variant];
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        height: 24,
        width: "fit-content",
        maxWidth: "100%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        padding: "0 10px",
        borderRadius: theme.radius.md,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        fontFamily: theme.typography.fontFamily,
        fontSize: 12,
        lineHeight: "16px",
        fontWeight: 500,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

export type PillTone = "neutral" | "added" | "deleted" | "renamed" | "success" | "warning" | "info";
export type PillSize = "sm" | "md";

export type PillProps = {
  children?: ReactNode;
  active?: boolean;
  /** @deprecated Ignored. Pills always render neutral. */
  tone?: PillTone;
  size?: PillSize;
  leadingContent?: ReactNode;
  keyboardHint?: string;
  disabled?: boolean;
  title?: string;
  style?: CSSProperties;
  onClick?: () => void;
};

export function Pill({
  children,
  active = false,
  size = "md",
  leadingContent,
  keyboardHint,
  disabled = false,
  title,
  style,
  onClick,
}: PillProps) {
  const theme = useHostTheme();
  const [hover, setHover] = useState(false);
  const compact = size === "sm";
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        height: compact ? 18 : 24,
        width: "fit-content",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: compact ? "0 6px" : "0 10px",
        borderRadius: theme.radius.full,
        border: compact ? "none" : `1px solid ${active ? theme.stroke.secondary : theme.stroke.tertiary}`,
        background: active ? theme.fill.primary : hover && !disabled ? theme.fill.tertiary : "transparent",
        color: theme.text.primary,
        fontFamily: theme.typography.fontFamily,
        fontSize: compact ? 11 : 12,
        lineHeight: "16px",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      {leadingContent}
      <span>{children}</span>
      {keyboardHint ? (
        <span style={{ color: theme.text.tertiary, fontSize: 11 }}>{keyboardHint}</span>
      ) : null}
    </button>
  );
}

export type StatTone = "success" | "danger" | "warning" | "info";

export type StatProps = {
  value: ReactNode;
  label: string;
  tone?: StatTone;
  style?: CSSProperties;
};

export function Stat({ value, label, tone, style }: StatProps) {
  const theme = useHostTheme();
  const color = tone ? colorForTone(theme.chart.palette, tone) : theme.text.primary;
  return (
    <div style={{ minWidth: 0, ...style }}>
      <div
        style={{
          fontSize: theme.typography.h1.fontSize,
          lineHeight: theme.typography.h1.lineHeight,
          fontWeight: theme.typography.h1.fontWeight,
          color,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 12, lineHeight: "16px", color: theme.text.tertiary }}>{label}</div>
    </div>
  );
}

export type CalloutTone = "info" | "success" | "warning" | "danger" | "neutral";

export type CalloutProps = {
  children?: ReactNode;
  tone?: CalloutTone;
  title?: ReactNode;
  icon?: ReactNode;
  style?: CSSProperties;
};

export function Callout({ children, tone = "info", title, icon, style }: CalloutProps) {
  const theme = useHostTheme();
  const accent = tone === "neutral" ? theme.text.tertiary : colorForTone(theme.chart.palette, tone);
  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        padding: "10px 12px",
        background: theme.fill.tertiary,
        border: `1px solid ${theme.stroke.tertiary}`,
        borderRadius: theme.radius.md,
        color: theme.text.primary,
        ...style,
      }}
    >
      {icon !== undefined ? (
        <span style={{ color: accent, flex: "0 0 auto", lineHeight: 0 }}>{icon}</span>
      ) : tone !== "neutral" ? (
        <span style={{ flex: "0 0 auto", lineHeight: 0 }}>
          <CalloutToneIcon tone={tone} color={accent} />
        </span>
      ) : null}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {title != null ? <div style={{ fontWeight: 590, fontSize: 13, lineHeight: "18px" }}>{title}</div> : null}
        <div style={{ fontSize: 13, lineHeight: "18px", color: theme.text.secondary }}>{children}</div>
      </div>
    </div>
  );
}

export type TableColumnAlign = "left" | "center" | "right";
export type TableRowTone = "success" | "danger" | "warning" | "info" | "neutral";

export type TableProps = {
  headers?: ReactNode[];
  rows?: ReactNode[][];
  columnAlign?: Array<TableColumnAlign | undefined>;
  rowTone?: Array<TableRowTone | undefined>;
  framed?: boolean;
  striped?: boolean;
  stickyHeader?: boolean;
  style?: CSSProperties;
  emptyMessage?: ReactNode;
};

export function Table({
  headers = [],
  rows = [],
  columnAlign,
  rowTone,
  framed = true,
  striped = false,
  stickyHeader = false,
  style,
  emptyMessage,
}: TableProps) {
  const theme = useHostTheme();
  const columnCount = Math.max(headers.length, ...rows.map((row) => row.length), 1);
  const alignFor = (index: number): TableColumnAlign => columnAlign?.[index] ?? "left";
  return (
    <div
      style={{
        overflow: "auto",
        border: framed ? `1px solid ${theme.stroke.tertiary}` : "none",
        borderRadius: framed ? theme.radius.lg : 0,
        background: theme.bg.editor,
        ...style,
      }}
    >
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
          lineHeight: "18px",
          color: theme.text.primary,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {headers.length > 0 ? (
          <thead>
            <tr>
              {Array.from({ length: columnCount }, (_, index) => (
                <th
                  key={index}
                  style={{
                    textAlign: alignFor(index),
                    fontWeight: 590,
                    fontSize: 12,
                    color: theme.text.secondary,
                    padding: "8px 10px",
                    borderBottom: `1px solid ${theme.stroke.tertiary}`,
                    background: theme.bg.chrome,
                    position: stickyHeader ? "sticky" : "static",
                    top: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {headers[index] ?? ""}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.length === 0 && emptyMessage != null ? (
            <tr>
              <td
                colSpan={columnCount}
                style={{ padding: "12px 10px", color: theme.text.tertiary, textAlign: "center" }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => {
              const tone = rowTone?.[rowIndex];
              const dot = tone ? colorForTone(theme.chart.palette, tone) : undefined;
              return (
                <tr
                  key={rowIndex}
                  style={{
                    background: striped && rowIndex % 2 === 1 ? theme.fill.quaternary : "transparent",
                  }}
                >
                  {Array.from({ length: columnCount }, (_, columnIndex) => (
                    <td
                      key={columnIndex}
                      style={{
                        textAlign: alignFor(columnIndex),
                        padding: "8px 10px",
                        borderBottom: `1px solid ${theme.stroke.tertiary}`,
                        verticalAlign: "middle",
                      }}
                    >
                      {columnIndex === 0 && dot ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span
                            aria-hidden="true"
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: theme.radius.full,
                              background: dot,
                              flex: "0 0 auto",
                            }}
                          />
                          <span>{row[columnIndex] ?? ""}</span>
                        </span>
                      ) : (
                        (row[columnIndex] ?? "")
                      )}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
