# Why am I Broke?? 💸

A personal finance tracker with a blue/violet theme. Track your income, expenses, budgets, and find out exactly where your money ran away.

---

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend/Database:** Supabase (PostgreSQL + Auth)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Hosting:** Vercel

---

## Step 1: Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project** and fill in the details
3. Once your project is ready, go to the **SQL Editor** in the left sidebar
4. Paste and run the following SQL:

```sql
-- Transactions table
create table transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  type text check (type in ('income', 'expense')) not null,
  amount numeric not null,
  category text not null,
  description text,
  date date not null,
  created_at timestamp with time zone default now()
);

-- Budgets table
create table budgets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  amount numeric not null,
  created_at timestamp with time zone default now()
);

-- Settings table
create table settings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade unique,
  currency text default 'INR',
  display_name text,
  created_at timestamp with time zone default now()
);

-- Row Level Security (RLS)
alter table transactions enable row level security;
alter table budgets enable row level security;
alter table settings enable row level security;

create policy "Users can only access their own transactions"
on transactions for all using (auth.uid() = user_id);

create policy "Users can only access their own budget"
on budgets for all using (auth.uid() = user_id);

create policy "Users can only access their own settings"
on settings for all using (auth.uid() = user_id);
```

5. Go to **Project Settings → API** and copy:
   - **Project URL** (looks like `https://xxxx.supabase.co`)
   - **anon public** key

---

## Step 2: Local Setup

```bash
# 1. Clone or download this project
cd why-am-i-broke

# 2. Install dependencies
npm install

# 3. Create your .env file
cp .env.example .env
```

Open `.env` and fill in your Supabase credentials:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## Step 3: Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Step 4: Deploy on Vercel

### Option A: Via Vercel CLI

```bash
npm install -g vercel
vercel
```

Follow the prompts. When asked about build settings:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

Then add environment variables:
```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
```

### Option B: Via Vercel Dashboard (recommended)

1. Push your code to GitHub (make sure `.env` is in `.gitignore` ✅)
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repository
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**

The `vercel.json` file is already configured for SPA routing, so all page refreshes will work correctly.

---

## Features

- 🔐 **Auth** — Sign up / Sign in with email & password via Supabase Auth
- 🏠 **Dashboard** — Balance, income, expenses, monthly budget progress
- 💳 **Transactions** — Full history with search, filter, edit, delete, CSV export
- 📊 **Reports** — Monthly bar chart + expense/income donut charts (Recharts)
- ⚙️ **Settings** — Display name, currency selector, monthly budget
- 🌙 **Dark mode** — Toggle with preference saved in localStorage
- 📱 **Mobile responsive** — Hamburger menu, responsive layout throughout

---

## Categories

**Income:** Salary, Freelance, Investment, Business, Gift, Other

**Expense:** Food, Transport, Shopping, Bills, Health, Education, Entertainment, Rent, Other

---

## Project Structure

```
why-am-i-broke/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Transactions.jsx
│   │   ├── Reports.jsx
│   │   ├── Settings.jsx
│   │   └── ProtectedRoute.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   └── Register.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── lib/
│   │   └── supabase.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env                  ← create this yourself (never commit!)
├── .env.example
├── .gitignore
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
└── package.json
```

---

Good luck! May your balance never go negative 🤞
