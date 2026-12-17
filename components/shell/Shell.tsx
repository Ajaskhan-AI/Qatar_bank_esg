"use client";

import { useEffect, useState } from "react";
import { useDemoStore } from "@/lib/store";
import { DemoBanner } from "./DemoBanner";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { TourCard } from "./Tour";

export function Shell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);

  // Restore saved demo state after the first render, so server and client HTML match.
  useEffect(() => {
    void useDemoStore.persist.rehydrate();
  }, []);

  return (
    <div className="min-h-screen bg-bg text-ink">
      <DemoBanner />
      <TopBar onMenu={() => setNavOpen(true)} />
      <div className="mx-auto flex max-w-[1500px]">
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        <main className="min-w-0 flex-1 px-4 pt-7 pb-40 sm:px-6 lg:pr-8">{children}</main>
      </div>
      <TourCard />
    </div>
  );
}
