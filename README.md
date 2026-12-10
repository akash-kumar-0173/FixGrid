# FixGrid — AI Service Diagnosis, Geospatial Dispatch & Escrow

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://fixgrid-i3fq.onrender.com/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-WAL%20Mode-003B57?style=for-the-badge&logo=sqlite)](https://www.sqlite.org/)

**Live App:** [https://fixgrid-i3fq.onrender.com/](https://fixgrid-i3fq.onrender.com/)  
**Technician Console:** [https://fixgrid-i3fq.onrender.com/technician](https://fixgrid-i3fq.onrender.com/technician)

---

## Overview

**FixGrid** is a full-stack hyperlocal service marketplace that connects **RAG-based appliance/vehicle diagnosis**, **geospatial technician matching**, **multi-tab live chat**, and **OTP-verified escrow payments** into a single end-to-end workflow.

## Key Features

- **RAG Manual Diagnosis (`/api/diagnose`, `/api/manuals`)**
  - Retrieves relevant manufacturer manual sections (LG, Daikin, Whirlpool, Bosch, Honda), cites exact sections, and extracts structured JSON (`issueCategory`, `urgency`, `estimatedCostRange`, `partsNeeded`, `safetyNote`).
  - Supports optional `OPENAI_API_KEY` (`gpt-4o-mini`) grounded in retrieved manual chunks with automatic local RAG fallback.
  - Protected by a sliding-window rate limiter and `zod` schema validation.
- **Geospatial Technician Dispatch (`/api/technicians` + Leaflet)**
  - Filters nearby verified technicians using Haversine distance, skill tags, and live browser GPS (`navigator.geolocation`).
  - Allows real technicians to register with their live GPS coordinates via `/technician`.
- **Multi-Tab Live Chat & Photo Uploads (`/`, `/technician`, `/api/bookings`)**
  - Pins the AI diagnostic summary into a 1:1 chat room synced via SQLite (`better-sqlite3` in WAL mode).
  - Supports in-chat photo uploads and custom structured quotes from the Technician Console.
- **Escrow, Signed Webhooks & OTP Release (`/api/escrow`, `/api/webhooks/payment`)**
  - Idempotent escrow locking (`idempotency_keys`), HMAC-SHA256 webhook signature verification (`crypto.timingSafeEqual`), 4-digit job completion OTP release, and post-job star reviews (`/api/reviews`).

## API Routes

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/diagnose` | `POST` | RAG manual search + structured diagnosis |
| `/api/manuals` | `GET`, `POST` | List or ingest custom manual chunks |
| `/api/technicians` | `GET`, `POST` | Haversine radius search & GPS technician registration |
| `/api/bookings` | `GET`, `POST`, `PATCH` | Persist bookings, quotes, and chat messages |
| `/api/escrow` | `POST` | Lock escrow & verify 4-digit job completion OTP |
| `/api/webhooks/payment` | `POST` | HMAC-SHA256 signed payment confirmation webhook |
| `/api/reviews` | `POST` | Submit post-job 1–5 star technician reviews |
| `/api/auth` | `GET`, `POST`, `DELETE` | HTTP-only cookie session management |
| `/api/health` | `GET` | SQLite connectivity healthcheck |

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Leaflet, Lucide Icons
- **Backend & Database:** Next.js API Routes, SQLite (`better-sqlite3`), Zod
- **Testing:** Vitest

## Local Development

```bash
git clone https://github.com/akash-kumar-0173/FixGrid.git
cd FixGrid
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

### Run Tests & Build

```bash
npx vitest run
npm run build
```
