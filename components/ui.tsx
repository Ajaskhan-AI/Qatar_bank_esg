import Link from "next/link";
import type { PcafScore, QualityFlag, Rag } from "@/lib/calc";
import type { LimitStatus } from "@/lib/calc/appetite";
import { pct } from "@/lib/format";

/* ---------- Data quality: solid = measured, light blue = calculated, hatched = estimated ---------- */

export const FLAG_TEXT: Record<QualityFlag, string> = { measured: "Measured", calculated: "Calculated", estimated: "Estimated" };

export function Swatch({ flag, className = "h-3 w-3" }: { flag: QualityFlag; className?: string }) {
  const style = flag === "measured" ? "bg-brand" : flag === "calculated" ? "bg-calc" : "hatch border border-est/70";
  return <span aria-hidden className={`inline-block shrink-0 rounded-[3px] ${style} ${className}`} />;
}

export function QualityTag({ flag, label }: { flag: QualityFlag; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-ink-2">
      <Swatch flag={flag} />
      {label ?? FLAG_TEXT[flag]}
    </span>
  );
}

export function QualityBar({ shares, className = "h-2.5" }: { shares: Record<QualityFlag, number>; className?: string }) {
  return (
    <div
      className={`flex w-full overflow-hidden rounded-full bg-line ${className}`}
      role="img"
      aria-label={`${pct(shares.measured, 0)} measured, ${pct(shares.calculated, 0)} calculated, ${pct(shares.estimated, 0)} estimated`}
    >
      <div className="bg-brand transition-[width] duration-700 ease-out" style={{ width: `${shares.measured * 100}%` }} />
      <div className="bg-calc transition-[width] duration-700 ease-out" style={{ width: `${shares.calculated * 100}%` }} />
      <div className="hatch transition-[width] duration-700 ease-out" style={{ width: `${shares.estimated * 100}%` }} />
    </div>
  );
}

