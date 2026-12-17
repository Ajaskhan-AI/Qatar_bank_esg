# CLAUDE.md: Qatar Bank ESG Demo (Kuroshio Climate Data and Risk Platform)

## 0. Setup: repo, clone, deploy (do this first)

The developer works on **Windows, PowerShell**, with Git, Node.js (LTS), the GitHub CLI (`gh`) and the Vercel CLI available.

1. **Create the GitHub repo and clone it into the dev folder**
   ```powershell
   cd C:\Users\ajask\dev
   gh auth status            # log in with: gh auth login (account Ajaskhan-AI)
   gh repo create Ajaskhan-AI/Qatar_bank_esg --private --clone
   cd Qatar_bank_esg
   ```
   If `gh` is not available: create the repo on github.com (private, empty, name `Qatar_bank_esg`), then
   `git clone https://github.com/Ajaskhan-AI/Qatar_bank_esg.git` inside `C:\Users\ajask\dev`.

2. **Put this file in the repo root as `CLAUDE.md`**, then scaffold the app inside the same folder:
   ```powershell
   npx create-next-app@latest . --ts --tailwind --eslint --app --use-npm --no-src-dir --import-alias "@/*"
   ```

3. **First commit and push**
   ```powershell
   git add .
   git commit -m "Scaffold Qatar bank ESG demo"
   git push -u origin main
   ```

4. **Deploy to Vercel**
   - Option A (recommended): vercel.com → Add New → Project → Import `Ajaskhan-AI/Qatar_bank_esg` → Deploy. Every push to `main` then redeploys automatically.
   - Option B (CLI): `npx vercel` then `npx vercel --prod`.
   - **Vercel project names must be lowercase**: name the project `qatar-bank-esg`. Expected URL: `https://qatar-bank-esg.vercel.app` (Vercel may add a suffix if taken).

5. Commit and push after each build step in section 12, so the live demo stays current.

Reference: an earlier demo for UAE/EU banks lives in `Ajaskhan-AI/bank-carbon-demo` (cloned at `C:\Users\ajask\dev\bank-carbon-demo`). Its calculation engine (`lib/calc`), factor library pattern and evidence screen **may be reused and adapted**. Do not copy its UAE/EU toggle or its branding wording.

---

## 1. What we are building

A polished, clickable web demo of the **Kuroshio Climate Data and Risk Platform** for **banks in Qatar**.

- **Audience:** heads of sustainability, chief risk officers, CFOs, compliance and IT teams at Qatari banks.
- **Core message:** *"From estimates to evidence: measured climate data and risk tools for Qatar's banks."*
- **Supporting line:** *"We measure, the bank proves it, the auditor trusts it."*
- **Demo length:** a guided 7-minute click-through, with deeper screens for Q&A.

This is a **demo, not production software**. All data is fictional. All emission factors, carbon prices and scenario values are illustrative and must be labelled as such in the UI.

---

## 2. Key decisions (fixed)

| Decision | Choice |
|---|---|
| Market | **Qatar only**. Currency **QAR**. No market toggle |
| Bank | One fictional bank: **Al Bidda Bank (Demo)** |
| Depth | Mock data, but **real calculations run in the browser** (no hard-coded results) |
| Backend | None. Static site plus mock data. Live readings simulated client-side. State in memory (Zustand), optionally persisted to `localStorage` |
| Roles | A role switcher in the top bar: **Sustainability analyst (maker)**, **Risk manager (checker)**, **Board viewer (read-only)** |
| Islamic banking | **Do not mention** Islamic banking, Sharia or Islamic contract types anywhere |
| Hosting | Vercel |

---

## 3. Tech stack

- **Next.js** (App Router, latest stable) + **TypeScript** (strict)
- **Tailwind CSS**
- **Recharts** for charts
- **lucide-react** for icons
- **Zustand** for global state (role, customer upgrades, submissions, manual entries, approvals, audit log, risk register edits, tour step)
- **IBM Plex Sans** via `@fontsource-variable/ibm-plex-sans`, imported in `app/layout.tsx` (not in CSS)
- **Vitest** for unit tests of the calculation engine
- No database, no auth, no external API calls at runtime

Commands:
```
npm run dev      # local dev (http://localhost:3000)
npm run build    # must pass with no type errors
npm run lint
npm test         # unit tests
```

---

## 4. Folder structure

