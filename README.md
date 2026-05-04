# Eureka Photos

Hackathon photo + video voting tool. Your team triages a shared Google Drive folder together — each photo or video gets `yes` / `no` / `edit` votes, and the app surfaces unvoted items first so coverage converges fast.

Stack: Next.js 15 App Router · TypeScript · Tailwind · Postgres (Neon or Supabase) · Google Drive API (service account).

---

## How to use it

### For voters (the team)

1. Go to the URL the host shares (e.g. `http://<host-ip>:3000`).
2. **Pick your name** from the chips, or type a new one and hit **Go**. No password.
3. You land on `/vote` — one photo or video at a time, biggest unvoted-by-you items first.
4. Decide:
   - **Y** → keep it
   - **N** → reject it
   - **E** → keep, but needs editing first
   - **←** → undo your last vote
5. Use the **folder dropdown** at the top to scope to a single subdirectory (e.g. "Day 1/Opening Ceremony") if you want to focus.
6. The counter at the top right shows `voted / total` for the current scope — when it hits the total, you're done.

Tips:
- Keyboard shortcuts work without focus on a button — just press the key.
- Voting again on the same item overwrites your earlier vote.
- Click **switch** in the header to log out and pick a different name.

### For the host (results & finalizing)

- Go to `/results` to see four buckets:
  - **Yes** — items with majority Yes votes (these are your finals)
  - **Edit** — items most teammates think need editing
  - **No** — items the team voted down
  - **Pending** — items no one has voted on yet
- The folder filter applies here too.
- Click any thumbnail to open the full file (image or video) in a new tab.

### Re-syncing

If you add new photos/videos to the Drive folder during the session: go to `/admin` and click **Sync from Google Drive** again. Sync is safe to run repeatedly — it's an upsert, so existing votes are preserved.

---

## Setup (one-time, ~10 min)

### 1. Database

You can use **Neon** (recommended for hackathon — free, fast cold start) or **Supabase**.

#### Neon
1. Sign up at https://neon.tech → create a project.
2. Copy the **pooled** connection string (the host has `-pooler` in it).
3. Make sure it ends with `?sslmode=require`.

#### Supabase
1. Sign up at https://supabase.com → create a project (set a strong DB password).
2. Settings → Database → copy the **Transaction pooler** URL (port 6543).
3. Replace `[YOUR-PASSWORD]` in the URL with your password.

### 2. Apply the schema
```bash
psql "$DATABASE_URL" -f schema.sql
```
(Or paste the contents of `schema.sql` into the SQL Editor in your DB dashboard and run.)

### 3. Google Drive (service account)
1. https://console.cloud.google.com → new project.
2. **APIs & Services → Library** → enable **Google Drive API**.
3. **Credentials → Create credentials → Service account** → name it → Done.
4. Click into the service account → **Keys → Add key → JSON** → download the file.
5. In Google Drive, right-click your root photo folder → **Share** → paste the service-account email (`...@...iam.gserviceaccount.com`) as Viewer.
6. Copy the folder ID from the Drive URL: `https://drive.google.com/drive/folders/<THIS_PART>`.

### 4. Env vars
Copy `.env.example` → `.env.local` and fill in:

```bash
cp .env.example .env.local
```

```
DATABASE_URL=postgres://...    # from step 1
GOOGLE_DRIVE_FOLDER_ID=...     # from step 3.6
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
SESSION_SECRET=<openssl rand -hex 32>
```

For `GOOGLE_SERVICE_ACCOUNT_JSON`, the easiest way is:
```bash
echo "GOOGLE_SERVICE_ACCOUNT_JSON=$(cat ~/Downloads/your-key.json | jq -c .)" >> .env.local
```

Generate a session secret:
```bash
openssl rand -hex 32
```

### 5. Run
```bash
npm install   # if not done already
npm run dev
```
Open http://localhost:3000.

### 6. First-time host steps
1. Go to `/` → enter your name.
2. Go to `/admin` → **Sync from Google Drive** (can take a minute for large trees — it walks subfolders recursively).
3. Share `http://<your-ip>:3000` with the team and go to `/vote`.

To find your LAN IP: `ip addr | grep 'inet '` and pick the `192.168.*` or `10.*` address.

---

## Letting the team join

The dev server binds to all interfaces by default. Anyone on the same Wi-Fi can reach `http://<your-ip>:3000`. They each pick a name from the picker. Done.

If teammates are remote, the simplest option is `npx ngrok http 3000` and share the ngrok URL.

---

## How voting decides results

- Each (user, item) pair stores one vote. Re-voting overwrites.
- `/api/photos/next` returns the lowest-id item this user hasn't voted on, breaking ties by **fewest total votes across the team** — so the team converges on full coverage instead of everyone hammering the same first 20 photos.
- `/results` buckets each item by majority of `yes` / `no` / `edit` votes; ties resolve as Yes > Edit > No. Zero-vote items go to **Pending**.

## Folder filter

The dropdown on `/vote` and `/results` lets you scope to a subdirectory. URL param: `?folder=Day%201/Opening%20Ceremony`. The subdirectory path is captured at sync time relative to the root folder.

## Re-syncing safety

Sync is an upsert by `drive_file_id`. Renames and folder moves get picked up; existing votes are preserved. Deleted Drive files are NOT removed from the DB (intentional — keeps the vote history).

---

## Routes

| Route | Who | Purpose |
|---|---|---|
| `/` | everyone | Pick a name |
| `/vote` | voters | Vote on the next item |
| `/results` | host | See buckets and tallies |
| `/admin` | host | Sync from Drive |

## Troubleshooting

- **Go button greyed out**: type a name in the field first.
- **Sync fails with 404 / no access**: confirm you shared the Drive folder with the service-account email, and that `GOOGLE_DRIVE_FOLDER_ID` is the bare ID (no URL prefix).
- **`relation "users" does not exist`**: schema not applied — run `psql "$DATABASE_URL" -f schema.sql`.
- **Connection / SSL errors with Neon**: make sure the URL is the pooled host (`-pooler`) and ends in `?sslmode=require`.
- **Env changes not taking effect**: restart `npm run dev` — env vars only load at startup.
- **Video won't seek**: shouldn't happen — `/api/photos/[id]/media` is Range-aware. If it doesn't, hard-refresh to bust the cached response.
