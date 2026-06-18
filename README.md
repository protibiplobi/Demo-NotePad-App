# 🗒️ Notepad App — Setup & Deployment Guide

A minimal notepad with AI grammar polish, built with Next.js + Supabase + Claude API.

---

## Prerequisites

- Node.js 18+ installed
- Git installed
- GitHub, Supabase, and Vercel accounts ready

---

## Step 1 — Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Name it `notepad-app`, set a strong password, pick a region

### Create the notes table

In your Supabase dashboard → **SQL Editor**, run this:

```sql
create table notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Untitled note',
  content text not null default '',
  updated_at timestamptz default now() not null,
  created_at timestamptz default now() not null
);

-- Enable Row Level Security (users can only see their own notes)
alter table notes enable row level security;

create policy "Users can manage their own notes"
  on notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

### Get your API keys

In Supabase → **Settings → API**:
- Copy **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`
- Copy **anon public** key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Set Auth redirect URL

In Supabase → **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000` (change to your Vercel URL after deployment)
- Redirect URLs: add `http://localhost:3000/auth/callback`

---

## Step 2 — Get Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. **API Keys → Create Key**
3. Copy it — this is `ANTHROPIC_API_KEY`

---

## Step 3 — Run the App Locally

```bash
# Install dependencies
cd notepad-app
npm install

# Create your environment file
cp .env.local.example .env.local
```

Edit `.env.local` and fill in your keys:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
ANTHROPIC_API_KEY=sk-ant-...
```

```bash
# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the login screen!

---

## Step 4 — Push to GitHub

```bash
# In the notepad-app folder:
git init
git add .
git commit -m "Initial commit"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/notepad-app.git
git branch -M main
git push -u origin main
```

---

## Step 5 — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your `notepad-app` GitHub repo
3. Under **Environment Variables**, add all 3 keys:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY`
4. Click **Deploy** 🚀

### After deploying:

1. Copy your Vercel URL (e.g. `https://notepad-app-xyz.vercel.app`)
2. Go to Supabase → **Authentication → URL Configuration**
3. Update Site URL to your Vercel URL
4. Add `https://notepad-app-xyz.vercel.app/auth/callback` to Redirect URLs

---

## Features

| Feature | How it works |
|---|---|
| **Sign up / Log in** | Supabase Auth with email + password |
| **Create notes** | Click `+` in sidebar |
| **Auto-save** | Notes save automatically 800ms after you stop typing |
| **Edit dates** | Every note shows time since last edit |
| **Delete notes** | Trash icon in the toolbar |
| **Polish with AI** | Click ✨ "Polish with AI" — Claude fixes grammar & punctuation |
| **Sidebar toggle** | Click hamburger menu to collapse sidebar |

---

## Project Structure

```
notepad-app/
├── app/
│   ├── api/polish/route.ts     ← AI polish endpoint
│   ├── auth/
│   │   ├── page.tsx            ← Login / Signup page
│   │   └── callback/route.ts   ← Auth redirect handler
│   ├── notes/page.tsx          ← Main notes page (protected)
│   ├── page.tsx                ← Root redirect
│   ├── layout.tsx              ← HTML shell
│   └── globals.css             ← Global styles
├── components/
│   └── NotesApp.tsx            ← Full notes UI (client component)
├── lib/
│   ├── supabase.ts             ← Browser Supabase client
│   └── supabase-server.ts      ← Server Supabase client
└── .env.local                  ← Your secret keys (never commit this!)
```

---

## You're live! 🎉

Your notepad app is now deployed and ready to demo at a hackathon.
