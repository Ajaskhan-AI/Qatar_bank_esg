"use client";

import { FileCheck, Upload } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, Field, FictionalNote, inputClass, NextLink, PageIntro, Panel, QualityTag } from "@/components/ui";
import { DATA } from "@/data";
import { billEmissions } from "@/lib/model";
import { QATAR_FACTORS } from "@/lib/factors";
import { dateTime, num, qar, tonnes } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { portalCustomers, simulateBillReading, type ExtractedBill } from "@/lib/portal";
import { useDemoStore } from "@/lib/store";

type Step = "upload" | "reading" | "confirm" | "sent";

export function CustomerPortalScreen() {
  const customers = useMemo(() => portalCustomers(DATA.customers), []);
  const [customerId, setCustomerId] = useState(customers.find((c) => c.id === "C023")?.id ?? customers[0].id);
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [bill, setBill] = useState<ExtractedBill | null>(null);
  const [diesel, setDiesel] = useState("");
  const [petrol, setPetrol] = useState("");
  const [sentId, setSentId] = useState<string | null>(null);
  const submitEntry = useDemoStore((s) => s.submitEntry);
  const entries = useDemoStore((s) => s.entries);
  const customer = customers.find((c) => c.id === customerId)!;

  const reset = (id: string) => {
    setCustomerId(id);
    setStep("upload");
    setBill(null);
    setFileName(null);
    setDiesel("");
    setPetrol("");
    setSentId(null);
  };

  const read = (name: string) => {
    setFileName(name);
    setStep("reading");
    setTimeout(() => {
      const b = simulateBillReading(customer);
      setBill(b);
      setStep("confirm");
    }, 1400);
  };

  const dieselL = Number(diesel) || 0;
  const petrolL = Number(petrol) || 0;
  const preview = bill
    ? billEmissions(
        { kind: "customer-bill", customerId, period: bill.period, kWh: bill.kWh, accountMasked: bill.accountMasked, amountQAR: bill.amountQAR, dieselLitres: dieselL, petrolLitres: petrolL },
        QATAR_FACTORS,
      )
    : null;

  const send = () => {
    if (!bill) return;
    const id = submitEntry(
      { kind: "customer-bill", customerId, period: bill.period, kWh: bill.kWh, accountMasked: bill.accountMasked, amountQAR: bill.amountQAR, dieselLitres: dieselL, petrolLitres: petrolL },
      fileName,
      "customer",
    );
    setSentId(id);
    setStep("sent");
  };

  const mine = entries.filter((e) => "customerId" in e.payload && e.payload.customerId === customerId);
  const next = nextOf("/customer-portal")!;

  return (
    <div>
      <PageIntro
        section="Customer portal"
        headline="A small customer sends its energy data in two minutes, and the bank gets a calculated figure instead of a sector guess."
        lead="This is the customer's view. Bill reading is simulated: no file leaves the browser and only the file name is stored."
      >
        <label className="text-sm text-ink-2">
          Viewing as customer
          <select value={customerId} onChange={(e) => reset(e.target.value)} className={`${inputClass} mt-1 w-64`}>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </PageIntro>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-[0_8px_30px_rgba(11,31,58,0.06)] sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold tracking-wide text-green uppercase">Al Bidda Bank (Demo) · Climate data portal</div>
              <h2 className="mt-1 text-[22px] font-semibold text-ink">Welcome, {customer.name}</h2>
            </div>
            <span className="rounded-full bg-bg px-3 py-1 text-xs text-ink-2">{customer.sector}</span>
          </div>

          {step === "upload" && (
            <div className="mt-6">
              <p className="text-[15px] text-ink-2">Step 1 of 2. Upload your latest electricity statement. Any file works in this demo.</p>
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center hover:border-green hover:bg-green-tint/40">
                <Upload className="h-7 w-7 text-green" aria-hidden />
                <span className="text-[15px] font-medium text-ink">Choose a file</span>
                <span className="text-sm text-ink-3">PDF, image or spreadsheet</span>
                <input type="file" className="sr-only" onChange={(e) => e.target.files?.[0] && read(e.target.files[0].name)} />
              </label>
              <button type="button" onClick={() => read("sample_electricity_statement.pdf")} className="mt-3 text-sm font-medium text-brand hover:underline">
                Use a sample bill instead
              </button>
            </div>
          )}

          {step === "reading" && (
            <div className="mt-10 flex flex-col items-center gap-3 py-10 text-center">
              <span className="h-10 w-10 animate-spin rounded-full border-4 border-green-tint border-t-green" aria-hidden />
              <p className="text-[15px] text-ink-2">Reading {fileName}…</p>
              <p className="text-xs text-ink-3">Simulated reading, no OCR</p>
            </div>
          )}

          {step === "confirm" && bill && preview && (
            <div className="mt-6 space-y-6">
              <div>
                <p className="flex items-center gap-2 text-[15px] text-ink-2">
                  <FileCheck className="h-4 w-4 text-green" aria-hidden /> We read these fields from <span className="font-medium text-ink">{fileName}</span>. Please check them.
                </p>
                <dl className="mt-3 grid gap-3 rounded-xl bg-bg p-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-ink-3">Billing period</dt>
                    <dd className="text-[15px] text-ink">{bill.period}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Electricity used</dt>
                    <dd className="num text-[15px] font-semibold text-ink">{num(bill.kWh)} kWh</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Account number</dt>
                    <dd className="num text-[15px] text-ink">{bill.accountMasked}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Amount billed</dt>
                    <dd className="num text-[15px] text-ink">{qar(bill.amountQAR)}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-[15px] text-ink-2">Step 2 of 2. Diesel and fuel used in the same 12 months (generators, vans, trucks).</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Diesel (litres)" hint={`Typical for your size: about ${num(bill.suggestedDieselLitres)} L`}>
                    <input inputMode="numeric" value={diesel} onChange={(e) => setDiesel(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} placeholder="0" />
                  </Field>
                  <Field label="Petrol (litres)" hint={`Typical for your size: about ${num(bill.suggestedPetrolLitres)} L`}>
                    <input inputMode="numeric" value={petrol} onChange={(e) => setPetrol(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} placeholder="0" />
                  </Field>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line p-4">
                <div>
                  <div className="text-sm text-ink-2">Your Scope 1 and 2, calculated</div>
                  <div className="num text-[24px] font-semibold text-ink">{tonnes(preview.tCO2e)}</div>
                </div>
                <Button variant="green" onClick={send}>
                  Confirm and send to the bank
                </Button>
              </div>
            </div>
          )}

          {step === "sent" && (
            <div className="mt-8 rounded-2xl bg-green-tint p-6">
              <div className="text-[17px] font-semibold text-green">Thank you. Your data was sent as {sentId}.</div>
              <p className="mt-1 text-[15px] text-ink-2">
                The bank will review it. It is tagged as <strong>reported</strong> data and enters the approvals queue.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/data-entry" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-strong">
                  See it in the approvals queue
                </Link>
                <button type="button" onClick={() => reset(customerId)} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-2 hover:bg-white">
                  Send another
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="How the bank uses it">
            <ol className="list-decimal space-y-2 pl-5 text-[15px] text-ink-2">
              <li>Electricity × Qatar grid factor ({QATAR_FACTORS.gridElectricity.value} kgCO₂e/kWh, illustrative).</li>
              <li>Diesel × {QATAR_FACTORS.diesel.value} and petrol × {QATAR_FACTORS.petrol.value} kgCO₂e per litre.</li>
              <li>A risk manager approves the entry (maker-checker).</li>
              <li>The customer moves to PCAF score 2: calculated from actual energy use.</li>
            </ol>
          </Panel>
          {preview && step === "confirm" && (
            <Panel title="Calculation preview">
              <div className="rounded-xl bg-ink p-4 font-mono text-[13px] leading-relaxed text-white/90">
                {preview.steps.map((s, i) => (
                  <div key={i}>{s}</div>
                ))}
              </div>
            </Panel>
          )}
          <Panel title="Submissions from this customer">
            {mine.length === 0 ? (
              <p className="text-sm text-ink-3">None yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {mine.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3">
                    <span>
                      <span className="font-medium text-ink">{e.id}</span> <span className="text-ink-3">{dateTime(e.submittedAt)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <QualityTag flag="calculated" label={e.quality === "reported" ? "Reported" : "Estimated"} />
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${e.status === "approved" ? "bg-green-tint text-green" : e.status === "rejected" ? "bg-red-tint text-red" : "bg-amber-tint text-amber-text"}`}>
                        {e.status}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
