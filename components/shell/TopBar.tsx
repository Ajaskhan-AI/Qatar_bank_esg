"use client";

import { Bell, Menu, PlayCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { QualityBar, LimitBadge } from "@/components/ui";
import { BANK } from "@/data";
import { ROLE_LABEL, type Role } from "@/lib/calc";
import { pct } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";
import { TOUR_STEPS } from "./Tour";

function QualityMeter() {
  const m = useModel();
  return (
    <Link
      href="/overview"
      className="hidden min-w-[210px] items-center gap-3 rounded-lg px-2 py-1 hover:bg-bg xl:flex"
      title="Share of the bank's total footprint (own operations plus financed emissions) backed by measured data"
    >
      <div className="w-32">
        <QualityBar shares={m.footprintShares} className="h-2.5" />
      </div>
      <div className="text-xs leading-tight text-ink-2">
        <span className="num text-sm font-semibold text-brand">{pct(m.footprintShares.measured)}</span> of footprint
        <br />
        measured
      </div>
    </Link>
  );
}

function AlertBell() {
  const m = useModel();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const breached = m.breaches.filter((b) => b.status === "breached").length;
  const count = m.breaches.length;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg p-2 text-ink-2 hover:bg-bg hover:text-ink"
        aria-label={`Risk appetite alerts: ${breached} breached, ${count - breached} near limit`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className={`num absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-semibold text-white ${breached ? "bg-red" : "bg-amber"}`}>
            {count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[340px] rounded-xl border border-line bg-white p-4 shadow-[0_12px_32px_rgba(11,31,58,0.16)]">
          <div className="text-sm font-semibold text-ink">Risk appetite alerts</div>
          {count === 0 ? (
            <p className="mt-2 text-sm text-ink-2">All board limits are within appetite.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {m.breaches.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink">{b.title}</span>
                  <LimitBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/risk/appetite" onClick={() => setOpen(false)} className="mt-3 inline-block text-sm font-medium text-brand hover:underline">
            Open risk appetite
          </Link>
        </div>
      )}
    </div>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const role = useDemoStore((s) => s.role);
  const setRole = useDemoStore((s) => s.setRole);
  const setTourStep = useDemoStore((s) => s.setTourStep);
  const router = useRouter();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <button type="button" onClick={onMenu} className="rounded-lg p-2 text-ink-2 hover:bg-bg lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/overview" className="flex flex-col gap-1.5">
            <Image src="/brand/Kuroshio_AI_wordmark.png" alt="Kuroshio AI" width={1281} height={154} priority className="h-[18px] w-auto max-w-none" />
            <span aria-hidden className="h-[2px] w-full rounded-full bg-green" />
          </Link>
          <div className="hidden h-9 w-px bg-line md:block" aria-hidden />
          <div className="hidden leading-tight md:block">
            <div className="text-sm font-semibold text-ink">{BANK.name}</div>
            <div className="text-xs text-ink-2">Climate Data and Risk Platform</div>
          </div>
        </div>

        <QualityMeter />

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <span className="hidden sm:inline">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm font-medium text-ink focus:border-brand focus:outline-none"
              aria-label="Role"
            >
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <AlertBell />
          <span className="hidden rounded-full border border-amber/50 bg-amber-tint px-2.5 py-1 text-xs font-semibold text-amber-text sm:inline">
            Demo data
          </span>
          <button
            type="button"
            onClick={() => {
              setTourStep(0);
              router.push(TOUR_STEPS[0].href);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white hover:brightness-95"
          >
            <PlayCircle className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Guided tour</span>
          </button>
        </div>
      </div>
    </header>
  );
}
