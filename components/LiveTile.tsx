"use client";

import { useEffect, useState } from "react";
import { num } from "@/lib/format";
import { nextReading } from "@/lib/simulate/live";

const TICK_MS = 15_000;

interface Props {
  label: string;
  meterId: string;
  base: number;
  unit?: string;
  decimals?: number;
  /** Alert when the reading goes above (or below) these values */
  max?: number;
  min?: number;
  /** Seconds between simulated readings (default 15) */
  everyMs?: number;
}

/** A live meter reading. Starts at the base value; simulated readings begin after mount. */
export function LiveTile({ label, meterId, base, unit = "kW", decimals = 1, max, min, everyMs = TICK_MS }: Props) {
  const [value, setValue] = useState(base);
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const step = () => {
      setValue((prev) => nextReading(base, prev));
      setTime(new Date().toLocaleTimeString("en-GB"));
    };
    const first = setTimeout(step, 1200);
    const id = setInterval(step, everyMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [base, everyMs]);

  const high = max !== undefined && value > max;
  const low = min !== undefined && value < min;
  const alert = high || low;

  return (
    <div className={`rounded-2xl border p-4 transition-colors ${alert ? "border-amber/60 bg-amber-tint" : "border-line bg-white"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-ink-2">{label}</span>
        <span className={`flex items-center gap-1.5 text-xs font-semibold ${alert ? "text-amber-text" : "text-green"}`}>
          <span className="relative flex h-2 w-2">
            {!alert && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green opacity-40" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${alert ? "bg-amber" : "bg-green"}`} />
          </span>
          {alert ? (high ? `Above ${max} ${unit}` : `Below ${min} ${unit}`) : "Live"}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num text-[28px] font-semibold tracking-[-0.02em] text-ink">{num(value, decimals)}</span>
        <span className="text-sm text-ink-2">{unit}</span>
      </div>
      <div className="mt-0.5 text-xs text-ink-3">
        {meterId} · {time ? `read ${time}` : "connecting"} · simulated
        {max !== undefined && ` · limit ${max}${unit === "%" || unit === "°C" ? unit : ` ${unit}`}`}
      </div>
    </div>
  );
}
