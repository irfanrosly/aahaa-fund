# Family Collection Ledger (V1)

A Next.js + Supabase web app for managing monthly sibling collections with Row-Level Security (RLS), receipt verification, advance/overdue ledger tracking, and shared pool expense transparency.

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase URL and Anon Key:
   ```bash
   cp .env.example .env.local
   ```

3. **Run the Database Migration:**
   - Open your Supabase project -> **SQL Editor**.
   - Paste and run `supabase/migrations/001_initial_schema.sql`.
   - Go to **Authentication -> Sign In / Up** and disable public signups so only invited family members can log in.
   - Create the 5 user accounts in **Authentication -> Users**.
   - Promote the treasurer (Aisyah) to `admin` and set initial balances (e.g., `-500.00` arrears):
     ```sql
     update public.profiles set opening_balance = -500.00, monthly_commitment = 100.00;
     update public.profiles set role = 'admin', full_name = 'Aisyah' where id = '<aisyah-user-uuid>';
     ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
