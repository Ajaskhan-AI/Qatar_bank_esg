"use client";

import { Zap } from "lucide-react";
import { LiveTile } from "@/components/LiveTile";
import { Toast, useToast } from "@/components/Toast";
import { Button, FictionalNote, NextLink, PageIntro, Panel, RagBadge } from "@/components/ui";
import { DC_PANEL } from "@/data/ict";
import { dateTime } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

const SEV = { low: "green", medium: "amber", high: "red" } as const;

export function IctScreen() {
  const m = useModel();
  const logIncident = useDemoStore((s) => s.logIncident);
  const toast = useToast();
  const kri = m.kris.find((k) => k.def.id === "dc-outage")!;
  const next = nextOf("/ict")!;

  const simulate = () => {
    const n = m.incidents.length + 1;
    logIncident({
      id: `INC-${String(431 + n).padStart(4, "0")}`,
      at: `2026-12-${String(Math.min(16 + Math.floor(n / 6), 28)).padStart(2, "0")}T0${n % 9}:2${n % 6}:00.000Z`,
      title: "UPS on battery 6 min (simulated)",
      minutes: 6,
      outage: true,
      severity: "high",
    });
    toast.show("Incident logged. Outage minutes and KRI 7 updated.");
  };

  return (
    <div>
      <PageIntro
        section="ICT resilience monitoring"
        headline={`${m.outageMinutes} outage minutes at the data centre this month: KRI 7 is ${kri.status}.`}
        lead="The same Kuroshio meters that measure emissions watch mains power, UPS, rack load, temperature and humidity in the primary data centre. Events become an incident log that supports business continuity evidence."
      >
        <Button variant="secondary" onClick={simulate}>
          <Zap className="h-4 w-4" aria-hidden /> Simulate an incident
        </Button>
      </PageIntro>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <LiveTile label="Mains power" meterId="DC1-M01" base={DC_PANEL.mainsKW.base} max={DC_PANEL.mainsKW.max} />
        <LiveTile label="UPS load" meterId="DC1-UPS" base={DC_PANEL.upsLoadPct.base} unit="%" decimals={0} max={DC_PANEL.upsLoadPct.max} />
        <LiveTile label="Rack power" meterId="DC1-M03" base={DC_PANEL.rackKW.base} max={DC_PANEL.rackKW.max} />
        <LiveTile label="Hall temperature" meterId="DC1-T01" base={DC_PANEL.temperatureC.base} unit="°C" max={DC_PANEL.temperatureC.max} />
        <LiveTile label="Humidity" meterId="DC1-H01" base={DC_PANEL.humidityPct.base} unit="%" decimals={0} min={DC_PANEL.humidityPct.min} max={DC_PANEL.humidityPct.max} />
      </div>
      <p className="mt-2 text-xs text-ink-3">Thresholds are illustrative. Readings are simulated every 15 seconds.</p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Incident log" description="Created automatically from meter events" padded={false}>
          <div className="overflow-x-auto px-2 pb-2">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Event</th>
                  <th className="px-3 py-2 text-right font-medium">Minutes</th>
                  <th className="px-3 py-2 font-medium">Severity</th>
                </tr>
              </thead>
              <tbody>
                {m.incidents.map((i) => (
                  <tr key={i.id} className={`border-t border-line ${i.thisMonth ? "" : "text-ink-3"}`}>
                    <td className="px-3 py-2 font-medium">{i.id}</td>
                    <td className="num px-3 py-2 whitespace-nowrap">{dateTime(i.at)}</td>
                    <td className="px-3 py-2">
                      {i.title}
                      {i.outage && <span className="ml-2 text-xs font-semibold text-red">counts as outage</span>}
                    </td>
                    <td className="num px-3 py-2 text-right">{i.minutes}</td>
                    <td className="px-3 py-2"><RagBadge rag={SEV[i.severity]} label={i.severity[0].toUpperCase() + i.severity.slice(1)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Feeds KRI 7" description="Data-centre outage minutes this month (December 2026)">
          <div className="flex items-end justify-between">
            <div className="num text-[44px] leading-none font-semibold text-ink">{m.outageMinutes}<span className="text-lg font-normal text-ink-2"> min</span></div>
            <RagBadge rag={kri.status} />
          </div>
          <p className="mt-3 text-sm text-ink-2">
            Green up to {kri.thresholds.amber} min, red above {kri.thresholds.red} min. Minutes on UPS battery or outside thermal limits count as outage. The risk register&apos;s data-centre power risk (CR-04) follows this number.
          </p>
        </Panel>
      </div>
      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
      <Toast message={toast.message} />
    </div>
  );
}
