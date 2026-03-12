# 🏡 Bungalow Manager — Complete Setup Guide

## Architecture Overview

```
bungalow/
├── backend/          ← Node.js + Express + SQLite (zero-cost, file-based DB)
│   ├── src/
│   │   ├── db/       ← SQLite schema + seed data
│   │   ├── routes/   ← All API endpoints
│   │   ├── services/ ← Email, notifications, cron jobs
│   │   └── middleware/
│   └── uploads/      ← Photo storage (local; swap for Cloudflare R2 in prod)
└── frontend/         ← React (Vite) — same UI extended with all new features
```

## Why SQLite?
- **Zero cost forever** — single file on disk, no cloud DB fees
- **Zero infrastructure** — runs on any $5/month VPS (Hetzner/DigitalOcean)
- **Handles your load easily** — <10 users, not millions
- **Easy backup** — just copy the `.db` file to Google Drive nightly
- **battle-tested** — used by Apple, WhatsApp, Firefox internally

## Quick Start

### 1. Backend Setup
```bash
cd backend
cp .env.example .env        # Fill in your values
npm install
npm run migrate             # Creates SQLite DB with all tables
npm run seed                # Seeds default tasks, config
npm start                   # Starts on port 4000
```

### 2. Frontend Setup  
```bash
cd frontend
npm install
npm run dev                 # Starts on port 5173
```

### 3. Deploy (Recommended: Railway.app — Free tier)
- Push to GitHub
- Connect Railway → auto-deploys backend
- Frontend → Vercel (free)
- SQLite file persists on Railway's disk

## Environment Variables (.env)
```
PORT=4000
JWT_SECRET=your_secret_here
DB_PATH=./data/bungalow.db

# Email (Gmail App Password recommended)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password

# Configurable timings (can also change in app Settings)
METER_READING_HOUR=10        # 10 AM daily reminder
MONTHLY_REPORT_DAY=1         # 1st of each month
WEEKLY_REPORT_DAY=MON        # Monday weekly caretaker report
PRE_SERVICE_ALERT_DAYS=3     # Alert 3 days before service due
```

## Default Logins
- Owner: password = `admin123`
- Caretaker: password = `care123`
