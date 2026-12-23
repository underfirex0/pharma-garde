# Pharmacy duty desk

Import duty-pharmacy files, see who is on call, and match each pharmacy to your database.

## Put it online (about 15 minutes)

### 1. Supabase (the database)
1. Create a project at supabase.com.
2. SQL Editor: paste all of `supabase/schema.sql` and press Run.
3. Authentication > Users > Add user: your email and a password.
4. Authentication > Sign In / Providers: turn **off** "Allow new users to sign up".
5. Copy the user's ID from the Users list, then run in SQL Editor:
   `insert into app_users values ('PASTE-THE-ID');`
6. Project Settings > API: keep the Project URL and the `anon` public key for step 3.
   Never put the `service_role` key anywhere in this project.

### 2. GitHub
Create a **private** repository and upload the contents of this folder
(`.gitignore` already leaves out `node_modules` and secrets).

### 3. Vercel
1. Add New > Project > import the repository. Vercel detects Vite on its own.
2. Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Deploy, open the address, sign in.
4. Imports > drop `sample/casablanca_garde_2026-12-07_2027-01-03.xlsx` > check > Import.

## Run it on your computer
    npm install
    npm run dev      # without a .env file the data stays in the browser
    npm test
(The database search route `/api` runs on Vercel, or locally with `vercel dev`.)

## The import file
One row = one pharmacy on duty for one week, or for one day (week_start = week_end).

| column | required | example |
|---|---|---|
| city | yes | Casablanca |
| area | no | AIN SEBAA |
| week_start, week_end | yes | 2026-12-21 (or 21/12/2026) |
| shift | yes | DAY (9-21), EXTENDED (9-00), FULL (24h), NIGHT (21-9) |
| name | yes | PHARMACIE GHOUZIEL |
| name_ar | no | Arabic name, when the source is in Arabic |
| aliases | no | Other spellings, separated by `\|` |
| address, phone, phone_2, notes | no | |

Importing the same file twice adds nothing. "Undo import" removes a file's duty weeks.

A known pharmacy is recognised by its phone and a similar name, or by the same name in the same area.

## Connecting your database API (next step)
Set on Vercel (server only, no `VITE_` prefix):
`REGISTRY_PHONE_URL`, `REGISTRY_NAME_URL` (with `{phone}`, `{q}`, optional `{city}`), `REGISTRY_API_KEY`.

`api/registry.ts` currently **assumes** a GET request with a Bearer key, answering a JSON list
with `id`, `name` and `phone` fields. It will need adjusting to your API's real documentation.

Search order per pharmacy (`src/lib/match.ts`): phone, then spelling variants.
Score 0.85 or more = Matched, 0.55 or more = To review, otherwise Not found.
These thresholds should be tuned on real results.