export function QualityLegend({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2 ${className}`}>
      {(["measured", "calculated", "estimated"] as const).map((f) => (
        <span key={f} className="inline-flex items-center gap-1.5">
          <Swatch flag={f} />
          {FLAG_TEXT[f]}
        </span>
      ))}
    </div>
  );
}

/* ---------- RAG and status ---------- */

const RAG_STYLE: Record<Rag, { dot: string; chip: string; label: string }> = {
  green: { dot: "bg-green", chip: "bg-green-tint text-green", label: "Green" },
  amber: { dot: "bg-amber", chip: "bg-amber-tint text-amber-text", label: "Amber" },
  red: { dot: "bg-red", chip: "bg-red-tint text-red", label: "Red" },
};

export function RagBadge({ rag, label }: { rag: Rag; label?: string }) {
  const s = RAG_STYLE[rag];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${s.chip}`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${s.dot}`} />
      {label ?? s.label}
    </span>
  );
}

const LIMIT_RAG: Record<LimitStatus, Rag> = { within: "green", near: "amber", breached: "red" };
const LIMIT_TEXT: Record<LimitStatus, string> = { within: "Within appetite", near: "Near limit", breached: "Breached" };

export function LimitBadge({ status }: { status: LimitStatus }) {
  return <RagBadge rag={LIMIT_RAG[status]} label={LIMIT_TEXT[status]} />;
}

export function ScoreBadge({ score }: { score: PcafScore }) {
  const tone = score <= 2 ? "bg-green-tint text-green" : score === 3 ? "bg-amber-tint text-amber-text" : "bg-red-tint text-red";
  return (
    <span className={`num inline-flex h-7 w-7 items-center justify-center rounded-md text-sm font-semibold ${tone}`} title={`PCAF score ${score}`}>
      {score}
    </span>
  );
}

export function IllustrativeTag({ text = "Illustrative, for demo only" }: { text?: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-amber/50 bg-amber-tint px-2 py-0.5 text-xs font-medium text-amber-text">
      {text}
    </span>
  );
}

/* ---------- Page structure ---------- */

export function PageIntro({
  section,
  headline,
  lead,
  children,
}: {
  section: string;
  headline: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-3xl">
        <p className="text-sm font-semibold tracking-wide text-green uppercase">{section}</p>
        <h1 className="mt-2 text-[28px] leading-[1.2] font-semibold tracking-[-0.015em] text-balance text-ink sm:text-[30px]">{headline}</h1>
        {lead && <p className="mt-3 max-w-[70ch] text-[15px] text-pretty text-ink-2">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({
  title,
  description,
  aside,
  children,
  className = "",
  padded = true,
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={`rounded-2xl border border-line bg-white ${padded ? "p-5 sm:p-6" : ""} ${className}`}>
      {(title || aside) && (
        <div className={`flex flex-wrap items-start justify-between gap-4 ${padded ? "mb-5" : "px-5 pt-5 pb-4 sm:px-6"}`}>
          <div>
            {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-ink-2">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  unit,
  note,
  flag,
  href,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: React.ReactNode;
  flag?: QualityFlag;
  href?: string;
}) {
  const body = (
    <>
      <div className="text-sm text-ink-2">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="num text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">{value}</span>
        {unit && <span className="text-sm text-ink-2">{unit}</span>}
      </div>
      {(note || flag) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
          {flag && <QualityTag flag={flag} />}
          {note}
        </div>
      )}
    </>
  );
  if (!href) return <div>{body}</div>;
  return (
    <Link href={href} className="group block rounded-lg outline-offset-4 hover:[&_.num]:text-brand">
      {body}
    </Link>
  );
}

export function StatRow({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 }) {
  return (
    <div
      className={`grid grid-cols-1 gap-y-6 rounded-2xl border border-line bg-white px-5 py-5 sm:grid-cols-2 sm:px-6 lg:divide-x lg:divide-line [&>*]:lg:px-6 [&>*:first-child]:lg:pl-0 ${
        cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  type = "button",
  className = "",
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "green" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  title?: string;
}) {
  const styles = {
    primary: "bg-brand text-white hover:bg-brand-strong",
    green: "bg-green text-white hover:brightness-95",
    danger: "border border-red/40 bg-white text-red hover:bg-red-tint",
    secondary: "border border-line bg-white text-ink hover:border-ink-3",
    ghost: "text-ink-2 hover:bg-bg hover:text-ink",
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-brand underline decoration-brand/30 underline-offset-[3px] hover:decoration-brand">
      {children}
    </Link>
  );
}

export function NextLink({ href, label, text }: { href: string; label: string; text: string }) {
  return (
    <Link
      href={href}
      className="no-print group mt-10 flex items-center justify-between gap-6 rounded-2xl border border-line bg-white px-6 py-5 hover:border-green/50"
    >
      <div>
        <div className="text-sm font-medium text-green">Next</div>
        <div className="text-[17px] font-semibold text-ink group-hover:text-brand">{label}</div>
        <div className="text-sm text-ink-2">{text}</div>
      </div>
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-ink-3 transition-transform group-hover:translate-x-1 group-hover:text-brand" aria-hidden>
        <path d="M5 12h14m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

export function FictionalNote({ extra }: { extra?: string }) {
  return (
    <p className="mt-6 text-xs text-ink-3">
      Fictional bank and customers. Emission factors, carbon prices, thresholds and scenarios are illustrative and for demo use
      only.{extra ? ` ${extra}` : ""}
    </p>
  );
}

export function SegmentedControl<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg bg-bg p-0.5 ring-1 ring-line">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              selected ? "bg-white text-ink shadow-[0_1px_2px_rgba(11,31,58,0.14)]" : "text-ink-2 hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Forms ---------- */

export const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px] text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none disabled:bg-bg disabled:text-ink-3";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

export function ReadOnlyNote({ text = "Board viewer is read-only. Switch role in the top bar to make changes." }: { text?: string }) {
  return <p className="rounded-lg bg-bg px-3 py-2 text-sm text-ink-2">{text}</p>;
}
