import { useState } from "react";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";
import type { Tone } from "@/components/site/Section";
import type { DashboardChart, DashboardChartSegment } from "./types";

const TONE_FILLS: Record<
  Tone,
  { main: string; top: string; side: string; soft: string; glow: string }
> = {
  lime: {
    main: "oklch(0.89 0.22 125)",
    top: "oklch(0.95 0.18 122)",
    side: "oklch(0.56 0.16 128)",
    soft: "oklch(0.65 0.18 128)",
    glow: "oklch(0.89 0.22 125 / 55%)",
  },
  signal: {
    main: "oklch(0.72 0.15 235)",
    top: "oklch(0.82 0.14 232)",
    side: "oklch(0.44 0.13 242)",
    soft: "oklch(0.52 0.14 242)",
    glow: "oklch(0.72 0.15 235 / 55%)",
  },
  mint: {
    main: "oklch(0.82 0.14 162)",
    top: "oklch(0.9 0.12 160)",
    side: "oklch(0.5 0.12 166)",
    soft: "oklch(0.59 0.13 166)",
    glow: "oklch(0.82 0.14 162 / 55%)",
  },
  amber: {
    main: "oklch(0.84 0.14 80)",
    top: "oklch(0.91 0.12 78)",
    side: "oklch(0.54 0.13 68)",
    soft: "oklch(0.63 0.14 70)",
    glow: "oklch(0.84 0.14 80 / 55%)",
  },
  neutral: {
    main: "oklch(0.76 0.02 250)",
    top: "oklch(0.85 0.02 250)",
    side: "oklch(0.46 0.02 250)",
    soft: "oklch(0.54 0.02 250)",
    glow: "oklch(0.76 0.02 250 / 40%)",
  },
};

