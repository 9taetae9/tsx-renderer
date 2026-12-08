import { useState, type CSSProperties, type ReactNode } from "react";
import { CanvasChevron } from "./card";
import { useHostTheme } from "./host";

export type CollapsibleSectionProps = {
  title: string;
  leading?: ReactNode;
  count?: number;
  trailing?: ReactNode;
  children?: ReactNode;
  defaultOpen?: boolean;
  style?: CSSProperties;
};

export function CollapsibleSection({
  title,
  leading,
  count,
  trailing,
  children,
  defaultOpen = false,
  style,
}: CollapsibleSectionProps) {
  const theme = useHostTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ minWidth: 0, ...style }}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 0",
          border: "none",
          background: "transparent",
          color: theme.text.primary,
          cursor: "pointer",
          textAlign: "left",
          font: "inherit",
          fontSize: 14,
          lineHeight: "20px",
        }}
      >
        <CanvasChevron expanded={open} />
        {leading}
        <span>{title}</span>
        {count != null ? <span style={{ color: theme.text.tertiary, fontSize: 12 }}>{count}</span> : null}
        <span style={{ flex: "1 1 auto" }} />
        {trailing != null ? <span style={{ color: theme.text.tertiary }}>{trailing}</span> : null}
      </button>
      {open ? <div style={{ paddingLeft: 20 }}>{children}</div> : null}
    </div>
  );
}
