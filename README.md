# Dispensa

**Pharmacist AR support tool** for reviewing electronic prescriptions sent by doctors, checking accuracy, and surfacing drug–drug interaction warnings.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

> **Demo / decision-support only.** Dispensa is not a certified drug database (not Lexicomp, First Databank, or Micromedex). Do not use it for real dispensing without validated clinical content, legal review, and regulatory clearance.

---

## Features

| Area | Capability |
|------|------------|
| **Rx queue** | Incoming e-prescriptions with priority, source, and workflow status |
| **AR workspace** | Patient hologram, med lines, signature status, and safety anchors over camera or simulated AR |
| **Accuracy engine** | Identity, NPI, eRx signature, DEA (controlled), strength, boxed warnings, pregnancy risk, qty/days, allergies, duplicates |
| **Interactions** | New Rx lines + patient profile meds (e.g. warfarin×amiodarone, opioid×benzo, nitrate×PDE-5) |
| **QR / barcode** | Scan Dispensa QR codes, enter Rx numbers, or open demo QR tiles |
| **PDF eRx import** | Upload PDF/`.txt`; extract text and map catalog drugs |
| **SpaceXAI narratives** | Pharmacist-style clinical summary via xAI Grok (`XAI_API_KEY`) or local fallback |
| **Actions** | Verify, flag, dispense (gated on hard stops), reject, contact prescriber |

---

## Requirements

- **Node.js** 20+ (22 recommended)
- **npm** 10+
- Optional: camera for live AR and QR scanning
- Optional: [xAI API key](https://console.x.ai) for SpaceXAI narratives

---

## Quick start

```bash
git clone <your-repo-url> dispensa
cd dispensa
npm install
npm run dev
```

Open the URL Vite prints (usually **http://localhost:5173**).

| Action | Where |
|--------|--------|
| Enable live AR background | AR toolbar → **Enable AR camera** |
| QR / barcode / PDF intake | Header → **Scan / Import** |
| Clinical narrative | Right panel → **Generate narrative** |

### SpaceXAI narratives (optional)

```bash
export XAI_API_KEY=xai-...   # from https://console.x.ai
npm run dev
```

`POST /api/summarize` is served by a Vite middleware plugin so the key stays **server-side**. Without a key, Dispensa still returns a structured local narrative.

You can also put the key in a git-ignored `.env` / `.env.local` if your shell loads it for the Vite process:

```bash
# .env.local (not committed)
XAI_API_KEY=xai-...
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server (includes `/api/summarize`) |
| `npm run build` | Typecheck + production build → `dist/` |
| `npm run preview` | Preview production build (summarize API still available in preview) |
| `npm run lint` | Run oxlint |

---

## Intake workflows

| Path | How |
|------|-----|
| **QR scan** | **Scan / Import** → Scan → Start scanner, or paste `RX-2026-88421` |
| **Demo QR** | Intake → Demo QR → click a tile (or print and scan) |
| **PDF / text** | Intake → PDF eRx → choose file, **Load sample eRx**, or upload `public/samples/sample-erx.pdf` |

QR payload format: `DISPENSA:RX:{id}|{rxNumber}`

---

## Demo scenarios

| Patient | Why it’s interesting |
|---------|----------------------|
| **Margaret Chen** | Warfarin + amiodarone (major) while on aspirin |
| **Derek Alvarez** | Oxycodone + alprazolam (critical); clarithromycin + simvastatin (critical) |
| **Helen Brooks** | Spironolactone + KCl with ACEI on profile |
| **Robert Kim** | Sildenafil while on nitroglycerin (absolute contraindication) |
| **Aisha Rahman** | Failed eRx signature + aspirin allergy with ibuprofen |
| **Thomas Nguyen** | Cleaner refill — may pass for dispense after review |

Sample import files live under `public/samples/`.

---

## Project layout

```
dispensa/
├── public/
│   └── samples/           # sample-erx.txt, sample-erx.pdf
├── server/
│   └── summarizePlugin.ts # Vite middleware → SpaceXAI / local narrative
├── src/
│   ├── components/        # Queue, AR viewer, safety panel, intake, narrative
│   ├── data/              # Drug catalog, interaction rules, demo Rxs
│   ├── hooks/             # Camera / getUserMedia
│   ├── types/             # Shared TypeScript models
│   └── utils/             # safetyEngine, qrPayload, pdfParser, narrative
├── index.html
├── package.json
├── vite.config.ts
├── LICENSE
└── README.md
```

Extend clinical rules in:

- `src/data/drugs.ts` — formulary / product metadata  
- `src/data/interactions.ts` — pairwise interaction rules  
- `src/utils/safetyEngine.ts` — accuracy checks and risk rollup  

---

## Tech stack

- **React 19** + **TypeScript** + **Vite 8**
- **lucide-react** — icons  
- **html5-qrcode** — QR camera scanning  
- **qrcode** — Rx QR generation  
- **pdfjs-dist** — PDF text extraction  
- **openai** (OpenAI-compatible client) → **SpaceXAI / xAI** (`https://api.x.ai/v1`, model `grok-4.5`)

---

## Environment

| Variable | Required | Description |
|----------|----------|-------------|
| `XAI_API_KEY` | No | xAI API key for SpaceXAI clinical narratives |

Never commit API keys. Keep them in the environment or a git-ignored `.env.local`.

---

## Safety & disclaimer

- Interaction and dosing logic is **demo-grade** and incomplete relative to production clinical systems.  
- Allergy and pregnancy checks are heuristic.  
- Dispense gating is for UX demonstration only.  
- Authors and contributors accept **no liability** for clinical decisions made with this software.

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Contributing

1. Fork and create a feature branch.  
2. Keep clinical rules explicit and reviewable in `src/data/`.  
3. Run `npm run build` before opening a PR.  
4. Do not commit secrets, PHI, or real patient data.
