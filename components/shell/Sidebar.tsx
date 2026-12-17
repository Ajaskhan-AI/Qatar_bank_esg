"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { GROUPS, NAV } from "@/lib/nav";
import { NAV_ICONS } from "./icons";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = NAV.find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
  return (
    <div className="space-y-6">
      {GROUPS.map((group) => (
        <div key={group}>
          <div className="px-3 pb-1.5 text-xs font-semibold tracking-wide text-green uppercase">{group}</div>
          <ul className="space-y-0.5">
            {NAV.filter((n) => n.group === group).map((item) => {
              const isActive = active?.href === item.href;
              const Icon = NAV_ICONS[item.icon];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[15px] transition-colors ${
                      isActive ? "bg-brand-tint font-semibold text-brand" : "text-ink-2 hover:bg-white hover:text-ink"
                    }`}
                  >
                    <Icon aria-hidden className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onClose();
    // close the mobile drawer whenever the page changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      <aside className="no-print hidden w-60 shrink-0 lg:block">
        <nav className="sticky top-[73px] max-h-[calc(100vh-73px)] overflow-y-auto px-3 py-7" aria-label="Demo screens">
          <NavList />
        </nav>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={onClose} />
          <nav className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-bg px-3 py-5 shadow-xl" aria-label="Demo screens">
            <div className="mb-4 flex justify-end">
              <button type="button" onClick={onClose} className="rounded-lg p-2 text-ink-2 hover:bg-white" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavList onNavigate={onClose} />
          </nav>
        </div>
      )}
    </>
  );
}
