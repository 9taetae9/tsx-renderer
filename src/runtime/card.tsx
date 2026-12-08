import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { useHostTheme } from "./host";

export function CanvasChevron({ expanded }: { expanded: boolean }) {
  const theme = useHostTheme();
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      style={{ transform: expanded ? "rotate(90deg)" : "none", flex: "0 0 auto", display: "block" }}
    >
      <path
        d="M4.2 2.2 L8 6 L4.2 9.8"
        fill="none"
        stroke={theme.text.tertiary}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type CardSize = "base" | "lg";
export type CardVariant = "default" | "borderless";

export type CardProps = {
  children?: ReactNode;
  variant?: CardVariant;
  size?: CardSize;
  stickyHeader?: boolean;
  collapsible?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  style?: CSSProperties;
};

type CardContextValue = {
  open: boolean;
  collapsible: boolean;
  size: CardSize;
  stickyHeader: boolean;
  variant: CardVariant;
  toggle: () => void;
};

const CardContext = createContext<CardContextValue | null>(null);

export function Card({
  children,
  variant = "default",
  size = "base",
  stickyHeader = false,
  collapsible = false,
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  style,
}: CardProps) {
  const theme = useHostTheme();
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const toggle = () => {
    const next = !open;
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  const bordered = variant !== "borderless";
  return (
    <CardContext.Provider value={{ open, collapsible, size, stickyHeader, variant, toggle }}>
      <section
        style={{
          background: bordered ? theme.bg.elevated : "transparent",
          border: bordered ? `1px solid ${theme.stroke.tertiary}` : "none",
          borderRadius: bordered ? theme.radius.lg : 0,
          minWidth: 0,
          ...style,
        }}
      >
        {children}
      </section>
    </CardContext.Provider>
  );
}

export type CardHeaderProps = {
  children?: ReactNode;
  trailing?: ReactNode;
  style?: CSSProperties;
};

export function CardHeader({ children, trailing, style }: CardHeaderProps) {
  const theme = useHostTheme();
  const card = useContext(CardContext);
  const size = card?.size ?? "base";
  const height = size === "lg" ? 32 : 28;
  const content = (
    <>
      {card?.collapsible ? <CanvasChevron expanded={card.open} /> : null}
      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{children}</span>
      {trailing != null ? <span style={{ marginLeft: "auto", flex: "0 0 auto" }}>{trailing}</span> : null}
    </>
  );
  const shared: CSSProperties = {
    minHeight: height,
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: size === "lg" ? "0 14px" : "0 12px",
    fontSize: 12,
    lineHeight: "16px",
    fontWeight: 500,
    color: theme.text.secondary,
    background: theme.bg.elevated,
    borderTopLeftRadius: card?.variant === "borderless" ? 0 : theme.radius.lg,
    borderTopRightRadius: card?.variant === "borderless" ? 0 : theme.radius.lg,
    position: card?.stickyHeader ? "sticky" : "static",
    top: 0,
    zIndex: 1,
    ...style,
  };
  if (card?.collapsible) {
    return (
      <button
        type="button"
        onClick={card.toggle}
        aria-expanded={card.open}
        style={{
          ...shared,
          width: "100%",
          border: 0,
          cursor: "pointer",
          textAlign: "left",
          font: "inherit",
          fontSize: 12,
        }}
      >
        {content}
      </button>
    );
  }
  return <div style={shared}>{content}</div>;
}

export type CardBodyProps = {
  children?: ReactNode;
  style?: CSSProperties;
};

export function CardBody({ children, style }: CardBodyProps) {
  const theme = useHostTheme();
  const card = useContext(CardContext);
  if (card?.collapsible && !card.open) return null;
  const padding = card?.size === "lg" ? 16 : 12;
  return (
    <div
      style={{
        padding,
        color: theme.text.primary,
        fontSize: theme.typography.body.fontSize,
        lineHeight: theme.typography.body.lineHeight,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
