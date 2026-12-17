# Kuroshio Climate Data and Risk Platform: Qatar bank demo

Clickable demo for banks in Qatar, built around a fictional bank, **Al Bidda Bank (Demo)**.
All data is fictional; factors, carbon prices, thresholds and scenarios are illustrative. See `CLAUDE.md` for the full brief.

```
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
npm test
```

- `lib/calc`: pure, unit-tested calculation engine (Scope 1/2, PCAF, quality, transition, CBAM, scenarios, KRIs, appetite, onboarding, maker-checker, risk links)
- `lib/factors/qatar.ts`: illustrative, versioned factor library
- `data/`: seeded mock data (sites, meters, 30 customers, risks, ICT incidents, seed entries)
- `lib/model.ts`: turns data + demo state into every figure on screen
- `lib/store.ts`: Zustand store (role, meter connections, entries, approvals, audit log, edits), saved to `localStorage`

Deploy: import the repo in Vercel as project `qatar-bank-esg`; every push to `main` redeploys.
