# ExtLaunch setup (from zero)

The app lives in the `web/` folder. Do everything below **inside `web/`** unless noted.

## 1. Prereqs

- **Node.js 20+** (match or exceed Vercel: 20.19+ if you hit engine warnings).
- A **GitHub** (or Git) account if you deploy to Vercel from a repo.

## 2. Install dependencies

```bash
cd web
npm install
```

## 3. Neon (Postgres) – `DATABASE_URL`

1. Go to [Neon](https://neon.tech) and create a project (free tier is fine).
2. In the Neon dashboard, open **Connection details** and copy the **pooled** connection string (recommended for serverless).
3. It should look like:  
   `postgresql://USER:PASSWORD@HOST.neon.tech/neondb?sslmode=require`

Keep this string for `.env.local` → `DATABASE_URL`.

**Alternative:** In [Vercel](https://vercel.com) → Storage → **Postgres** / **Neon**, create a database and copy the **`DATABASE_URL`** env var they provide.

## 4. Clerk (auth)

1. Go to [Clerk Dashboard](https://dashboard.clerk.com) → Create application.
2. Under **Configure → API Keys**, copy:
   - **Publishable key** → `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - **Secret key** → `CLERK_SECRET_KEY`
3. Under **Configure → Domains**, add origins Clerk may redirect to:
   - **Development:** `http://localhost:3000`
   - **Production:** your Vercel URL, e.g. `https://100-days-is-all-we-got.vercel.app` (no trailing slash).

4. Under **Configure → Paths** (optional clarity; routing is also set in code via `ClerkProvider` and [`src/lib/clerk-paths.ts`](src/lib/clerk-paths.ts)):

| Clerk field | Use |
|-------------|-----|
| Fallback development host | `http://localhost:3000` |
| Home URL | *(leave blank)* — `/` redirects to dashboard or sign-in |
| Unauthorized sign‑in URL | `/sign-in` *(optional)* |
| **Sign-in page on development host** | `/sign-in` |
| **Sign-up page on development host** | `/sign-up` |
| **After sign out — development host** | `/sign-in` |

Account Portal URLs (`…accounts.dev/...`) stay on Clerk; your app paths are `/sign-in` and `/sign-up` on **localhost** and on your **Vercel domain**.

Optional env on Vercel (same as defaults in code if omitted):

```env
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard
```

## 5. Environment file

From `web/`:

```bash
# Windows PowerShell
copy .env.example .env.local
```

Edit **`.env.local`** (never commit real secrets):

```env
DATABASE_URL=postgresql://...neon.tech...?sslmode=require

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_... or pk_test_...
CLERK_SECRET_KEY=sk_live_... or sk_test_...
```

`NEXT_PUBLIC_*` is embedded in the browser bundle; **`CLERK_SECRET_KEY`** stays server-only.

## 6. Database schema + seed (220 catalog ideas)

Still in `web/` with **`DATABASE_URL` set in `.env.local`**:

```bash
npm run db:push
npm run db:seed
```

- **`db:push`** – creates tables (`catalog_ideas`, `custom_ideas`, progress, attendance, etc.).
- **`db:seed`** – inserts the **220** seeded catalog rows (`duplicate`/already seeded rows are skipped safely).

If seed fails about duplicates after partial seed: Neon dashboard SQL Editor → truncate only **`catalog_ideas`** then rerun **`npm run db:seed`** once).

## 7. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → you’ll hit Clerk → **`/sign-in`** → after login **`/dashboard`**.

## 8. Production deploy on Vercel

1. Push your repo (must include `web/`).
2. **Import project** in Vercel → set **Root Directory** to **`web`** (required).
3. Under **Environment Variables**, add for **Production** (and Preview if you want):
   - `DATABASE_URL` – Neon production branch URL or Vercel Postgres URL.
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
4. Deploy. In Clerk → **Domains**, add your **`https://your-project.vercel.app`** (and custom domain if any).
5. **One-time on production DB** (from your machine with prod `DATABASE_URL` in `.env` or inline):

   ```bash
   set DATABASE_URL=postgres://...prod...
   npm run db:push
   npm run db:seed
   ```

   Or temp point `.env.local` at production, run push + seed, then switch back to dev.

## 9. Quick checks

```bash
npm run lint
npm run build
```

Both should pass once env vars are valid for build (Clerk keys + `DATABASE_URL`).

## Troubleshooting

| Issue | What to try |
|--------|-------------|
| `DATABASE_URL is not set` | File is named `.env.local`, under `web/`, and vars have no extra spaces. Restart `npm run dev`. |
| `db:push` / `db:seed` can’t connect | Use pooled Neon URL; ensure `?sslmode=require`; IP allowlist not blocking (Neon is usually open). |
| Clerk redirects wrong | Match Paths (`/sign-in`, `/sign-up`), add `localhost:3000` domain in Clerk. |
| Schema enum errors on push | Use **Postgres** branch on Neon; don’t point at MySQL. |

## Files reference

- Env template: `.env.example`
- Schema: `src/server/db/schema.ts`
- Drizzle CLI: `drizzle.config.ts` (loads `.env.local` then `.env`)
