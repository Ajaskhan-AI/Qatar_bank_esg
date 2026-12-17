"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { MONTHS } from "@/data/types";
import type { QualityFlag } from "@/lib/calc";
import { num } from "@/lib/format";

export const P = {
  brand: "#004BBC",
  calc: "#8FB0E6",
  green: "#0E8A5F",
  amber: "#D98E04",
  red: "#C62828",
  ink: "#0B1F3A",
  ink2: "#34465E",
  ink3: "#5B6B82",
  line: "#DCE3EC",
  est: "#98A3B8",
};

const tooltipStyle = {
  fontSize: 13,
  borderRadius: 10,
  border: `1px solid ${P.line}`,
  boxShadow: "0 6px 20px rgba(11,31,58,0.1)",
  padding: "8px 12px",
};
const axis = { fontSize: 13, fill: P.ink3 };

export function HatchDefs({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="5" height="5" fill="#EEF1F6" />
        <line x1="0" y1="0" x2="0" y2="5" stroke={P.est} strokeWidth="1.6" />
      </pattern>
    </defs>
  );
}

export function ChartKey({ items }: { items: { label: string; swatch: React.ReactNode }[] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          {i.swatch}
          {i.label}
        </span>
      ))}
    </div>
  );
}

/** Own operations by month: Scope 2 (location-based) and Scope 1 stacked; market-based Scope 2 as a line. */
export function EmissionsTrendChart({ data }: { data: { month: number; scope1T: number; scope2LocationT: number; scope2MarketT: number }[] }) {
  const rows = data.map((d) => ({ ...d, label: MONTHS[d.month] }));
  return (
    <div>
      <ChartKey
        items={[
          { label: "Scope 2, location-based (measured)", swatch: <span className="h-3 w-3 rounded-[3px] bg-brand" /> },
          { label: "Scope 1", swatch: <span className="h-3 w-3 rounded-[3px] bg-ink" /> },
          { label: "Scope 2, market-based", swatch: <span className="h-0.5 w-4 rounded bg-green" /> },
        ]}
      />
      <ResponsiveContainer width="100%" height={250}>
        <ComposedChart data={rows} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barCategoryGap="26%">
          <CartesianGrid vertical={false} stroke={P.line} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} dy={6} />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => num(v)} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: P.line, opacity: 0.4 }} formatter={(v) => `${num(Number(v), 1)} tCO₂e`} />
          <Bar dataKey="scope2LocationT" name="Scope 2, location-based" stackId="a" fill={P.brand} />
          <Bar dataKey="scope1T" name="Scope 1" stackId="a" fill={P.ink} radius={[4, 4, 0, 0]} />
          <Line dataKey="scope2MarketT" name="Scope 2, market-based" stroke={P.green} strokeWidth={2.5} dot={false} type="monotone" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** One site's monthly consumption by meter. Gap-filled months are hatched. */
