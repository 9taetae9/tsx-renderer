import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useHostTheme } from "./host";
import { colorForTone, type ChartTone } from "./tone";

export type { ChartTone };

export type ChartDataPoint = {
  label: string;
  value: number;
};

export type ChartSeries = {
  name: string;
  data: number[];
  tone?: ChartTone;
};

export type ChartReferenceLine = {
  value: number;
  label?: string;
  tone?: ChartTone;
};

type ValueAxisProps = {
  beginAtZero?: boolean;
  yMin?: number;
  yMax?: number;
  referenceLines?: ChartReferenceLine[];
};

export type BarChartProps = ValueAxisProps & {
  categories?: string[];
  series?: ChartSeries[];
  height?: number;
  stacked?: boolean;
  horizontal?: boolean;
  normalized?: boolean;
  valueSuffix?: string;
  valuePrefix?: string;
  showValues?: boolean;
  style?: CSSProperties;
};

export type LineChartProps = ValueAxisProps & {
  categories?: string[];
  series?: ChartSeries[];
  height?: number;
  fill?: boolean;
  valueSuffix?: string;
  valuePrefix?: string;
  showValues?: boolean;
  showHoverGuide?: boolean;
  style?: CSSProperties;
};

export type PieChartProps = {
  data?: Array<ChartDataPoint & { tone?: ChartTone }>;
  size?: number;
  donut?: boolean;
  style?: CSSProperties;
};

function useChartWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  const digits = Number.isInteger(value) || abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function formatValue(value: number, prefix: string, suffix: string): string {
  return `${prefix}${formatNumber(value)}${suffix}`;
}

function computeDomain(
  values: number[],
  options: { beginAtZero: boolean; yMin?: number; yMax?: number; fixed: boolean },
): { min: number; max: number } {
  const finite = values.filter((value) => Number.isFinite(value));
  let min = finite.length > 0 ? Math.min(...finite) : 0;
  let max = finite.length > 0 ? Math.max(...finite) : 1;
  if (options.fixed) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  } else if (options.yMin != null) {
    min = options.yMin;
    if (options.yMax != null) max = options.yMax;
  } else if (options.beginAtZero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
    if (options.yMax != null) max = options.yMax;
  } else {
    if (options.yMax != null) max = options.yMax;
    const pad = (max - min) * 0.08 || 1;
    min -= pad;
    max += pad;
  }
  if (!(max > min)) max = min + 1;
  return { min, max };
}

function Legend({
  items,
  onHover,
}: {
  items: Array<{ name: string; color: string }>;
  onHover?: (index: number | null) => void;
}) {
  const theme = useHostTheme();
  if (items.length < 2 && !onHover) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 8 }}>
      {items.map((item, index) => (
        <div
          key={`${item.name}-${index}`}
          onMouseEnter={onHover ? () => onHover(index) : undefined}
          onMouseLeave={onHover ? () => onHover(null) : undefined}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, color: theme.text.secondary, fontSize: 12 }}
        >
          <span style={{ width: 8, height: 8, background: item.color, borderRadius: 2, flex: "0 0 auto" }} />
          {item.name}
        </div>
      ))}
    </div>
  );
}

function seriesColor(
  series: ChartSeries,
  index: number,
  sequence: readonly string[],
  palette: Parameters<typeof colorForTone>[0],
): string {
  if (series.tone) return colorForTone(palette, series.tone);
  return sequence[index % sequence.length] ?? sequence[0] ?? palette.blue;
}

