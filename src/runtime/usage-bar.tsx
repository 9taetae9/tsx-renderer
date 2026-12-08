import type { CSSProperties, ReactNode } from "react";
import { useHostTheme } from "./host";
import { usageColorSequence, type Color } from "./tokens";

export interface UsageBarSegment {
  readonly id: string;
  readonly value: number;
  readonly color?: Color;
}

export type UsageBarProps = {
  readonly segments: readonly UsageBarSegment[];
  readonly total: number;
  readonly topLeftLabel?: ReactNode;
  readonly topRightLabel?: ReactNode;
  readonly style?: CSSProperties;
};

export function UsageBar({ segments, total, topLeftLabel, topRightLabel, style }: UsageBarProps) {
  const theme = useHostTheme();
  const weights = segments.map((segment) =>
    Number.isFinite(segment.value) && segment.value > 0 ? segment.value : 0,
  );
  const sum = weights.reduce((totalValue, value) => totalValue + value, 0);
  const safeTotal = Number.isFinite(total) ? total : 0;
  const remainder = Math.max(0, safeTotal - sum);
  const denominator = sum + remainder || 1;
  return (
    <div style={{ minWidth: 0, ...style }}>
      {topLeftLabel != null || topRightLabel != null ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 6,
            fontSize: 12,
            lineHeight: "16px",
            color: theme.text.secondary,
          }}
        >
          <span>{topLeftLabel}</span>
          <span>{topRightLabel}</span>
        </div>
      ) : null}
      <div
        style={{
          display: "flex",
          height: 8,
          borderRadius: theme.radius.full,
          overflow: "hidden",
          background: theme.fill.tertiary,
        }}
      >
        {segments.map((segment, index) => {
          const weight = weights[index] ?? 0;
          if (weight <= 0) return null;
          const colorName = segment.color ?? usageColorSequence[index % usageColorSequence.length] ?? "gray";
          return (
            <div
              key={segment.id}
              style={{
                width: `${(weight / denominator) * 100}%`,
                background: theme.category[colorName],
              }}
            />
          );
        })}
        {remainder > 0 ? <div style={{ width: `${(remainder / denominator) * 100}%` }} /> : null}
      </div>
    </div>
  );
}
