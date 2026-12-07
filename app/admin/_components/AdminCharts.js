"use client";

import { useEffect, useRef, useState } from "react";

/* Validated categorical slots (light surface). See admin.css --viz-* tokens. */
export const VIZ = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)", "var(--viz-5)", "var(--viz-6)"];

/** Parses "YYYY-MM-DD" as a local calendar day (avoids UTC off-by-one). */
export function parseDay(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
}

const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const monthLabel = new Intl.DateTimeFormat("en", { month: "short" });
const monthYearLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const fullDayLabel = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export function formatBucket(date, monthly, long = false) {
  const value = parseDay(date);
  if (Number.isNaN(value.getTime())) return String(date);
  if (monthly) return long ? monthYearLabel.format(value) : monthLabel.format(value);
  return long ? fullDayLabel.format(value) : dayLabel.format(value);
}

function niceStep(max, targetTicks = 4) {
  if (max <= 0) return 1;
  const rough = max / targetTicks;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  return nice * power;
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

const PLOT_HEIGHT = 220;
const AXIS_BAND = 30;
const PAD = { top: 14, right: 16, left: 56 };

/**
 * Single-series trend (line + 10% area wash) with a snapping crosshair.
 * data: [{ date, [valueKey]: number, ... }]
 * details(row) -> [[label, formattedValue]] extra tooltip rows.
 */
export function TrendChart({ data, valueKey, label, monthly = false, formatValue, formatAxis, details }) {
  const [containerRef, width] = useWidth();
  const [active, setActive] = useState(null);
  const values = data.map((row) => Number(row[valueKey]) || 0);
  const step = niceStep(Math.max(...values, 0));
  const yMax = Math.max(step, Math.ceil(Math.max(...values, 0) / step) * step);
  const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, index) => index * step);
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const x = (index) => PAD.left + (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth);
  const y = (value) => PAD.top + PLOT_HEIGHT - (value / yMax) * PLOT_HEIGHT;
  const linePath = values.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join("");
  const areaPath = values.length ? `${linePath}L${x(values.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : "";
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotWidth / 78))));
  const activeRow = active == null ? null : data[active];

  const pointTo = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const relative = event.clientX - box.left - PAD.left;
    const index = Math.round((relative / Math.max(1, plotWidth)) * (data.length - 1));
    setActive(Math.max(0, Math.min(data.length - 1, index)));
  };

  const onKeyDown = (event) => {
    if (!data.length) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const delta = event.key === "ArrowLeft" ? -1 : 1;
      setActive((current) => Math.max(0, Math.min(data.length - 1, (current ?? data.length - 1) + (current == null ? 0 : delta))));
    }
    if (event.key === "Home") setActive(0);
    if (event.key === "End") setActive(data.length - 1);
    if (event.key === "Escape") setActive(null);
  };

  const tooltipLeft = activeRow ? Math.min(Math.max(x(active) + 12, 8), Math.max(8, width - 196)) : 0;
  const flip = activeRow && x(active) + 12 + 188 > width;

  return (
    <div ref={containerRef} className="adm-trend" style={{ height: PLOT_HEIGHT + PAD.top + AXIS_BAND }}>
      {width > 0 && (
        <svg
          width={width}
          height={PLOT_HEIGHT + PAD.top + AXIS_BAND}
          role="img"
          aria-label={`${label}. Use left and right arrow keys to read each ${monthly ? "month" : "day"}.`}
          tabIndex={0}
          onPointerMove={pointTo}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? data.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? "adm-viz-baseline" : "adm-viz-grid"} />
              <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="adm-viz-tick">{formatAxis(tick)}</text>
            </g>
          ))}
          {data.map((row, index) => (index % labelEvery === 0 || index === data.length - 1) && (index === data.length - 1 || data.length - 1 - index >= labelEvery * 0.6) ? (
            <text key={row.date} x={x(index)} y={PAD.top + PLOT_HEIGHT + 20} textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"} className="adm-viz-tick">
              {formatBucket(row.date, monthly)}
            </text>
          ) : null)}
          <path d={areaPath} className="adm-viz-area" />
          <path d={linePath} className="adm-viz-line" />
          {values.length > 0 && active == null && (
            <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={4} className="adm-viz-dot" />
          )}
          {activeRow && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + PLOT_HEIGHT} className="adm-viz-crosshair" />
              <circle cx={x(active)} cy={y(values[active])} r={4.5} className="adm-viz-dot" />
            </g>
          )}
        </svg>
      )}
      {activeRow && (
        <div className={`adm-viz-tooltip ${flip ? "is-flipped" : ""}`} style={{ left: flip ? Math.max(8, x(active) - 200) : tooltipLeft, top: PAD.top }}>
          <span className="adm-viz-tooltip-title">{formatBucket(activeRow.date, monthly, true)}</span>
          <span className="adm-viz-tooltip-row">
            <i className="adm-viz-key" style={{ background: VIZ[0] }} />
            <strong>{formatValue(values[active])}</strong>
            <span>{label}</span>
          </span>
          {details?.(activeRow).map(([name, value]) => (
            <span key={name} className="adm-viz-tooltip-row is-secondary">
              <i className="adm-viz-key is-empty" />
              <strong>{value}</strong>
              <span>{name}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Table twin of the trend chart (accessible equivalent). */
export function TrendTable({ data, monthly, columns }) {
  return (
    <div className="adm-trend-table">
      <table className="adm-table adm-table-compact">
        <thead>
          <tr>
            <th scope="col">{monthly ? "Month" : "Day"}</th>
            {columns.map((column) => <th key={column.key} scope="col" style={{ textAlign: "right" }}>{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...data].reverse().map((row) => (
            <tr key={row.date}>
              <td>{formatBucket(row.date, monthly, true)}</td>
              {columns.map((column) => <td key={column.key} className="adm-num">{column.format(row[column.key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 12-ish point sparkline in the de-emphasis ink; current period marked in the accent. */
export function Sparkline({ values, label }) {
  const points = values.filter((value) => Number.isFinite(value));
  if (points.length < 2) return null;
  const width = 104;
  const height = 34;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const x = (index) => 3 + (index / (points.length - 1)) * (width - 8);
  const y = (value) => 4 + (1 - (value - min) / span) * (height - 8);
  const path = points.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join("");
  return (
    <svg className="adm-sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <path d={path} />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1])} r={3.5} />
    </svg>
  );
}

/** Groups a long series into `count` buckets (sums) for a sparkline. */
export function bucketSeries(values, count = 12) {
  if (values.length <= count) return values;
  const size = values.length / count;
  return Array.from({ length: count }, (_, index) => {
    const slice = values.slice(Math.floor(index * size), Math.floor((index + 1) * size));
    return slice.reduce((sum, value) => sum + value, 0);
  });
}

/**
 * Thin segmented bar (one whole split into parts). No text on the bar — the
 * list beside it carries names and figures. parts: [{ key, label, value, color }]
 */
export function SegmentedBar({ parts, label, formatValue = String }) {
  const [hover, setHover] = useState(null);
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const visible = parts.filter((part) => part.value > 0);
  const summary = visible.map((part) => `${part.label} ${formatValue(part.value)} (${Math.round((part.value / total) * 100)}%)`).join(", ");
  return (
    <div className="adm-segmented-wrap">
      <div className="adm-segmented" role="img" aria-label={`${label}: ${summary || "no data"}`}>
        {visible.map((part) => (
          <span
            key={part.key}
            className="adm-segment"
            style={{ flexGrow: part.value, background: part.color }}
            onPointerEnter={() => setHover(part)}
            onPointerLeave={() => setHover(null)}
          />
        ))}
        {!visible.length && <span className="adm-segment is-empty" />}
      </div>
      {hover && (
        <div className="adm-viz-tooltip is-inline" role="presentation">
          <span className="adm-viz-tooltip-row">
            <i className="adm-viz-key" style={{ background: hover.color }} />
            <strong>{formatValue(hover.value)}</strong>
            <span>{hover.label} · {Math.round((hover.value / total) * 100)}%</span>
          </span>
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars, one hue, largest first, value at the tip. */
export function RankedBars({ items, formatValue, details, label }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...items.map((item) => item.value), 0) || 1;
  return (
    <ul className="adm-ranked" aria-label={label}>
      {items.map((item) => (
        <li
          key={item.key}
          tabIndex={0}
          onPointerEnter={() => setHover(item.key)}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(item.key)}
          onBlur={() => setHover(null)}
          aria-label={`${item.label}: ${formatValue(item.value)}${details ? `, ${details(item)}` : ""}`}
        >
          <span className="adm-ranked-label">{item.label}</span>
          <span className="adm-ranked-track">
            <span className="adm-ranked-bar" style={{ width: `calc((100% - 84px) * ${Math.max(0.015, item.value / max).toFixed(4)})` }} />
            <span className="adm-ranked-value">{formatValue(item.value)}</span>
          </span>
          {hover === item.key && details && <span className="adm-ranked-detail" role="presentation">{details(item)}</span>}
        </li>
      ))}
    </ul>
  );
}