```
/app
  layout.tsx                      # shell: sidebar, top bar, role switcher, demo banner, tour
  /(demo)/overview/page.tsx
  /(demo)/operations/page.tsx
  /(demo)/evidence/[recordId]/page.tsx
  /(demo)/financing/page.tsx      # financing book + upgrade moment
  /(demo)/customer-portal/page.tsx
  /(demo)/data-entry/page.tsx     # manual entry, approvals queue, audit log
  /(demo)/risk/register/page.tsx
  /(demo)/risk/kris/page.tsx
  /(demo)/risk/appetite/page.tsx
  /(demo)/risk/transition/page.tsx
  /(demo)/risk/scenarios/page.tsx
  /(demo)/onboarding/page.tsx     # customer climate check
  /(demo)/reports/page.tsx
  /(demo)/api/page.tsx
  /(demo)/ict/page.tsx
  /(demo)/security/page.tsx
/components
/lib
  /calc        # pure functions, unit tested: scope1, scope2, pcaf, quality, kri, appetite, transition, scenarios, onboarding
  /factors     # illustrative, versioned factors (Qatar)
  /simulate    # live meter simulator
  store.ts
/data          # seeded mock data generator + fixtures
/tests
```

Redirect `/` to `/overview` in `next.config.ts` (`redirects()`), not with `redirect()` in a page.

Rule: **every number shown in the UI must come from `/lib/calc` applied to `/data` and the current state.** Never type a result into a component.

---

## 5. The fictional bank and data

### 5.1 Bank
- **Al Bidda Bank (Demo)**, HQ in West Bay, Doha.
- 10 branches across Doha, Lusail, Al Wakrah, Al Rayyan, Al Khor and Umm Salal; 1 data centre.
- Always show "(Demo)" or the demo banner. Never use the name or logo of a real bank, company or regulator.

### 5.2 Sites and meters
Each site has meters: main incomer, HVAC (cooling, the largest load), UPS/IT, lighting and small power, generator. 12 months of monthly totals plus a live 15-second simulator for HQ and the data centre. Cooling load must peak in June to September.

### 5.3 Fuel and refrigerant
Generator diesel and fleet fuel logs per month; a few refrigerant top-up events (R-410A, R-32, R-134a).

### 5.4 Certificates
Partial renewable certificate coverage of HQ electricity for market-based Scope 2.

### 5.5 Customers (financing book)
30 fictional companies. Sectors relevant to Qatar: aluminium, fertilisers, steel, cement, petrochemicals, construction, real estate, hospitality, logistics, shipping, retail, food and beverage, healthcare, utilities, light manufacturing.

Each customer has: name, sector, amount outstanding (QAR), equity, debt, revenue, EBITDA, Scope 1+2 emissions, data source type, starting PCAF score (mostly 4 to 5, a few 2 to 3), **EU export share** (for CBAM sectors), and a simulated **metered** Scope 1+2 value used when meters are "connected".

Use a seeded random generator so data is identical on every load. Numbers must be internally consistent and plausible by sector. **Fictional names only.**

---

## 6. Calculation rules

### 6.1 Core
`emissions (kgCO2e) = activity × emission factor`; report in **tCO2e** (÷ 1000), 1 to 2 decimals.

### 6.2 Scope 1
Diesel: litres × diesel factor. Fleet: litres × fuel factor. Refrigerant: kg leaked × GWP.

### 6.3 Scope 2
- Location-based: kWh × Qatar grid factor.
- Market-based: (kWh − certificate kWh) × residual factor; certificate kWh × 0.
- Always show both.

### 6.4 Financed emissions (PCAF, Scope 3 Category 15)
- `attribution factor = amount outstanding ÷ (equity + debt)`
- `financed emissions = attribution factor × customer Scope 1+2`
- Portfolio total = sum; also by sector.

### 6.5 PCAF data quality score (1 best, 5 weakest)
- 1: reported and third-party verified
- 2: reported unverified, or calculated from **measured** energy and fuel (Kuroshio meters)
- 3: estimated from physical activity or production data
- 4: estimated from revenue × sector intensity
- 5: estimated from amount outstanding or assets × sector average

Portfolio score = financed-emissions-weighted average.

### 6.6 Quality flag on every figure
`measured` | `calculated` | `estimated`, shown everywhere with the visual language in section 9.

### 6.7 Illustrative factors (`/lib/factors/qatar.ts`)
Each factor: `id`, `value`, `unit`, `sourceLabel`, `version`, `previous?`, `illustrative: true`.