function polarToCartesian(cx: number, cy: number, radius: number, angleRad: number) {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function buildPieSlicePath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
) {
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle);

  if (innerRadius <= 0) {
    return [
      `M ${cx} ${cy}`,
      `L ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }

  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function formatPercent(value: number, total: number) {
  if (total <= 0) return "0%";
  const pct = (value / total) * 100;
  if (pct > 0 && pct < 1) return "<1%";
  return `${Math.round(pct)}%`;
}

function PieOrDonutCard({ chart }: { chart: DashboardChart }) {
  const [variant, setVariant] = useState<"pie" | "donut">(chart.type === "donut" ? "donut" : "pie");
  const [activeId, setActiveId] = useState<string | null>(null);

  const total = chart.segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);
  const nonZeroSegments = chart.segments.filter((segment) => segment.value > 0);
  const activeSegment = chart.segments.find((segment) => segment.id === activeId) ?? null;

  const cx = 110;
  const cy = 104;
  const depthOffset = 12;
  const baseRadius = 86;
  const innerRadius = variant === "donut" ? 52 : 0;

  let currentAngle = -Math.PI / 2;
  const slices = nonZeroSegments.map((segment) => {
    const ratio = total > 0 ? segment.value / total : 0;
    const sweep = ratio * Math.PI * 2;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    const midAngle = startAngle + sweep / 2;
    currentAngle = endAngle;
    return {
      segment,
      ratio,
      startAngle,
      endAngle,
      midAngle,
    };
  });

  return (
    <article className="dashboard-card overview-chart-card" aria-label={chart.title}>
      <div className="overview-chart-header">
        <div>
          <div className="overview-chart-title">
            <PieChartIcon aria-hidden="true" />
            <h3>{chart.title}</h3>
          </div>
          <p>{chart.subtitle}</p>
        </div>
        <div className="overview-chart-toggle" role="group" aria-label={`Vista de ${chart.title}`}>
          <button
            type="button"
            className={variant === "pie" ? "active" : ""}
            aria-pressed={variant === "pie"}
            onClick={() => setVariant("pie")}
          >
            Pastel
          </button>
          <button
            type="button"
            className={variant === "donut" ? "active" : ""}
            aria-pressed={variant === "donut"}
            onClick={() => setVariant("donut")}
          >
            Dona
          </button>
        </div>
      </div>

      {chart.isLoading ? (
        <div className="overview-chart-state" role="status">
          Cargando gráfica...
        </div>
      ) : chart.error ? (
        <div className="overview-chart-state is-error" role="alert">
          {chart.error}
        </div>
      ) : (
        <div className="overview-pie-layout">
          <div className="overview-pie-figure">
            <div className="overview-pie-stage">
              <svg
                viewBox="0 0 220 226"
                className="overview-pie-svg"
                role="img"
                aria-label={`${chart.title}: total ${total}`}
              >
                <defs>
                  {(Object.keys(TONE_FILLS) as Tone[]).map((tone) => (
                    <radialGradient
                      key={tone}
                      id={`pie-grad-${chart.id}-${tone}`}
                      cx="35%"
                      cy="28%"
                      r="75%"
                    >
                      <stop offset="0%" stopColor={TONE_FILLS[tone].top} />
                      <stop offset="55%" stopColor={TONE_FILLS[tone].main} />
                      <stop offset="100%" stopColor={TONE_FILLS[tone].soft} />
                    </radialGradient>
                  ))}
                </defs>

                <ellipse
                  cx={cx}
                  cy={cy + baseRadius + 10}
                  rx={baseRadius * 0.85}
                  ry="11"
                  fill="oklch(0 0 0 / 48%)"
                />

                {total === 0 ? (
                  <>
                    <circle
                      cx={cx}
                      cy={cy + depthOffset}
                      r={variant === "donut" ? 69 : baseRadius}
                      fill={variant === "donut" ? "none" : "oklch(1 0 0 / 4%)"}
                      stroke="oklch(1 0 0 / 8%)"
                      strokeWidth={variant === "donut" ? 34 : 2}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={variant === "donut" ? 69 : baseRadius}
                      fill={variant === "donut" ? "none" : "oklch(1 0 0 / 6%)"}
                      stroke="oklch(1 0 0 / 15%)"
                      strokeWidth={variant === "donut" ? 34 : 2}
                      strokeDasharray="6 5"
                    />
                    {variant === "pie" && (
                      <text
                        x={cx}
                        y={cy + 6}
                        textAnchor="middle"
                        className="overview-pie-empty-label"
                      >
                        0
                      </text>
                    )}
                  </>
                ) : slices.length === 1 ? (
                  (() => {
                    const only = slices[0]!;
                    const isActive = activeId === only.segment.id;
                    const palette = TONE_FILLS[only.segment.tone];
                    const radius = isActive ? baseRadius + 4 : baseRadius;
                    if (variant === "donut") {
                      const midR = (radius + innerRadius) / 2;
                      return (
                        <g
                          className="overview-pie-slice"
                          onMouseEnter={() => setActiveId(only.segment.id)}
                          onMouseLeave={() => setActiveId(null)}
                        >
                          <circle
                            cx={cx}
                            cy={cy + depthOffset}
                            r={midR}
                            fill="none"
                            stroke={palette.side}
                            strokeWidth={radius - innerRadius}
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={midR}
                            fill="none"
                            stroke={`url(#pie-grad-${chart.id}-${only.segment.tone})`}
                            strokeWidth={radius - innerRadius}
                          />
                        </g>
                      );
                    }
                    return (
                      <g
                        className="overview-pie-slice"
                        onMouseEnter={() => setActiveId(only.segment.id)}
                        onMouseLeave={() => setActiveId(null)}
                      >
                        <circle cx={cx} cy={cy + depthOffset} r={radius} fill={palette.side} />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius}
                          fill={`url(#pie-grad-${chart.id}-${only.segment.tone})`}
                          stroke="oklch(1 0 0 / 26%)"
                          strokeWidth="1.5"
                        />
                        <text
                          x={cx}
                          y={cy + 5}
                          textAnchor="middle"
                          className="overview-pie-slice-text"
                        >
                          100%
                        </text>
                      </g>
                    );
                  })()
                ) : (
                  <>
                    {/* 3D extruded base depth */}
                    <g aria-hidden="true">
                      {[10, 6, 3].map((step) =>
                        slices.map(({ segment, startAngle, endAngle }) => {
                          const isActive = activeId === segment.id;
                          const isDimmed = activeId !== null && !isActive;
                          const radius = isActive ? baseRadius + 5 : baseRadius;
                          const depthPath = buildPieSlicePath(
                            cx,
                            cy + step,
                            radius,
                            innerRadius,
                            startAngle,
                            endAngle,
                          );
                          return (
                            <path
                              key={`depth-${step}-${segment.id}`}
                              d={depthPath}
                              fill={TONE_FILLS[segment.tone].side}
                              opacity={isDimmed ? 0.35 : 0.92}
                              stroke="oklch(0.11 0.015 250 / 70%)"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                          );
                        }),
                      )}
                    </g>

                    {/* Top 3D glossy face */}
                    {slices.map(({ segment, ratio, startAngle, endAngle, midAngle }) => {
                      const isActive = activeId === segment.id;
                      const isDimmed = activeId !== null && !isActive;
                      const radius = isActive ? baseRadius + 5 : baseRadius;
                      const labelRadius =
                        variant === "donut" ? (radius + innerRadius) / 2 : radius * 0.62;
                      const labelPos = polarToCartesian(cx, cy, labelRadius, midAngle);
                      const path = buildPieSlicePath(
                        cx,
                        cy,
                        radius,
                        innerRadius,
                        startAngle,
                        endAngle,
                      );
                      return (
                        <g
                          key={segment.id}
                          className={`overview-pie-slice ${isDimmed ? "dimmed" : ""}`}
                          onMouseEnter={() => setActiveId(segment.id)}
                          onMouseLeave={() => setActiveId(null)}
                        >
                          <path
                            d={path}
                            fill={`url(#pie-grad-${chart.id}-${segment.tone})`}
                            stroke="oklch(0.95 0.01 250 / 22%)"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          {ratio >= 0.08 && (
                            <text
                              x={labelPos.x}
                              y={labelPos.y + 4}
                              textAnchor="middle"
                              className="overview-pie-slice-text"
                            >
                              {formatPercent(segment.value, total)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>

              {variant === "donut" && (
                <div className="overview-donut-center" aria-hidden="true">
                  <strong>{activeSegment ? activeSegment.value : total}</strong>
                  <span>
                    {activeSegment
                      ? `${activeSegment.label} · ${formatPercent(activeSegment.value, total)}`
                      : (chart.totalLabel ?? "Total")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div
            className="overview-pie-legend"
            role="list"
            aria-label={`Desglose de ${chart.title}`}
          >
            {chart.segments.map((segment) => {
              const isActive = activeId === segment.id;
              return (
                <button
                  key={segment.id}
                  type="button"
                  role="listitem"
                  className={`overview-legend-row ${isActive ? "active" : ""}`}
                  onMouseEnter={() => setActiveId(segment.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onFocus={() => setActiveId(segment.id)}
                  onBlur={() => setActiveId(null)}
                >
                  <span className={`dot ${segment.tone}`} aria-hidden="true" />
                  <span className="overview-legend-label">{segment.label}</span>
                  <strong className="overview-legend-value">{segment.value}</strong>
                  <small className="overview-legend-pct">
                    {formatPercent(segment.value, total)}
                  </small>
                </button>
              );
            })}
            {total === 0 && chart.emptyText && (
              <p className="overview-chart-empty-note">{chart.emptyText}</p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function truncateLabel(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

function BarChartCard({ chart }: { chart: DashboardChart }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const segments = chart.segments;
  const maxValue = Math.max(...segments.map((segment) => segment.value), 1);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const activeSegment = segments.find((segment) => segment.id === activeId) ?? null;

  const svgWidth = 420;
  const svgHeight = 212;
  const padLeft = 24;
  const padRight = 22;
  const padTop = 30;
  const padBottom = 42;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const count = Math.max(segments.length, 1);
  const slotWidth = plotWidth / count;
  const barWidth = Math.min(40, Math.max(18, slotWidth * 0.48));
  const depthX = 9;
  const depthY = 7;

  return (
    <article className="dashboard-card overview-chart-card" aria-label={chart.title}>
      <div className="overview-chart-header">
        <div>
          <div className="overview-chart-title">
            <BarChart3 aria-hidden="true" />
            <h3>{chart.title}</h3>
          </div>
          <p>{chart.subtitle}</p>
        </div>
        <span className="overview-chart-pill">
          {activeSegment
            ? `${activeSegment.label}: ${activeSegment.value}`
            : `${chart.totalLabel ?? "Total"}: ${total}`}
        </span>
      </div>

      {chart.isLoading ? (
        <div className="overview-chart-state" role="status">
          Cargando gráfica...
        </div>
      ) : chart.error ? (
        <div className="overview-chart-state is-error" role="alert">
          {chart.error}
        </div>
      ) : segments.length === 0 ? (
        <div className="overview-chart-state">
          {chart.emptyText ?? "Sin datos registrados para graficar."}
        </div>
      ) : (
        <div className="overview-bar-wrap">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="overview-bar-svg"
            role="img"
            aria-label={chart.title}
          >
            <defs>
              {(Object.keys(TONE_FILLS) as Tone[]).map((tone) => (
                <linearGradient
                  key={tone}
                  id={`bar-grad-${chart.id}-${tone}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={TONE_FILLS[tone].main} />
                  <stop offset="100%" stopColor={TONE_FILLS[tone].soft} />
                </linearGradient>
              ))}
            </defs>

            {[0, 0.33, 0.66, 1].map((step) => {
              const y = padTop + plotHeight * (1 - step);
              return (
                <line
                  key={step}
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="overview-bar-gridline"
                />
              );
            })}

            {segments.map((segment: DashboardChartSegment, index: number) => {
              const xCenter = padLeft + slotWidth * index + slotWidth / 2;
              const rawHeight = (segment.value / maxValue) * plotHeight;
              const barHeight = segment.value > 0 ? Math.max(10, rawHeight) : 4;
              const x = xCenter - barWidth / 2 - depthX / 2;
              const y = padTop + plotHeight - barHeight;
              const bottomY = padTop + plotHeight;
              const palette = TONE_FILLS[segment.tone];
              const isActive = activeId === segment.id;
              const isDimmed = activeId !== null && !isActive;

              const topFacePoints = [
                `${x},${y}`,
                `${x + depthX},${y - depthY}`,
                `${x + barWidth + depthX},${y - depthY}`,
                `${x + barWidth},${y}`,
              ].join(" ");

              const sideFacePoints = [
                `${x + barWidth},${y}`,
                `${x + barWidth + depthX},${y - depthY}`,
                `${x + barWidth + depthX},${bottomY - depthY}`,
                `${x + barWidth},${bottomY}`,
              ].join(" ");

              return (
                <g
                  key={segment.id}
                  className={`overview-bar-group ${isDimmed ? "dimmed" : ""} ${isActive ? "active" : ""}`}
                  onMouseEnter={() => setActiveId(segment.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <title>{`${segment.label}: ${segment.value}`}</title>
                  <ellipse
                    cx={x + barWidth / 2 + depthX / 2}
                    cy={bottomY + 3}
                    rx={barWidth * 0.62}
                    ry="4"
                    fill="oklch(0 0 0 / 45%)"
                  />
                  <text
                    x={x + barWidth / 2 + depthX / 2}
                    y={y - depthY - 7}
                    textAnchor="middle"
                    className="overview-bar-value"
                  >
                    {segment.value}
                  </text>
                  <g opacity={segment.value > 0 ? 1 : 0.35}>
                    <polygon points={sideFacePoints} fill={palette.side} />
                    <polygon points={topFacePoints} fill={palette.top} />
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      fill={`url(#bar-grad-${chart.id}-${segment.tone})`}
                      stroke="oklch(1 0 0 / 18%)"
                      strokeWidth="0.9"
                    />
                  </g>
                  <text
                    x={xCenter}
                    y={svgHeight - 15}
                    textAnchor="middle"
                    className="overview-bar-label"
                  >
                    {truncateLabel(segment.label, count > 4 ? 10 : 14)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </article>
  );
}

export function OverviewCharts({ charts }: { charts: DashboardChart[] }) {
  if (!charts.length) return null;

  return (
    <section className="overview-charts-grid" aria-label="Gráficas estadísticas de inicio">
      {charts.map((chart) =>
        chart.type === "bar" ? (
          <BarChartCard key={chart.id} chart={chart} />
        ) : (
          <PieOrDonutCard key={chart.id} chart={chart} />
        ),
      )}
    </section>
  );
}