export function SiteMonthlyChart({
  rows,
}: {
  rows: { month: number; hvac: number; it: number; lighting: number; filled: boolean }[];
}) {
  const data = rows.map((r) => ({ ...r, label: MONTHS[r.month] }));
  return (
    <div>
      <ChartKey
        items={[
          { label: "HVAC / cooling", swatch: <span className="h-3 w-3 rounded-[3px] bg-brand" /> },
          { label: "UPS / IT", swatch: <span className="h-3 w-3 rounded-[3px] bg-calc" /> },
          { label: "Lighting and small power", swatch: <span className="h-3 w-3 rounded-[3px] bg-green" /> },
          { label: "Gap-filled month (estimated)", swatch: <span className="hatch h-3 w-3 rounded-[3px]" /> },
        ]}
      />
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="22%">
          <HatchDefs id="hatch-site" />
          <CartesianGrid vertical={false} stroke={P.line} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} dy={6} />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${num(v / 1000)}k`} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: P.line, opacity: 0.4 }} formatter={(v) => `${num(Number(v))} kWh`} />
          <Bar dataKey="hvac" name="HVAC / cooling" stackId="a">
            {data.map((d) => <Cell key={d.month} fill={d.filled ? "url(#hatch-site)" : P.brand} />)}
          </Bar>
          <Bar dataKey="it" name="UPS / IT" stackId="a">
            {data.map((d) => <Cell key={d.month} fill={d.filled ? "url(#hatch-site)" : P.calc} />)}
          </Bar>
          <Bar dataKey="lighting" name="Lighting and small power" stackId="a" radius={[4, 4, 0, 0]}>
            {data.map((d) => <Cell key={d.month} fill={d.filled ? "url(#hatch-site)" : P.green} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Financed emissions by sector, split by data quality. */
export function SectorQualityChart({ rows }: { rows: { sector: string; measured: number; calculated: number; estimated: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 30)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
        <HatchDefs id="hatch-sector" />
        <CartesianGrid horizontal={false} stroke={P.line} />
        <XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${num(v / 1000)}k`} />
        <YAxis type="category" dataKey="sector" tick={{ ...axis, fill: P.ink2 }} tickLine={false} axisLine={false} width={140} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: P.line, opacity: 0.4 }} formatter={(v, n) => [`${num(Number(v))} tCO₂e`, String(n)]} />
        <Bar dataKey="measured" name="Measured" stackId="a" fill={P.brand} isAnimationActive />
        <Bar dataKey="calculated" name="Calculated" stackId="a" fill={P.calc} />
        <Bar dataKey="estimated" name="Estimated" stackId="a" fill="url(#hatch-sector)" stroke={P.est} strokeWidth={0.5} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Number of customers at each PCAF score. */
export function ScoreDistributionChart({ dist }: { dist: Record<1 | 2 | 3 | 4 | 5, number> }) {
  const data = ([1, 2, 3, 4, 5] as const).map((s) => ({ score: `Score ${s}`, count: dist[s], s }));
  const color = (s: number) => (s <= 2 ? P.green : s === 3 ? P.amber : P.red);
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 16, right: 4, left: -20, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke={P.line} />
        <XAxis dataKey="score" tick={axis} tickLine={false} axisLine={false} dy={6} />
        <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: P.line, opacity: 0.4 }} formatter={(v) => [`${v} customers`, "Count"]} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: "top", fontSize: 13, fill: P.ink2 }}>
          {data.map((d) => <Cell key={d.s} fill={color(d.s)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Small trend line for KRIs: 12 points, the last is today's value. */
export function TrendSpark({ values, color = P.brand }: { values: number[]; color?: string }) {
  const data = values.map((v, i) => ({ i, v }));
  return (
    <div className="h-10 w-28" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Tiny 12-month bar sparkline. Gap-filled months are hatched. */
export function MonthSpark({ values, filled }: { values: number[]; filled: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-7 items-end gap-[2px]" aria-hidden>
      {values.map((v, i) => (
        <span key={i} className={`w-[5px] rounded-[1.5px] ${filled.includes(i) ? "hatch" : "bg-brand/75"}`} style={{ height: `${Math.max((v / max) * 100, 8)}%` }} />
      ))}
    </div>
  );
}

/** Amount outstanding by rating, one bar per scenario-year. */
export function ScenarioChart({ rows }: { rows: { label: string; green: number; amber: number; red: number }[] }) {
  return (
    <div>
      <ChartKey
        items={[
          { label: "Red", swatch: <span className="h-3 w-3 rounded-[3px] bg-red" /> },
          { label: "Amber", swatch: <span className="h-3 w-3 rounded-[3px] bg-amber" /> },
          { label: "Green", swatch: <span className="h-3 w-3 rounded-[3px] bg-green" /> },
        ]}
      />
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke={P.line} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} dy={6} />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${num(v / 1e9, 1)}bn`} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: P.line, opacity: 0.4 }} formatter={(v, n) => [`QAR ${num(Number(v) / 1e6, 0)}M`, String(n)]} />
          <Bar dataKey="red" name="Red" stackId="a" fill={P.red} />
          <Bar dataKey="amber" name="Amber" stackId="a" fill={P.amber} />
          <Bar dataKey="green" name="Green" stackId="a" fill={P.green} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function flagColor(flag: QualityFlag): string {
  return flag === "measured" ? P.brand : flag === "calculated" ? P.calc : "url(#hatch)";
}
