# CampusEvents — College Event Registration Portal

An event registration web app with a plain HTML/CSS/JavaScript frontend, an Express backend API, and a Supabase PostgreSQL database.

## Prerequisites

- Node.js (v20+ or v22+ recommended) and npm
- A Supabase project with [Databases/schema.sql](Databases/schema.sql) applied

## Setup

1. Configure backend environment variables:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Update `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `PORT`, and `FRONTEND_URL` in `backend/.env` if needed.

2. Install backend dependencies:
   ```bash
   cd backend && npm install
   ```

## Run

Start the Express API server (from the repository root):
```bash
cd backend && npm start
```

In a separate terminal, start the frontend static server (from the repository root):
```bash
npx http-server frontend -p 5173 -c-1
```

Then open `http://localhost:5173` in your browser.

