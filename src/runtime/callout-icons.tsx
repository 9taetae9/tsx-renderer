import type { JSX } from "react";

type CalloutToneIconGlyph = "info" | "warning" | "circles-check" | "exclamation-circle";
type CalloutToneForIcon = "info" | "success" | "warning" | "danger" | "neutral";

export const calloutToneIconGlyph: Record<Exclude<CalloutToneForIcon, "neutral">, CalloutToneIconGlyph> = {
  info: "info",
  success: "circles-check",
  warning: "warning",
  danger: "exclamation-circle",
};

function IconFrame({ color, children }: { color: string; children: JSX.Element }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ display: "block", color }}>
      {children}
    </svg>
  );
}

export function CalloutToneIcon({ tone, color }: { tone: CalloutToneForIcon; color: string }) {
  if (tone === "neutral") {
    return (
      <IconFrame color={color}>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </IconFrame>
    );
  }
  const glyph = calloutToneIconGlyph[tone];
  if (glyph === "info") {
    return (
      <IconFrame color={color}>
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2 V11.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="5.1" r="0.8" fill="currentColor" />
        </>
      </IconFrame>
    );
  }
  if (glyph === "circles-check") {
    return (
      <IconFrame color={color}>
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M5.2 8.1 L7.1 10 L10.8 6.1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      </IconFrame>
    );
  }
  if (glyph === "warning") {
    return (
      <IconFrame color={color}>
        <>
          <path d="M8 2.4 L14 13.2 H2 L8 2.4 Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8 6.4 V9.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="11.2" r="0.7" fill="currentColor" />
        </>
      </IconFrame>
    );
  }
  return (
    <IconFrame color={color}>
      <>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.8 V8.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="8" cy="11" r="0.7" fill="currentColor" />
      </>
    </IconFrame>
  );
}