| Factor | Illustrative value |
|---|---|
| Qatar grid electricity (location-based) | 0.45 kgCO2e/kWh (previous version 0.47) |
| Residual mix (market-based) | 0.46 kgCO2e/kWh |
| Diesel | 2.68 kgCO2e/litre |
| Petrol | 2.31 kgCO2e/litre |
| R-410A GWP | 2088 |
| R-32 GWP | 675 |
| R-134a GWP | 1430 |
| EU carbon price for CBAM views | EUR 75/tCO2e, converted at an illustrative QAR rate |

Label all of these **"Illustrative, for demo only"** in the UI and on the evidence screen.

### 6.8 Transition risk (`/lib/calc/transition.ts`)
- **Carbon cost** for a customer = Scope 1+2 × carbon price.
- **Carbon cost as % of EBITDA** = carbon cost ÷ EBITDA.
- **Rating:** green < 5%, amber 5 to 10%, red > 10% (illustrative thresholds, editable in the UI).
- **CBAM exposure** (CBAM sectors only: aluminium, fertilisers, iron and steel, cement, hydrogen) = Scope 1+2 × EU export share × EU carbon price.
- Portfolio views: amount outstanding in red/amber/green customers; heatmap of sector × rating.

### 6.9 Scenario analysis (`/lib/calc/scenarios.ts`)
Three simplified scenarios with illustrative carbon price paths (QAR per tCO2e) for 2030, 2040 and 2050:
- **Current policies** (low)
- **Delayed transition** (low then sharply higher)
- **Net zero 2050** (high and rising)

For each scenario and year: carbon cost per customer, % of EBITDA, rating, amount outstanding at risk (red), and portfolio summary. Label clearly: *"Simplified, illustrative scenarios inspired by NGFS-style pathways; not official NGFS data."*

### 6.10 KRIs (`/lib/calc/kri.ts`)
Computed live from state:
1. Share of financed emissions that is measured (%)
2. Portfolio PCAF score
3. Share of financed emissions in high-carbon sectors (%)
4. Amount outstanding with red carbon-cost rating (QAR)
5. Number of customers above an emissions-intensity limit (tCO2e per QAR million revenue)
6. CBAM exposure total (QAR)
7. Data-centre outage minutes this month
8. Manual entries awaiting approval

Each KRI has green/amber/red thresholds, a 12-month trend (seeded history plus current value) and an owner role.

### 6.11 Risk appetite (`/lib/calc/appetite.ts`)
A set of board limits, each linked to a KRI, for example:
- Financed emissions intensity below X tCO2e per QAR million
- No more than Y% of financing in red-rated customers
- Portfolio PCAF score at or below Z by year end
- Measured share at least W%

Status = within / near limit (within 10%) / breached. Breaches show as alerts in the top bar and on the Overview.

### 6.12 Customer onboarding check (`/lib/calc/onboarding.ts`)
A short questionnaire (sector, energy use known?, emissions reported?, verified?, EU exports?, transition plan?) → a climate data score and a provisional PCAF score, plus a recommendation ("connect meters", "request bills", "request report").

### 6.13 Tests
Unit-test every function in `/lib/calc`, including:
- Amount QAR 10M, equity+debt QAR 50M, Scope 1+2 = 5,000 tCO2e → financed = 1,000 tCO2e
- Upgrading a customer from score 4 to 2 lowers the portfolio score
- Carbon cost % of EBITDA thresholds produce the right rating
- A limit at 95% of its threshold shows "near limit"
- Maker cannot approve their own entry

---

## 7. Data entry, approvals and audit (maker-checker)

- Manual entry forms: reported emissions, production data, fuel log, refrigerant event, customer questionnaire. Plus **bulk upload** from CSV (provide a downloadable template) with row validation.
- Every entry gets status `pending` → `approved` or `rejected`, an attached document (any file, name only stored), and a quality tag: manual data is **"reported"** or **"estimated"**, never "measured".
- **Maker-checker:** the role that submitted an entry cannot approve it. Switch role to Risk manager to approve or reject with a comment.
- Approved entries flow into calculations immediately; rejected ones do not.
- **Audit log:** every submit, approve, reject, meter connection, risk edit and limit change, with timestamp, role and before/after values. Filterable and exportable as CSV.

---

## 8. Screens

