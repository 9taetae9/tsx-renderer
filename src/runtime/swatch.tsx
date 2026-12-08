import type { CSSProperties } from "react";
import { useHostTheme } from "./host";
import type { Color } from "./tokens";

export type SwatchProps = {
  color: Color;
  style?: CSSProperties;
};

export function Swatch({ color, style }: SwatchProps) {
  const theme = useHostTheme();
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 24,
        height: 24,
        borderRadius: theme.radius.sm,
        background: theme.category[color],
        flex: "0 0 auto",
        ...style,
      }}
    />
  );
}
