# CET Insight — Web App

Next.js (App Router) + TypeScript + Tailwind CSS + Supabase + Recharts + KaTeX + Framer Motion.

## Setup

1. Install dependencies:
   ```bash
   cd web
   npm install --legacy-peer-deps
   ```

2. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Never place the Supabase `service_role` key in `.env.local` or any frontend file.

3. Database & Auth setup in Supabase:
   - Run `../schema.sql` in your Supabase SQL Editor.
   - Upload the cleaned CSV metadata (`../import_questions.py --upload` with your service key locally).
   - Enable Email/Password and Google OAuth under **Authentication → Providers** in Supabase, and add `http://localhost:3000/auth/callback` to **Redirect URLs**.
   - (Optional for testing before real question texts are added): run `supabase/seed_dev_questions.sql` in the SQL Editor, or use the dev preview seed button in `Practice` / `Mock Test`.

4. Run locally:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