### Global shell
- Sidebar in demo order, grouped: **Measure** (Overview, Own operations, Financing book, Customer portal, Data entry), **Manage risk** (Risk register, KRIs, Risk appetite, Transition and CBAM, Scenarios, Onboarding check), **Report and connect** (Reports, API, ICT resilience, Security and hosting).
- Top bar: wordmark, **role switcher**, a **data-quality meter** (share of total footprint that is measured), risk appetite alert bell, "Demo data" badge.
- Slim banner on every screen: "Demo environment: fictional data, illustrative factors and scenarios."
- **Guided tour** button: one step per key screen with a short caption, about 7 minutes end to end.
- Each page opens with a one-sentence takeaway headline and ends with a "Next" link to the following screen.

### 1. Overview
- KPIs: own Scope 1, Scope 2 (location and market), financed emissions, portfolio PCAF score, measured share, risk appetite status.
- **Reporting timeline:** FY2026 IFRS S1/S2 report (Scope 1 and 2) and FY2028 Scope 3, with "months remaining" computed from today's date.
- Monthly Scope 1+2 trend; live kW tiles for HQ and the data centre.
- Each KPI clicks through to its detail screen.

### 2. Own operations
Site list with Scope 1 and 2 and data completeness; site detail with meters, monthly consumption (cooling peak in summer), diesel, refrigerant; location- vs market-based Scope 2 with certificate coverage.

### 3. Evidence drill-down (auditors)
Figure and quality badge → source (site, meter or document, entry ID) → raw readings or entry details → factor used (value, unit, source label, version, illustrative note) → step-by-step calculation with real numbers → version history (factor v2025 → v2026, approvals) → **Download evidence pack** (JSON and CSV).

### 4. Financing book + upgrade moment (key screen)
- Table of 30 customers: sector, amount outstanding (QAR), attribution, financed emissions, PCAF score, data source, carbon-cost rating, CBAM flag.
- Charts: financed emissions by sector; PCAF score distribution.
- Portfolio score shown prominently.
- **Upgrade moment:** "Connect Kuroshio meters" on customers scored 3 to 5 → score 2, figure re-derived from metered data, row animates, portfolio score, KRIs and charts update live, toast "Data quality improved from 4 to 2". Logged in the audit log.
- **Reset demo** restores the starting state.

### 5. Customer portal
Friendly SME view: upload an electricity bill (any file) → simulated reading → extracted fields (period, kWh, masked account number, amount in QAR) → confirm. Manual diesel and fuel entry. Submissions enter the approvals queue as "reported".

### 6. Data entry and approvals
Entry forms, CSV bulk upload, approvals queue (maker-checker), audit log (section 7).

### 7. Risk register
- About 12 seeded climate risks across transition, physical, legal, reputational and data categories, for example: carbon cost on high-emitting customers; EU CBAM charges on exporters; extreme heat and cooling failure at branches; data-centre power disruption; flood risk to collateral; greenwashing claims on green financing; disclosure errors from estimated data; customer data unavailable for Scope 3.
- Fields: ID, title, category, cause, impact on credit / market / operational risk, owner role, likelihood 1 to 5, impact 1 to 5, inherent score, controls, residual score, actions, review date, linked KRIs.
- Heatmap (likelihood × impact). Add and edit risks (changes are logged).
- **Live links:** e.g. the "estimated data" risk's residual likelihood falls as measured share rises; the CBAM risk's impact follows CBAM exposure.

### 8. KRIs
Dashboard of the KRIs in 6.10 with RAG status, trend sparkline, threshold editor (logged), owner role.

### 9. Risk appetite
Board limits list with linked KRI, current value, limit, status, and history; a **board report view** (printable) summarising status and breaches. Limit changes need the Risk manager role and are logged.

### 10. Transition risk and CBAM
Carbon price slider; per-customer carbon cost and % of EBITDA; RAG ratings; sector × rating heatmap; CBAM exposure for exporters; amount outstanding by rating.

### 11. Scenarios
Scenario selector and year (2030, 2040, 2050); portfolio impact chart; top 10 most affected customers; amount outstanding at risk; illustrative label.

### 12. Onboarding check
New corporate customer questionnaire → climate data score, provisional PCAF score and recommended next step; option to add the customer to the financing book (goes to approvals).

