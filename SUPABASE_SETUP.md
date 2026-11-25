# Connecting TASKFLOW to Supabase (`drhgkkafkzeoyujdgfyp`)

TASKFLOW is pre-configured to target your Supabase project:
- **Project URL**: `https://drhgkkafkzeoyujdgfyp.supabase.co`
- **Dashboard**: `https://supabase.com/dashboard/project/drhgkkafkzeoyujdgfyp`

## 1. Run the SQL Migration
1. Open the **SQL Editor** for your project (`https://supabase.com/dashboard/project/drhgkkafkzeoyujdgfyp/sql/new`).
2. Copy the entire contents of `supabase/migrations/001_taskflow_schema.sql`.
3. Paste and click **Run**. This creates:
   - `profiles`, `categories`, and `tasks` tables
   - Performance indexes on `user_id`, `due_date`, `is_completed`, `is_important`, and `category`
   - Automatic profile & default category seeding on signup
   - Strict Row Level Security policies (`auth.uid() = user_id`)
   - Idempotent Realtime replication for live task sync

## 2. Configure Authentication Redirects
1. Go to **Authentication → URL Configuration** in your Supabase project.
2. Add your AI Studio URL and GitHub Pages URL (`https://mithunn07.github.io/TO-DO-webpage/`) to **Redirect URLs** so email confirmations and password reset links redirect cleanly back into TASKFLOW.

## 3. Add Your Public Anon Key
1. Open **Project Settings → API** in Supabase (`https://supabase.com/dashboard/project/drhgkkafkzeoyujdgfyp/settings/api`) and copy the **`anon` `public`** key.
2. Add `VITE_SUPABASE_ANON_KEY` (and optionally `VITE_SUPABASE_URL=https://drhgkkafkzeoyujdgfyp.supabase.co`):
   - **In AI Studio**: Add `VITE_SUPABASE_ANON_KEY` in the **Secrets** panel.
   - **For GitHub Pages**: Add `VITE_SUPABASE_ANON_KEY` under **GitHub Repo → Settings → Secrets and variables → Actions**.
   - **Locally**: Add to `.env`:
     ```env
     VITE_SUPABASE_URL=https://drhgkkafkzeoyujdgfyp.supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-public-key
     ```

As soon as `VITE_SUPABASE_ANON_KEY` is present, TASKFLOW automatically switches from the local Express/SQLite preview store to your live Supabase PostgreSQL, Auth, and Realtime backend.
