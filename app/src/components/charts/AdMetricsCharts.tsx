"use client";

import { useId, useState } from "react";

export type ChartTone = "primary" | "accent" | "success" | "warning" | "danger";
type ChartLocale = "en" | "bn";

const TONE_VAR: Record<ChartTone, string> = {
  primary: "var(--primary)",
  accent: "var(--accent)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

const FUNNEL_TONES: readonly ChartTone[] = [
  "primary",
  "accent",
  "success",
  "warning",
  "danger",
];

function resolveToneVar(tone: ChartTone | undefined): string {
  return TONE_VAR[tone ?? "primary"];
}

function localeTag(locale: ChartLocale): string {
  return locale === "bn" ? "bn-BD" : "en-US";
}

function formatNumber(
  value: number,
  locale: ChartLocale,
  maximumFractionDigits = 0
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(localeTag(locale), {
    maximumFractionDigits,
  }).format(safeValue);
}

function formatPercent(value: number, locale: ChartLocale): string {
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  return `${formatNumber(safeValue, locale, 1)}%`;
}

function sanitizeValue(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function truncateLabel(label: string, maxChars: number): string {
  if (label.length <= maxChars) return label;
  return `${label.slice(0, Math.max(1, maxChars - 1))}…`;
}

function ChartEmptyState({
  message,
  minHeight = 180,
}: {
  message: string;
  minHeight?: number;
}) {
  return (
    <div
      role="status"
      className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-warm/40 px-4 py-8 text-center"
      style={{ minHeight }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 72 36"
        className="mb-2 h-8 w-16 text-ink-muted/60"
      >
        <path
          d="M4 28h64M8 22l12-8 10 5 12-13 10 7 12-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 5"
        />
      </svg>
      <p className="max-w-xs text-xs leading-relaxed text-ink-muted">
        {message}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             TrendAreaChart                                 */
/* -------------------------------------------------------------------------- */

export interface TrendPoint {
  label: string;
  value: number;
}

export interface TrendAreaChartProps {
  data: readonly TrendPoint[];
  metricLabel: string;
  locale: ChartLocale;
  formatValue?: (value: number) => string;
  emptyMessage?: string;
  ariaLabel?: string;
  tone?: ChartTone;
  className?: string;
}

function buildSmoothLinePath(
  points: readonly { x: number; y: number }[],
  top: number,
  bottom: number
): string {
  const first = points[0];
  if (!first) return "";
  if (points.length === 1) {
    return `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  }

  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (!p1 || !p2) continue;
    const p0 = points[Math.max(0, i - 1)] ?? p1;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6, top, bottom);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6, top, bottom);

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(
      2
    )} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

export function TrendAreaChart({
  data,
  metricLabel,
  locale,
  formatValue,
  emptyMessage,
  ariaLabel,
  tone = "primary",
  className,
}: TrendAreaChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const rawId = useId();
  const gradientId = `trend-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const width = 640;
  const height = 260;
  const padding = { top: 18, right: 18, bottom: 38, left: 64 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const bottomY = padding.top + innerHeight;
  const topHeadroom = 8;
  const plotTop = padding.top + topHeadroom;
  const plotBottom = bottomY;
  const formatter =
    formatValue ??
    ((value: number) => formatNumber(value, locale, 2));

  const values = data.map((point) => sanitizeValue(point.value));
  const maxValue = values.reduce((max, value) => Math.max(max, value), 0);
  const hasData = data.length > 0 && maxValue > 0;

  if (!hasData) {
    return (
      <div className={className}>
        <ChartEmptyState
          message={
            emptyMessage ??
            (locale === "bn"
              ? "এই মুহূর্তে দেখানোর মতো কোনো তথ্য নেই।"
              : "No data to chart yet.")
          }
        />
      </div>
    );
  }

  const count = data.length;
  const xFor = (index: number): number =>
    count <= 1
      ? padding.left + innerWidth / 2
      : padding.left + (index / (count - 1)) * innerWidth;
  const yFor = (value: number): number =>
    plotBottom -
    (value / maxValue) * Math.max(1, plotBottom - plotTop);

  const points = data.map((point, index) => ({
    x: xFor(index),
    y: yFor(values[index] ?? 0),
    value: values[index] ?? 0,
    label: point.label,
  }));

  const linePath = buildSmoothLinePath(points, plotTop, plotBottom);
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const areaPath =
    linePath && firstPoint && lastPoint
      ? `${linePath} L ${lastPoint.x.toFixed(2)} ${plotBottom.toFixed(
          2
        )} L ${firstPoint.x.toFixed(2)} ${plotBottom.toFixed(2)} Z`
      : "";

  const activePoint =
    activeIndex !== null ? points[activeIndex] ?? null : null;
  const activeLabel =
    activeIndex !== null ? data[activeIndex]?.label ?? metricLabel : "";
  const hitWidth = count > 1 ? innerWidth / (count - 1) : innerWidth;
  const labelStep = count > 8 ? Math.ceil(count / 6) : 1;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className={className}>
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel ?? `${metricLabel} trend chart`}
          className="h-auto w-full overflow-visible"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <title>{ariaLabel ?? `${metricLabel} trend chart`}</title>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                style={{ stopColor: resolveToneVar(tone), stopOpacity: 0.3 }}
              />
              <stop
                offset="100%"
                style={{ stopColor: resolveToneVar(tone), stopOpacity: 0.02 }}
              />
            </linearGradient>
          </defs>

          {ticks.map((fraction) => {
            const y = plotBottom - fraction * (plotBottom - plotTop);
            const tickValue = maxValue * fraction;
            return (
              <g key={fraction}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  strokeWidth={1}
                  strokeDasharray={fraction === 0 ? undefined : "4 6"}
                  style={{ stroke: "var(--border)" }}
                  strokeOpacity={fraction === 0 ? 0.9 : 0.65}
                />
                <text
                  x={padding.left - 10}
                  y={y + 3}
                  textAnchor="end"
                  fontSize={10}
                  style={{ fill: "var(--ink-muted)" }}
                >
                  {formatter(tickValue)}
                </text>
              </g>
            );
          })}

          {points.map((point, index) => {
            if (index % labelStep !== 0 && index !== count - 1) return null;
            return (
              <text
                key={`x-label-${index}`}
                x={point.x}
                y={height - 14}
                textAnchor="middle"
                fontSize={10}
                style={{ fill: "var(--ink-muted)" }}
              >
                {truncateLabel(point.label, 8)}
              </text>
            );
          })}

          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: resolveToneVar(tone) }}
          />

          {activePoint && (
            <>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={plotTop}
                y2={plotBottom}
                strokeWidth={1}
                strokeDasharray="3 4"
                style={{ stroke: resolveToneVar(tone) }}
                strokeOpacity={0.4}
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={8}
                style={{
                  fill: "var(--surface)",
                  stroke: resolveToneVar(tone),
                }}
                strokeWidth={2.5}
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={3}
                style={{ fill: resolveToneVar(tone) }}
              />
            </>
          )}

          {points.map((point, index) => (
            <rect
              key={`hit-${index}`}
              x={point.x - hitWidth / 2}
              y={padding.top}
              width={hitWidth}
              height={innerHeight}
              fill="transparent"
              onMouseEnter={() => setActiveIndex(index)}
              onPointerDown={() => setActiveIndex(index)}
            />
          ))}
        </svg>

        {activePoint && (
          <div
            className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] text-ink shadow-sm"
            style={{
              left: `${clamp((activePoint.x / width) * 100, 12, 88)}%`,
              top: `${(activePoint.y / height) * 100}%`,
              transform: "translate(-50%, calc(-100% - 10px))",
            }}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              {activeLabel}
            </p>
            <p className="tabular-price mt-0.5 text-xs font-semibold text-ink">
              {formatter(activePoint.value)}{" "}
              <span className="font-normal text-ink-muted">{metricLabel}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                           ComparisonBarChart                               */
/* -------------------------------------------------------------------------- */

export interface ComparisonSeries {
  key: string;
  label: string;
  tone?: ChartTone;
}

export interface ComparisonItem {
  label: string;
  values: readonly number[];
  tone?: ChartTone;
}

export interface ComparisonBarChartProps {
  items: readonly ComparisonItem[];
  series: readonly ComparisonSeries[];
  locale: ChartLocale;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  emptyMessage?: string;
  orientation?: "vertical" | "horizontal";
  compact?: boolean;
  className?: string;
}

export function ComparisonBarChart({
  items,
  series,
  locale,
  ariaLabel,
  formatValue,
  emptyMessage,
  orientation = "vertical",
  compact = false,
  className,
}: ComparisonBarChartProps) {
  const [activeItem, setActiveItem] = useState<number | null>(null);
  const [activeSeriesKey, setActiveSeriesKey] = useState<string | null>(null);
  const formatter =
    formatValue ??
    ((value: number) => formatNumber(value, locale, 2));

  const safeItems = items.map((item) => ({
    label: item.label,
    tone: item.tone,
    values: series.map((_, seriesIndex) =>
      sanitizeValue(item.values[seriesIndex] ?? 0)
    ),
  }));
  const maxValue = safeItems.reduce(
    (max, item) =>
      item.values.reduce((itemMax, value) => Math.max(itemMax, value), max),
    0
  );
  const hasData =
    safeItems.length > 0 && series.length > 0 && maxValue > 0;

  if (!hasData) {
    return (
      <div className={className}>
        <ChartEmptyState
          message={
            emptyMessage ??
            (locale === "bn"
              ? "তুলনা করার মতো কোনো তথ্য নেই।"
              : "No comparison data yet.")
          }
          minHeight={compact ? 140 : 180}
        />
      </div>
    );
  }

  const activeItemData =
    activeItem !== null ? safeItems[activeItem] ?? null : null;

  const readoutLabel = activeItemData
    ? activeItemData.label
    : locale === "bn"
      ? "সর্বমোট"
      : "Totals";

  const readoutValues = series.map((entry, seriesIndex) => {
    if (activeItemData) {
      return {
        series: entry,
        value: activeItemData.values[seriesIndex] ?? 0,
      };
    }
    return {
      series: entry,
      value: safeItems.reduce(
        (sum, item) => sum + (item.values[seriesIndex] ?? 0),
        0
      ),
    };
  });

  const isDimmed = (itemIndex: number, seriesKey: string): boolean => {
    if (activeSeriesKey && activeSeriesKey !== seriesKey) return true;
    if (activeItem !== null && activeItem !== itemIndex) return true;
    return false;
  };

  const width = 640;
  let svgHeight = 280;
  if (orientation === "vertical") {
    svgHeight = compact ? 200 : 280;
  } else {
    const rowHeight = compact ? 34 : 46;
    svgHeight = (compact ? 10 : 16) + safeItems.length * rowHeight + (compact ? 12 : 16);
  }

  const legend = (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      {series.map((entry) => {
        const isActive = activeSeriesKey === entry.key;
        return (
          <button
            key={entry.key}
            type="button"
            onMouseEnter={() => setActiveSeriesKey(entry.key)}
            onMouseLeave={() => setActiveSeriesKey(null)}
            onFocus={() => setActiveSeriesKey(entry.key)}
            onBlur={() => setActiveSeriesKey(null)}
            onClick={() =>
              setActiveSeriesKey((current) =>
                current === entry.key ? null : entry.key
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${
              isActive
                ? "border-primary bg-primary/10 text-ink"
                : "border-border bg-surface text-ink-muted"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: resolveToneVar(entry.tone) }}
            />
            {entry.label}
          </button>
        );
      })}
    </div>
  );

  const readout = (
    <div
      className="mt-2 flex min-h-[30px] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-surface-warm/40 px-2.5 py-1.5 text-[11px] text-ink-muted"
      aria-live="polite"
    >
      <span className="font-semibold text-ink">{readoutLabel}</span>
      {readoutValues.map(({ series: entry, value }) => (
        <span key={entry.key} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: resolveToneVar(entry.tone) }}
          />
          <span>{entry.label}:</span>
          <span className="tabular-price font-semibold text-ink">
            {formatter(value)}
          </span>
        </span>
      ))}
    </div>
  );

  if (orientation === "horizontal") {
    const rowHeight = compact ? 34 : 46;
    const topPad = compact ? 10 : 16;
    const leftPad = compact ? 122 : 168;
    const rightPad = 16;
    const innerWidth = width - leftPad - rightPad;
    const barGap = series.length > 1 ? (compact ? 3 : 4) : 0;
    const usableHeight = rowHeight - (compact ? 12 : 16);
    const barHeight = Math.max(
      4,
      (usableHeight - barGap * Math.max(0, series.length - 1)) / series.length
    );
    const groupHeight =
      barHeight * series.length + barGap * Math.max(0, series.length - 1);
    const labelMaxChars = compact ? 15 : 24;

    return (
      <div className={className}>
        {legend}
        <div className="mt-2">
          <svg
            viewBox={`0 0 ${width} ${svgHeight}`}
            role="img"
            aria-label={ariaLabel}
            className="h-auto w-full"
            onMouseLeave={() => setActiveItem(null)}
          >
            <title>{ariaLabel}</title>
            {safeItems.map((item, itemIndex) => {
              const rowTop = topPad + itemIndex * rowHeight;
              const rowCenter = rowTop + rowHeight / 2;
              const groupTop = rowTop + (rowHeight - groupHeight) / 2;
              const itemTooltip = `${item.label} — ${series
                .map(
                  (entry, seriesIndex) =>
                    `${entry.label}: ${formatter(
                      item.values[seriesIndex] ?? 0
                    )}`
                )
                .join(" · ")}`;
              return (
                <g
                  key={`${item.label}-${itemIndex}`}
                  onMouseEnter={() => setActiveItem(itemIndex)}
                  onPointerDown={() => setActiveItem(itemIndex)}
                >
                  <title>{itemTooltip}</title>
                  <rect
                    x={0}
                    y={rowTop}
                    width={width}
                    height={rowHeight}
                    fill="transparent"
                    style={
                      activeItem === itemIndex
                        ? { fill: "var(--surface-warm)" }
                        : undefined
                    }
                    fillOpacity={activeItem === itemIndex ? 0.5 : 0}
                  />
                  <text
                    x={leftPad - 10}
                    y={rowCenter + 3.5}
                    textAnchor="end"
                    fontSize={compact ? 10 : 11}
                    style={{ fill: "var(--ink)" }}
                  >
                    {truncateLabel(item.label, labelMaxChars)}
                  </text>
                  {series.map((entry, seriesIndex) => {
                    const value = item.values[seriesIndex] ?? 0;
                    const barWidth =
                      value > 0
                        ? Math.max(3, (value / maxValue) * innerWidth)
                        : 0;
                    const y = groupTop + seriesIndex * (barHeight + barGap);
                    const tone = item.tone ?? entry.tone;
                    return (
                      <rect
                        key={entry.key}
                        x={leftPad}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx={Math.min(4, barHeight / 2)}
                        style={{ fill: resolveToneVar(tone) }}
                        opacity={
                          isDimmed(itemIndex, entry.key) ? 0.25 : 1
                        }
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
        {readout}
      </div>
    );
  }

  const topPad = compact ? 14 : 18;
  const bottomPad = compact ? 30 : 42;
  const leftPad = compact ? 44 : 54;
  const rightPad = 14;
  const plotWidth = width - leftPad - rightPad;
  const plotHeight = svgHeight - topPad - bottomPad;
  const plotBottom = topPad + plotHeight;
  const groupWidth = plotWidth / safeItems.length;
  const groupInnerWidth = groupWidth * (safeItems.length > 6 ? 0.72 : 0.64);
  const barGap =
    series.length > 1 ? Math.min(compact ? 3 : 4, groupInnerWidth * 0.08) : 0;
  const barWidth = Math.max(
    2,
    (groupInnerWidth - barGap * Math.max(0, series.length - 1)) /
      series.length
  );
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const axisLabelMaxChars = safeItems.length > 5 ? 8 : 14;

  return (
    <div className={className}>
      {legend}
      <div className="mt-2">
        <svg
          viewBox={`0 0 ${width} ${svgHeight}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full"
          onMouseLeave={() => setActiveItem(null)}
        >
          <title>{ariaLabel}</title>
          {ticks.map((fraction) => {
            const y = plotBottom - fraction * plotHeight;
            return (
              <g key={fraction}>
                <line
                  x1={leftPad}
                  x2={width - rightPad}
                  y1={y}
                  y2={y}
                  strokeWidth={1}
                  strokeDasharray={fraction === 0 ? undefined : "4 6"}
                  style={{ stroke: "var(--border)" }}
                  strokeOpacity={fraction === 0 ? 0.9 : 0.6}
                />
                <text
                  x={leftPad - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize={9}
                  style={{ fill: "var(--ink-muted)" }}
                >
                  {formatter(maxValue * fraction)}
                </text>
              </g>
            );
          })}
          {safeItems.map((item, itemIndex) => {
            const groupCenter = leftPad + itemIndex * groupWidth + groupWidth / 2;
            const barsWidth =
              barWidth * series.length +
              barGap * Math.max(0, series.length - 1);
            const groupStart = groupCenter - barsWidth / 2;
            const itemTooltip = `${item.label} — ${series
              .map(
                (entry, seriesIndex) =>
                  `${entry.label}: ${formatter(item.values[seriesIndex] ?? 0)}`
              )
              .join(" · ")}`;
            return (
              <g
                key={`${item.label}-${itemIndex}`}
                onMouseEnter={() => setActiveItem(itemIndex)}
                onPointerDown={() => setActiveItem(itemIndex)}
              >
                <title>{itemTooltip}</title>
                {series.map((entry, seriesIndex) => {
                  const value = item.values[seriesIndex] ?? 0;
                  const barHeight =
                    value > 0
                      ? Math.max(2, (value / maxValue) * plotHeight)
                      : 0;
                  const x = groupStart + seriesIndex * (barWidth + barGap);
                  const y = plotBottom - barHeight;
                  const tone = item.tone ?? entry.tone;
                  return (
                    <rect
                      key={entry.key}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={Math.min(3, barWidth / 2)}
                      style={{ fill: resolveToneVar(tone) }}
                      opacity={isDimmed(itemIndex, entry.key) ? 0.25 : 1}
                    />
                  );
                })}
                <text
                  x={groupCenter}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  fontSize={compact ? 9 : 10}
                  style={{ fill: "var(--ink-muted)" }}
                >
                  {truncateLabel(item.label, axisLabelMaxChars)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {readout}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                           PlacementDonutChart                              */
/* -------------------------------------------------------------------------- */

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  tone?: ChartTone;
}

export interface PlacementDonutChartProps {
  slices: readonly DonutSlice[];
  locale: ChartLocale;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  emptyMessage?: string;
  centerCaption?: string;
  className?: string;
}

const DONUT_TONES: readonly ChartTone[] = [
  "primary",
  "accent",
  "success",
  "warning",
];

export function PlacementDonutChart({
  slices,
  locale,
  ariaLabel,
  formatValue,
  emptyMessage,
  centerCaption,
  className,
}: PlacementDonutChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const formatter =
    formatValue ??
    ((value: number) => formatNumber(value, locale, 2));

  const safeSlices = slices.map((slice, index) => ({
    key: slice.key,
    label: slice.label,
    value: sanitizeValue(slice.value),
    tone:
      slice.tone ??
      DONUT_TONES[index % DONUT_TONES.length] ??
      "primary",
  }));
  const total = safeSlices.reduce((sum, slice) => sum + slice.value, 0);
  const hasData = safeSlices.length > 0 && total > 0;

  if (!hasData) {
    return (
      <div className={className}>
        <ChartEmptyState
          message={
            emptyMessage ??
            (locale === "bn"
              ? "শেয়ার দেখানোর মতো কোনো তথ্য নেই।"
              : "No share breakdown yet.")
          }
        />
      </div>
    );
  }

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const positiveSlices = safeSlices.filter((slice) => slice.value > 0);
  const gap = positiveSlices.length > 1 ? 2.5 : 0;
  let cumulativeFraction = 0;
  const arcs = positiveSlices.map((slice) => {
    const fraction = slice.value / total;
    const arcLength = Math.max(0, fraction * circumference - gap);
    const dashOffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;
    return {
      ...slice,
      fraction,
      arcLength,
      dashOffset,
    };
  });

  const activeSlice =
    activeKey !== null
      ? safeSlices.find((slice) => slice.key === activeKey) ?? null
      : null;

  return (
    <div className={className}>
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          <svg
            viewBox="0 0 200 200"
            role="img"
            aria-label={ariaLabel}
            className="h-full w-full"
          >
            <title>{ariaLabel}</title>
            <circle
              cx={100}
              cy={100}
              r={radius}
              fill="none"
              strokeWidth={24}
              style={{ stroke: "var(--border)" }}
              strokeOpacity={0.3}
            />
            <g transform="rotate(-90 100 100)">
              {arcs.map((arc) => {
                const isActive = activeKey === arc.key;
                const isDimmed = activeKey !== null && !isActive;
                return (
                  <circle
                    key={arc.key}
                    cx={100}
                    cy={100}
                    r={radius}
                    fill="none"
                    strokeWidth={isActive ? 30 : 24}
                    strokeDasharray={`${arc.arcLength.toFixed(
                      2
                    )} ${circumference.toFixed(2)}`}
                    strokeDashoffset={arc.dashOffset.toFixed(2)}
                    strokeLinecap={positiveSlices.length > 1 ? "butt" : "round"}
                    style={{ stroke: resolveToneVar(arc.tone) }}
                    opacity={isDimmed ? 0.3 : 1}
                    className="transition-[stroke-width,opacity] duration-150"
                    onMouseEnter={() => setActiveKey(arc.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onPointerDown={() => setActiveKey(arc.key)}
                  >
                    <title>{`${arc.label}: ${formatter(
                      arc.value
                    )} (${formatPercent(arc.fraction * 100, locale)})`}</title>
                  </circle>
                );
              })}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <span className="line-clamp-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              {activeSlice
                ? activeSlice.label
                : centerCaption ??
                  (locale === "bn" ? "মোট" : "Total")}
            </span>
            <span className="tabular-price mt-0.5 font-display text-lg font-semibold text-ink">
              {formatter(activeSlice ? activeSlice.value : total)}
            </span>
            <span className="mt-0.5 text-[10px] text-ink-muted">
              {activeSlice
                ? formatPercent((activeSlice.value / total) * 100, locale)
                : formatPercent(100, locale)}
            </span>
          </div>
        </div>

        <ul className="w-full min-w-0 flex-1 space-y-2">
          {safeSlices.map((slice) => {
            const share =
              total > 0 ? (slice.value / total) * 100 : 0;
            const isActive = activeKey === slice.key;
            return (
              <li key={slice.key}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveKey(slice.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onFocus={() => setActiveKey(slice.key)}
                  onBlur={() => setActiveKey(null)}
                  onClick={() =>
                    setActiveKey((current) =>
                      current === slice.key ? null : slice.key
                    )
                  }
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                    isActive
                      ? "border-primary bg-surface-warm"
                      : "border-border bg-surface"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: resolveToneVar(slice.tone) }}
                    />
                    <span className="truncate font-medium text-ink">
                      {slice.label}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="tabular-price block font-semibold text-ink">
                      {formatter(slice.value)}
                    </span>
                    <span className="tabular-price block text-[10px] text-ink-muted">
                      {formatPercent(share, locale)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                          ConversionFunnelChart                             */
/* -------------------------------------------------------------------------- */

export interface FunnelStep {
  key?: string;
  label: string;
  value: number;
  tone?: ChartTone;
}

export interface ConversionFunnelChartProps {
  steps: readonly FunnelStep[];
  locale: ChartLocale;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  emptyMessage?: string;
  compact?: boolean;
  className?: string;
}

function badgeWidth(text: string, fontSize: number): number {
  return Math.max(34, text.length * fontSize * 0.58 + 16);
}

export function ConversionFunnelChart({
  steps,
  locale,
  ariaLabel,
  formatValue,
  emptyMessage,
  compact = false,
  className,
}: ConversionFunnelChartProps) {
  const formatter =
    formatValue ??
    ((value: number) => formatNumber(value, locale, 2));

  const safeSteps = steps.map((step) => ({
    key: step.key ?? step.label,
    label: step.label,
    value: sanitizeValue(step.value),
    tone: step.tone,
  }));
  const maxValue = safeSteps.reduce(
    (max, step) => Math.max(max, step.value),
    0
  );

  if (safeSteps.length === 0 || maxValue <= 0) {
    return (
      <div className={className}>
        <ChartEmptyState
          message={
            emptyMessage ??
            (locale === "bn"
              ? "ফানেল দেখানোর মতো কোনো তথ্য নেই।"
              : "No funnel data yet.")
          }
          minHeight={compact ? 140 : 180}
        />
      </div>
    );
  }

  const width = 640;
  const topPad = 4;
  const bottomPad = 6;
  const rowHeight = compact ? 62 : 80;
  const height = topPad + safeSteps.length * rowHeight + bottomPad;
  const barHeight = compact ? 14 : 20;

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="h-auto w-full"
      >
        <title>{ariaLabel}</title>
        {safeSteps.map((step, index) => {
          const rowTop = topPad + index * rowHeight;
          const previousStep = index > 0 ? safeSteps[index - 1] : undefined;
          const previousValue = previousStep?.value ?? 0;
          const stepRate =
            previousValue > 0 ? (step.value / previousValue) * 100 : 0;
          const dropOff = previousValue > 0 ? Math.max(0, 100 - stepRate) : 0;
          const barWidth =
            step.value > 0
              ? Math.max(6, (step.value / maxValue) * width)
              : 0;
          const tone =
            step.tone ??
            FUNNEL_TONES[index % FUNNEL_TONES.length] ??
            "primary";
          const barY = rowTop + (compact ? 19 : 22);
          const badgeY = rowTop + (compact ? 40 : 52);
          const badgeHeight = 18;
          const badgeFont = 10;

          const conversionBadgeText =
            index === 0
              ? formatPercent(100, locale)
              : `${index === 1 ? "CTR" : index === 2 ? "CVR" : "Rate"} ${formatPercent(stepRate, locale)}`;
          const dropBadgeText =
            index === 0
              ? null
              : `${locale === "bn" ? "ড্রপ-অফ" : "Drop-off"} ${formatPercent(
                  dropOff,
                  locale
                )}`;

          const conversionBadge = {
            text: conversionBadgeText,
            width: badgeWidth(conversionBadgeText, badgeFont),
            tone: index === 0 ? "primary" : ("success" as ChartTone),
          };
          const dropBadge = dropBadgeText
            ? {
                text: dropBadgeText,
                width: badgeWidth(dropBadgeText, badgeFont),
                tone: "warning" as ChartTone,
              }
            : null;

          return (
            <g key={step.key}>
              <title>{`${step.label}: ${formatter(step.value)}`}</title>
              <text
                x={0}
                y={rowTop + 12}
                fontSize={compact ? 11 : 12}
                fontWeight={600}
                style={{ fill: "var(--ink)" }}
              >
                {step.label}
              </text>
              <text
                x={width}
                y={rowTop + 12}
                textAnchor="end"
                fontSize={compact ? 11 : 12}
                style={{ fill: "var(--ink-muted)" }}
              >
                {formatter(step.value)}
              </text>
              <rect
                x={0}
                y={barY}
                width={width}
                height={barHeight}
                rx={barHeight / 2}
                style={{ fill: "var(--border)" }}
                fillOpacity={0.35}
              />
              {barWidth > 0 && (
                <rect
                  x={0}
                  y={barY}
                  width={barWidth}
                  height={barHeight}
                  rx={barHeight / 2}
                  style={{ fill: resolveToneVar(tone) }}
                  fillOpacity={0.9}
                />
              )}
              <g>
                <rect
                  x={0}
                  y={badgeY}
                  width={conversionBadge.width}
                  height={badgeHeight}
                  rx={badgeHeight / 2}
                  style={{
                    fill: resolveToneVar(conversionBadge.tone),
                    stroke: resolveToneVar(conversionBadge.tone),
                  }}
                  fillOpacity={0.1}
                  strokeOpacity={0.3}
                  strokeWidth={1}
                />
                <text
                  x={conversionBadge.width / 2}
                  y={badgeY + 12.5}
                  textAnchor="middle"
                  fontSize={badgeFont}
                  fontWeight={600}
                  style={{ fill: resolveToneVar(conversionBadge.tone) }}
                >
                  {conversionBadge.text}
                </text>
              </g>
              {dropBadge && (
                <g transform={`translate(${conversionBadge.width + 8} 0)`}>
                  <rect
                    x={0}
                    y={badgeY}
                    width={dropBadge.width}
                    height={badgeHeight}
                    rx={badgeHeight / 2}
                    style={{
                      fill: resolveToneVar(dropBadge.tone),
                      stroke: resolveToneVar(dropBadge.tone),
                    }}
                    fillOpacity={0.1}
                    strokeOpacity={0.3}
                    strokeWidth={1}
                  />
                  <text
                    x={dropBadge.width / 2}
                    y={badgeY + 12.5}
                    textAnchor="middle"
                    fontSize={badgeFont}
                    fontWeight={600}
                    style={{ fill: resolveToneVar(dropBadge.tone) }}
                  >
                    {dropBadge.text}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export { buildCampaignTrendSeries } from "@/lib/ad-charts";
export type {
  AdChartLocale,
  AdTrendCampaignInput,
  CampaignTrendPoint,
} from "@/lib/ad-charts";