### 13. Reports
**IFRS S2-style view, inspired by the QCB Sustainability Reporting Framework:** four sections (Governance, Strategy, Risk management, Metrics and targets). Metrics: Scope 1, 2 (location and market), Scope 3 financed emissions by sector with PCAF scores and measured share per row; risk management pulls the register, KRIs and appetite summary. Show a note that Scope 3 may use the transition relief for FY2026 and FY2027. Label: *"Simplified view inspired by IFRS S2; not an official template."* Export CSV.

### 14. API
Sample endpoints generated from live state: `GET /v1/entities/{id}/emissions?period=2026`, `GET /v1/portfolio/financed-emissions`, `GET /v1/records/{id}/evidence`, `GET /v1/risk/kris`, `GET /v1/risk/register`, `POST /v1/entries` (manual entry). Webhook example: "new monthly figures available". Note: "Delivered into your reporting, risk and GRC systems."

### 15. ICT resilience
Data-centre panel: mains, UPS, rack power, temperature, humidity tiles with thresholds; incident log ("UPS on battery 4 min", "Rack temperature above 27 °C for 12 min"); outage minutes feed KRI 7. Title: "ICT resilience monitoring" (supports business continuity evidence).

### 16. Security and hosting
A layered architecture diagram (Data sources → Data collection → Kuroshio core platform → Applications → Bank teams and systems) and a security panel: hosted in a Qatar data centre region or on the bank's own servers, encryption in transit and at rest, single sign-on and role-based access, full audit log, open data export. Wording: "designed to support QCB data handling and cloud rules", never "approved".

---

## 9. Design

**Visual language:** clean, light, bank-grade, with a sustainable green accent.

- **Brand blue** `#004BBC` (primary: logo, headings accents, measured data). **Green** `#0E8A5F` (secondary accent: section labels, success states, highlights, sustainability cues). Light green tint `#E2F3EA`. Light blue tint `#DCE7F8`.
- Text: deep navy `#0B1F3A`, secondary `#34465E`. Surfaces: white, light grey `#F3F6FA`, borders `#DCE3EC`.
- **Data quality:** measured = solid brand blue; calculated = light blue `#8FB0E6`; estimated = grey diagonal hatching. Use consistently in every chart and badge.
- **RAG colours** for risk: green `#0E8A5F`, amber `#D98E04`, red `#C62828`, always with a text label (never colour alone).
- Font: IBM Plex Sans. **Readable sizes:** body at least 15 px, table text at least 14 px, nothing below 12 px. Good contrast everywhere.
- Wordmark: `public/brand/Kuroshio_AI_wordmark.png` (copy from the earlier demo repo) in the top bar, with a thin green underline.
- One main visual per page; details behind "Show all". Generous spacing.
- Must look good on a 1366×768 laptop projector and large monitors; usable on mobile (collapsible sidebar).
- Subtle animation only for live tiles and the upgrade moment.

---

## 10. Honesty rules (do not break)

- Every screen shows that the data is fictional.
- Factors, carbon prices, thresholds and scenarios are labelled illustrative.
- Reports say "simplified, inspired by" IFRS S2 / the QCB framework; never claim compliance, certification or QCB approval.
- No real bank, company, regulator or person names or logos (regulators and standards may be named in plain text: QCB, QFMA, IFRS S1 and S2, PCAF, GHG Protocol, EU CBAM, NGFS).
- No mention of Islamic banking.
- No prices for Kuroshio services.

---

## 11. Non-goals

No real authentication, database, file storage, OCR or external APIs. Bill reading, uploads and API responses are simulated.

---

## 12. Build order (commit and push after each step)

1. Repo, scaffold, shell, theme, fonts, role switcher, store, Vercel deploy (section 0)
2. Factor library + calculation engine + unit tests
3. Seeded mock data generator
4. Overview + Own operations + live simulator
5. Evidence drill-down
6. Financing book + upgrade moment
7. Customer portal + Data entry, approvals and audit log
8. Risk register + KRIs + Risk appetite
9. Transition and CBAM + Scenarios + Onboarding check
10. Reports + API
11. ICT resilience + Security and hosting
12. Guided tour, polish, responsive check, final deploy

## 13. Definition of done

- `npm run build`, lint and tests pass
- Every displayed number traces back to `/lib/calc` and `/data`
- Upgrade moment, maker-checker, audit log and Reset work reliably
- KRIs and risk appetite update live when data changes
- Guided tour runs end to end in about 7 minutes
- Deployed to Vercel and auto-deploys on push to `main`
