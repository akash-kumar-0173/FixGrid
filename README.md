# FixGrid — Hyperlocal Service Diagnosis, Live Dispatch & Escrow Platform

FixGrid is a full-stack Next.js application that combines **RAG-based appliance/vehicle diagnosis**, **geospatial technician matching**, **live 1:1 chat handoff**, and **OTP-verified escrow payments** backed by SQLite.

## Features
- **AI Manual Diagnosis (`/api/diagnose`)**: Retrieves relevant manufacturer manual sections (LG, Daikin, Whirlpool, Bosch, Honda), cites exact sections, and extracts structured JSON (`issueCategory`, `urgency`, `estimatedCostRange`, `partsNeeded`). Supports optional `OPENAI_API_KEY` (`gpt-4o-mini`) with automatic local RAG fallback.
- **Geospatial Dispatch (`/api/technicians` + Leaflet)**: Filters nearby verified technicians using Haversine distance and skill tags, plotted on an interactive OpenStreetMap/Leaflet map.
- **Live Chat & Technician Console (`/technician`)**: Multi-tab SQLite-synced chat with photo uploads, pinned AI diagnostic summaries, and custom structured quotes.
- **Escrow & Signed Webhooks (`/api/escrow`, `/api/webhooks/payment`)**: Idempotent escrow locking, HMAC-SHA256 webhook signature verification, 4-digit job completion OTP release, and post-job star reviews (`/api/reviews`).

## Tech Stack
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Leaflet, Lucide Icons
- **Backend & DB**: Next.js API Routes, SQLite (`better-sqlite3` in WAL mode)

## Getting Started
```bash
npm install
cp .env.example .env.local
npm run dev
```
- Customer View: `http://localhost:3000` (or `:3001`)
- Technician Console: `http://localhost:3000/technician`