export function BarChart({
  categories = [],
  series = [],
  height = 240,
  stacked = false,
  horizontal = false,
  normalized = false,
  valueSuffix = "",
  valuePrefix = "",
  showValues,
  beginAtZero = true,
  yMin,
  yMax,
  referenceLines = [],
  style,
}: BarChartProps) {
  const theme = useHostTheme();
  const { ref, width } = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const isStacked = stacked || normalized;
  const prefix = normalized ? "" : valuePrefix;
  const suffix = normalized && valueSuffix === "" ? "%" : valueSuffix;
  const roughSpan = horizontal ? Math.max(height, categories.length * 28) : Math.max(width - 72, 0);
  const roughBand = roughSpan / Math.max(categories.length, 1);
  const autoLabels = !isStacked && series.length === 1 && categories.length > 0 && categories.length <= 8;
  const labelRoom = horizontal ? roughBand >= 18 : roughBand >= 48;
  const showLabels = showValues === true ? true : showValues === false ? false : autoLabels && labelRoom;
  const palette = theme.chart.palette;
  const sequence = theme.chart.sequence;
  const colors = series.map((item, index) => seriesColor(item, index, sequence, palette));
  const categoryColors =
    series.length === 1 && !series[0]?.tone
      ? categories.map((_, index) => sequence[index % sequence.length] ?? palette.blue)
      : null;

  const prepared = categories.map((_, categoryIndex) => {
    const raw = series.map((item) => item.data[categoryIndex] ?? 0);
    const total = raw.reduce((sum, value) => sum + Math.abs(value), 0);
    const values = normalized
      ? raw.map((value) => (total === 0 ? 0 : (value / raw.reduce((sum, entry) => sum + entry, 0) || 0) * 100))
      : raw;
    return values;
  });

  const flat: number[] = [];
  if (isStacked) {
    prepared.forEach((values) => {
      let positive = 0;
      let negative = 0;
      values.forEach((value) => {
        if (value >= 0) positive += value;
        else negative += value;
      });
      flat.push(positive, negative);
    });
  } else {
    prepared.forEach((values) => values.forEach((value) => flat.push(value)));
  }
  if (!normalized) referenceLines.forEach((line) => flat.push(line.value));
  const domain = normalized
    ? { min: 0, max: 100 }
    : computeDomain(flat, { beginAtZero, yMin, yMax, fixed: isStacked });

  const labelSpace = horizontal
    ? Math.min(140, Math.max(48, ...categories.map((label) => label.length * 7), 48))
    : Math.max(36, formatValue(domain.max, prefix, suffix).length * 7 + 8);
  const padding = {
    top: showLabels && !horizontal ? 22 : 12,
    right: 12,
    bottom: horizontal ? 28 : 32,
    left: horizontal ? labelSpace : labelSpace,
  };
  const plotW = Math.max(10, width - padding.left - padding.right);
  const plotH = Math.max(10, (horizontal ? Math.max(height, categories.length * 28 + 48) : height) - padding.top - padding.bottom);
  const svgHeight = padding.top + plotH + padding.bottom;
  const scale = (value: number) => {
    const ratio = (value - domain.min) / (domain.max - domain.min);
    return horizontal ? padding.left + ratio * plotW : padding.top + (1 - ratio) * plotH;
  };
  const ticks = Array.from({ length: 5 }, (_, index) => domain.min + ((domain.max - domain.min) * index) / 4);
  const band = (horizontal ? plotH : plotW) / Math.max(categories.length, 1);

  const bars: ReactNode[] = [];
  categories.forEach((_, categoryIndex) => {
    const values = prepared[categoryIndex] ?? [];
    if (isStacked) {
      let positive = 0;
      let negative = 0;
      values.forEach((value, seriesIndex) => {
        const start = value >= 0 ? positive : negative;
        const end = start + value;
        if (value >= 0) positive = end;
        else negative = end;
        const color = colors[seriesIndex] ?? palette.blue;
        if (horizontal) {
          const y = padding.top + categoryIndex * band + band * 0.18;
          const x = Math.min(scale(start), scale(end));
          bars.push(
            <rect
              key={`${categoryIndex}-${seriesIndex}`}
              x={x}
              y={y}
              width={Math.max(0, Math.abs(scale(end) - scale(start)))}
              height={band * 0.64}
              fill={color}
            />,
          );
        } else {
          const x = padding.left + categoryIndex * band + band * 0.18;
          const y = Math.min(scale(start), scale(end));
          bars.push(
            <rect
              key={`${categoryIndex}-${seriesIndex}`}
              x={x}
              y={y}
              width={band * 0.64}
              height={Math.max(0, Math.abs(scale(end) - scale(start)))}
              fill={color}
            />,
          );
        }
      });
    } else {
      values.forEach((value, seriesIndex) => {
        const color = categoryColors?.[categoryIndex] ?? colors[seriesIndex] ?? palette.blue;
        const slot = band / Math.max(series.length, 1);
        if (horizontal) {
          const y = padding.top + categoryIndex * band + seriesIndex * slot + slot * 0.16;
          const x = Math.min(scale(0), scale(value));
          bars.push(
            <rect
              key={`${categoryIndex}-${seriesIndex}`}
              x={domain.min <= 0 ? x : padding.left}
              y={y}
              width={Math.max(0, Math.abs(scale(value) - scale(Math.max(domain.min, 0))))}
              height={slot * 0.68}
              fill={color}
            />,
          );
          if (showLabels) {
            bars.push(
              <text
                key={`label-${categoryIndex}-${seriesIndex}`}
                x={scale(value) + (value >= 0 ? 4 : -4)}
                y={y + slot * 0.34}
                fill={theme.text.secondary}
                fontSize="11"
                dominantBaseline="middle"
                textAnchor={value >= 0 ? "start" : "end"}
              >
                {formatValue(value, prefix, suffix)}
              </text>,
            );
          }
        } else {
          const x = padding.left + categoryIndex * band + seriesIndex * slot + slot * 0.16;
          const y = Math.min(scale(Math.max(domain.min, 0)), scale(value));
          const barHeight = Math.max(0, Math.abs(scale(value) - scale(Math.max(domain.min, 0))));
          bars.push(
            <rect key={`${categoryIndex}-${seriesIndex}`} x={x} y={y} width={slot * 0.68} height={barHeight} fill={color} />,
          );
          if (showLabels) {
            bars.push(
              <text
                key={`label-${categoryIndex}-${seriesIndex}`}
                x={x + slot * 0.34}
                y={value >= 0 ? y - 4 : y + barHeight + 12}
                fill={theme.text.secondary}
                fontSize="11"
                textAnchor="middle"
              >
                {formatValue(value, prefix, suffix)}
              </text>,
            );
          }
        }
      });
    }
  });

  const zero = scale(Math.min(domain.max, Math.max(domain.min, 0)));

  return (
    <div ref={ref} style={{ position: "relative", minWidth: 0, width: "100%", ...style }}>
      {width > 0 ? (
        <svg
          width="100%"
          height={svgHeight}
          viewBox={`0 0 ${width} ${svgHeight}`}
          role="img"
          aria-labelledby={titleId}
          style={{ display: "block", maxWidth: "100%" }}
        >
          <title id={titleId}>{series.map((item) => item.name).join(", ") || "Bar chart"}</title>
          {ticks.map((tick) => {
            const position = scale(tick);
            const label = formatValue(tick, prefix, suffix);
            return horizontal ? (
              <g key={tick}>
                <line x1={position} x2={position} y1={padding.top} y2={padding.top + plotH} stroke={theme.stroke.tertiary} />
                <text x={position} y={padding.top + plotH + 16} fill={theme.text.tertiary} fontSize="11" textAnchor="middle">
                  {label}
                </text>
              </g>
            ) : (
              <g key={tick}>
                <line x1={padding.left} x2={padding.left + plotW} y1={position} y2={position} stroke={theme.stroke.tertiary} />
                <text x={padding.left - 6} y={position + 3} fill={theme.text.tertiary} fontSize="11" textAnchor="end">
                  {label}
                </text>
              </g>
            );
          })}
          {domain.min < 0 && domain.max > 0 ? (
            horizontal ? (
              <line x1={zero} x2={zero} y1={padding.top} y2={padding.top + plotH} stroke={theme.stroke.secondary} />
            ) : (
              <line x1={padding.left} x2={padding.left + plotW} y1={zero} y2={zero} stroke={theme.stroke.secondary} />
            )
          ) : null}
          {bars}
          {referenceLines.map((line, index) => {
            if (normalized && (line.value < 0 || line.value > 100)) return null;
            const position = scale(line.value);
            const color = line.tone ? colorForTone(palette, line.tone) : palette.neutralLine;
            return horizontal ? (
              <g key={`ref-${index}`}>
                <line x1={position} x2={position} y1={padding.top} y2={padding.top + plotH} stroke={color} strokeDasharray="4 3" />
                {line.label ? (
                  <text x={position + 4} y={padding.top + 12} fill={color} fontSize="11">
                    {line.label}
                  </text>
                ) : null}
              </g>
            ) : (
              <g key={`ref-${index}`}>
                <line x1={padding.left} x2={padding.left + plotW} y1={position} y2={position} stroke={color} strokeDasharray="4 3" />
                {line.label ? (
                  <text x={padding.left + plotW} y={position - 4} fill={color} fontSize="11" textAnchor="end">
                    {line.label}
                  </text>
                ) : null}
              </g>
            );
          })}
          {categories.map((category, index) => {
            const hit = horizontal
              ? { x: padding.left, y: padding.top + index * band, w: plotW, h: band }
              : { x: padding.left + index * band, y: padding.top, w: band, h: plotH };
            const labelX = horizontal ? padding.left - 8 : padding.left + index * band + band / 2;
            const labelY = horizontal ? padding.top + index * band + band / 2 : padding.top + plotH + 16;
            return (
              <g key={category}>
                <text
                  x={labelX}
                  y={labelY}
                  fill={theme.text.tertiary}
                  fontSize="11"
                  textAnchor={horizontal ? "end" : band < 52 ? "end" : "middle"}
                  dominantBaseline={horizontal ? "middle" : "auto"}
                  transform={
                    !horizontal && band < 52 ? `rotate(-40 ${labelX} ${labelY})` : undefined
                  }
                >
                  {category}
                </text>
                <rect
                  x={hit.x}
                  y={hit.y}
                  width={hit.w}
                  height={hit.h}
                  fill="transparent"
                  onMouseEnter={(event) => {
                    const bounds = (event.currentTarget.ownerSVGElement ?? event.currentTarget).getBoundingClientRect();
                    setHover(index);
                    event.currentTarget.dataset.tipx = String(event.clientX - bounds.left);
                    event.currentTarget.dataset.tipy = String(event.clientY - bounds.top);
                  }}
                  onMouseMove={(event) => {
                    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (!bounds) return;
                    event.currentTarget.dataset.tipx = String(event.clientX - bounds.left);
                    event.currentTarget.dataset.tipy = String(event.clientY - bounds.top);
                    setHover(index);
                  }}
                  onMouseLeave={() => setHover(null)}
                />
              </g>
            );
          })}
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      {hover != null ? (
        <div
          style={{
            marginTop: 8,
            padding: "6px 8px",
            border: `1px solid ${theme.stroke.secondary}`,
            borderRadius: theme.radius.sm,
            background: theme.bg.elevated,
            color: theme.text.primary,
            fontSize: 12,
            display: "flex",
            flexWrap: "wrap",
            gap: "4px 12px",
          }}
        >
          <span style={{ color: theme.text.secondary }}>{categories[hover]}</span>
          {series.map((item, index) => (
            <span key={item.name}>
              {item.name}: {formatValue(prepared[hover]?.[index] ?? 0, prefix, suffix)}
            </span>
          ))}
        </div>
      ) : null}
      <Legend items={series.map((item, index) => ({ name: item.name, color: colors[index] ?? palette.blue }))} />
    </div>
  );
}

export function LineChart({
  categories = [],
  series = [],
  height = 240,
  fill = false,
  valueSuffix = "",
  valuePrefix = "",
  showValues = false,
  showHoverGuide = true,
  beginAtZero = true,
  yMin,
  yMax,
  referenceLines = [],
  style,
}: LineChartProps) {
  const theme = useHostTheme();
  const { ref, width } = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const palette = theme.chart.palette;
  const colors = series.map((item, index) => seriesColor(item, index, theme.chart.sequence, palette));
  const flat = series.flatMap((item) => item.data);
  referenceLines.forEach((line) => flat.push(line.value));
  const domain = computeDomain(flat, { beginAtZero, yMin, yMax, fixed: false });
  const padding = { top: 16, right: 16, bottom: 32, left: Math.max(40, formatValue(domain.max, valuePrefix, valueSuffix).length * 7 + 8) };
  const plotW = Math.max(10, width - padding.left - padding.right);
  const plotH = Math.max(10, height - padding.top - padding.bottom);
  const svgHeight = height;
  const xAt = (index: number) =>
    categories.length <= 1 ? padding.left + plotW / 2 : padding.left + (index / Math.max(categories.length - 1, 1)) * plotW;
  const yAt = (value: number) => padding.top + (1 - (value - domain.min) / (domain.max - domain.min)) * plotH;
  const ticks = Array.from({ length: 5 }, (_, index) => domain.min + ((domain.max - domain.min) * index) / 4);
  const baseline = yAt(Math.min(domain.max, Math.max(domain.min, 0)));

  return (
    <div ref={ref} style={{ position: "relative", minWidth: 0, width: "100%", ...style }}>
      {width > 0 ? (
        <svg width="100%" height={svgHeight} viewBox={`0 0 ${width} ${svgHeight}`} role="img" aria-labelledby={titleId} style={{ display: "block" }}>
          <title id={titleId}>{series.map((item) => item.name).join(", ") || "Line chart"}</title>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={padding.left} x2={padding.left + plotW} y1={yAt(tick)} y2={yAt(tick)} stroke={theme.stroke.tertiary} />
              <text x={padding.left - 6} y={yAt(tick) + 3} fill={theme.text.tertiary} fontSize="11" textAnchor="end">
                {formatValue(tick, valuePrefix, valueSuffix)}
              </text>
            </g>
          ))}
          {series.map((item, seriesIndex) => {
            const color = colors[seriesIndex] ?? palette.blue;
            const points = categories.map((_, index) => `${xAt(index)},${yAt(item.data[index] ?? 0)}`).join(" ");
            const area =
              categories.length > 0
                ? `M ${xAt(0)} ${baseline} ` +
                  categories.map((_, index) => `L ${xAt(index)} ${yAt(item.data[index] ?? 0)}`).join(" ") +
                  ` L ${xAt(categories.length - 1)} ${baseline} Z`
                : "";
            return (
              <g key={item.name}>
                {fill && area ? <path d={area} fill={color} fillOpacity={0.16} stroke="none" /> : null}
                <polyline points={points} fill="none" stroke={color} strokeWidth={1.6} />
                {categories.map((_, index) => (
                  <circle key={index} cx={xAt(index)} cy={yAt(item.data[index] ?? 0)} r={3} fill={color} />
                ))}
                {showValues && categories.length <= 20
                  ? categories.map((_, index) => (
                      <text
                        key={`value-${index}`}
                        x={xAt(index)}
                        y={yAt(item.data[index] ?? 0) - 8}
                        fill={theme.text.secondary}
                        fontSize="11"
                        textAnchor="middle"
                      >
                        {formatValue(item.data[index] ?? 0, valuePrefix, valueSuffix)}
                      </text>
                    ))
                  : null}
              </g>
            );
          })}
          {referenceLines.map((line, index) => {
            const color = line.tone ? colorForTone(palette, line.tone) : palette.neutralLine;
            return (
              <g key={`ref-${index}`}>
                <line
                  x1={padding.left}
                  x2={padding.left + plotW}
                  y1={yAt(line.value)}
                  y2={yAt(line.value)}
                  stroke={color}
                  strokeDasharray="4 3"
                />
                {line.label ? (
                  <text x={padding.left + plotW} y={yAt(line.value) - 4} fill={color} fontSize="11" textAnchor="end">
                    {line.label}
                  </text>
                ) : null}
              </g>
            );
          })}
          {hover != null && showHoverGuide ? (
            <line
              x1={xAt(hover)}
              x2={xAt(hover)}
              y1={padding.top}
              y2={padding.top + plotH}
              stroke={theme.stroke.secondary}
            />
          ) : null}
          {categories.map((category, index) => (
            <text
              key={category}
              x={xAt(index)}
              y={padding.top + plotH + 16}
              fill={theme.text.tertiary}
              fontSize="11"
              textAnchor="middle"
            >
              {category}
            </text>
          ))}
          <rect
            x={padding.left}
            y={padding.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onMouseMove={(event) => {
              const bounds = event.currentTarget.getBoundingClientRect();
              const ratio = plotW === 0 ? 0 : (event.clientX - bounds.left) / bounds.width;
              const index =
                categories.length <= 1
                  ? 0
                  : Math.max(0, Math.min(categories.length - 1, Math.round(ratio * (categories.length - 1))));
              setHover(index);
            }}
            onMouseLeave={() => setHover(null)}
          />
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      {hover != null ? (
        <div
          style={{
            marginTop: 8,
            padding: "6px 8px",
            border: `1px solid ${theme.stroke.secondary}`,
            borderRadius: theme.radius.sm,
            background: theme.bg.elevated,
            fontSize: 12,
            display: "flex",
            flexWrap: "wrap",
            gap: "4px 12px",
          }}
        >
          <span style={{ color: theme.text.secondary }}>{categories[hover]}</span>
          {series.map((item, index) => (
            <span key={item.name} style={{ color: colors[index] }}>
              {item.name}: {formatValue(item.data[hover] ?? 0, valuePrefix, valueSuffix)}
            </span>
          ))}
        </div>
      ) : null}
      <Legend items={series.map((item, index) => ({ name: item.name, color: colors[index] ?? palette.blue }))} />
    </div>
  );
}

function pieSlicePath(cx: number, cy: number, outer: number, inner: number, start: number, end: number): string {
  const large = end - start > Math.PI ? 1 : 0;
  const point = (radius: number, angle: number) => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  const [x1, y1] = point(outer, start);
  const [x2, y2] = point(outer, end);
  if (inner <= 0) {
    return `M ${cx} ${cy} L ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} Z`;
  }
  const [x3, y3] = point(inner, end);
  const [x4, y4] = point(inner, start);
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`;
}

export function PieChart({ data = [], size = 200, donut = false, style }: PieChartProps) {
  const theme = useHostTheme();
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const total = data.reduce((sum, point) => sum + (Number.isFinite(point.value) ? Math.max(0, point.value) : 0), 0);
  let angle = -Math.PI / 2;
  const slices = data.map((point, index) => {
    const value = Number.isFinite(point.value) ? Math.max(0, point.value) : 0;
    const sweep = total === 0 ? 0 : (value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    const color = point.tone
      ? colorForTone(theme.chart.palette, point.tone)
      : (theme.chart.sequence[index % theme.chart.sequence.length] ?? theme.chart.palette.blue);
    return { ...point, value, start, end: angle, color };
  });
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 8;
  const inner = donut ? outer * 0.62 : 0;
  const active = hover == null ? null : slices[hover];

  return (
    <div style={{ minWidth: 0, ...style }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-labelledby={titleId} style={{ display: "block" }}>
        <title id={titleId}>{data.map((point) => point.label).join(", ") || "Pie chart"}</title>
        {slices.map((slice, index) => {
          if (slice.end - slice.start <= 0) return null;
          const popped = hover === index;
          const radius = outer + (popped ? 6 : 0);
          const full = slice.end - slice.start >= Math.PI * 2 - 0.0001;
          const opacity = hover == null || hover === index ? 1 : 0.45;
          if (full) {
            return (
              <g key={slice.label} opacity={opacity} onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)}>
                <circle cx={cx} cy={cy} r={radius} fill={slice.color} />
                {inner > 0 ? <circle cx={cx} cy={cy} r={inner} fill={theme.bg.editor} /> : null}
              </g>
            );
          }
          return (
            <path
              key={slice.label}
              d={pieSlicePath(cx, cy, radius, inner, slice.start, slice.end)}
              fill={slice.color}
              opacity={opacity}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
        {donut ? (
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={theme.text.primary}
            fontSize="16"
            fontWeight={590}
          >
            {formatNumber(total)}
          </text>
        ) : null}
      </svg>
      {active ? (
        <div style={{ marginTop: 8, fontSize: 12, color: theme.text.secondary }}>
          {active.label}: {formatNumber(active.value)} ({total === 0 ? "0" : formatNumber((active.value / total) * 100)}%)
        </div>
      ) : null}
      <Legend
        items={slices.map((slice) => ({ name: slice.label, color: slice.color }))}
        onHover={setHover}
      />
    </div>
  );
}
