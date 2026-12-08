import type { ChartPalette } from "./tokens";

export type ChartTone = "success" | "danger" | "warning" | "info" | "neutral";

export function colorForTone(palette: ChartPalette, tone: ChartTone): string {
  switch (tone) {
    case "success":
      return palette.green;
    case "danger":
      return palette.darkAmber;
    case "warning":
      return palette.goldenYellow;
    case "info":
      return palette.blue;
    case "neutral":
      return palette.muted;
  }
}
