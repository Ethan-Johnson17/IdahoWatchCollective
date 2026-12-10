# Setup and development

## Try it now (demo mode)

With no Supabase keys, the app runs on sample data and nothing is saved. Use it to review the vault and screens.

```bash
npm install
npm run web
```

## Project layout

| Path | What it is |
| --- | --- |
| `src/app/` | Screens (Expo Router: each file is a route) |
| `src/app/(tabs)/` | The five tabs: Vault, Releases, Events, Learn, Shop |
| `src/app/admin/` | Staff admin: requests queue, reservations, members, wishlist demand, content links |
| `src/components/vault/` | Vault door, winder cells, quilted lining, drawers |
| `src/lib/api.ts` | Every read and write the app makes (Supabase, or sample data in demo mode) |
| `supabase/migrations/` | Database tables, access rules, encrypted serials, private photo storage |
| `supabase/functions/` | Server functions: `invite-member`, `delete-account`, `content` (WordPress), `notify` (emails) |
| `supabase/tests/` | Access-rule tests (`npm run test:db`) |

## Connecting the real backend

You enter every key yourself. None of them go in the code or in chat.

### 1. Supabase project

1. Create a project at supabase.com, signed in with a Simmons email.
2. Install the CLI and link the project:
   ```bash
   npx supabase login
   ```
   ```bash
   npx supabase link --project-ref <your-project-ref>
   ```
3. Create the database:
   ```bash
   npx supabase db push
   ```
4. In the SQL editor, create the serial-number encryption key. Use a long random string and keep a copy somewhere safe: losing it means losing every stored serial.
   ```sql
   select vault.create_secret('<long random string>', 'serial_key');
   ```
5. **Authentication → Sign In / Providers**: turn off "Allow new users to sign up". Membership is invite-only.
6. **Authentication → URL Configuration**: set Site URL to the app address (for example `https://collective.simmonsfinejewelry.com`) and add `http://localhost:8081` for development.
7. **Authentication → Emails → SMTP**: connect Resend or Postmark so invites and sign-in links come from a Simmons address.

### 2. Server functions

Set the secrets (Supabase dashboard → Edge Functions → Secrets, or `npx supabase secrets set NAME=value`):

| Secret | Value |
| --- | --- |
| `APP_URL` | `https://collective.simmonsfinejewelry.com` |
| `WP_URL` | `https://simmonsfinejewelry.com` |
| `WC_CONSUMER_KEY`, `WC_CONSUMER_SECRET` | Read-only WooCommerce REST API key |
| `RESEND_API_KEY` | From resend.com |
| `EMAIL_FROM` | `Idaho Watch Collective <collective@simmonsfinejewelry.com>` |
| `STAFF_NOTIFY_EMAIL` | Store manager's email, for new requests |
| `WEBHOOK_SECRET` | Any long random string |

As of December 2026 the store has a `watches` category but no `new-arrivals` or `collective-swag` category. Until those exist, Releases shows the newest watches and the Collective swag list is empty. The app only lists products the website is selling right now (in stock, with Add to cart); pieces showing "Call for Availability" are left out. To show swag, create a `collective-swag` category and put the products in it. To mark pieces you only show in person, tag them `in-store-only`: they get an "In store" badge and "Reserve to view" instead of "Buy on website". New Grand Seiko, TAG Heuer and Breitling watches are never sold online: their cards say "Contact Simmons Fine Jewelry" and call the store. Pre-owned pieces of those brands (with "Pre-Owned" in the name) and all other brands, including Rolex, Seiko, Norqain, Bell & Ross, Oris and U-Boat, link to the website to buy. The list is in `src/lib/shop.ts`.

**Learn** shows the posts in the Journal's **Watches** category, converted to native text in the app, alongside seven guides written for the Collective that ship with the app (`src/content/guides.ts`). A post's topic is its child category under Watches if it has one (Movements, Complications, Care, Buying pre-owned); otherwise the app picks one from the title. To publish a guide in the Journal, follow `docs/learn-articles/README.md`; once a post with the same slug is live, the app shows the Journal's version instead.

**Videos** in Learn come from the Simmons YouTube channel through YouTube's public playlist feeds, so no API key is needed. By default the app shows the newest videos from the channel's "How To" and "Mens Watches" playlists. To choose exactly which videos members see, make a playlist on the channel (for example "Idaho Watch Collective"), add videos to it, and set `YT_PLAYLISTS` to its ID: the part after `list=` in the playlist's link. Several playlists can be listed, separated by commas. Each playlist's feed carries its 15 most recently added videos. On the web, videos play in the app (YouTube's privacy-enhanced player); on iOS and Android they open in the YouTube app.

The website's host sometimes answers automated requests with a "One moment, please…" bot check instead of data. If the content function logs `not JSON (bot check?)`, ask the host to allow requests to `/wp-json/` (or the Supabase functions' traffic) through. Until then, Learn still shows the bundled guides.

Optional, if the website uses different names: `WC_CAT_NEW_ARRIVALS` (default `new-arrivals`), `WC_CAT_WATCHES` (`watches`), `WC_CAT_SWAG` (`collective-swag`), `WC_TAG_IN_STORE` (`in-store-only`), `WP_CAT_EDUCATION` (`watches`), `EVENTS_SOURCE` (`tribe` for The Events Calendar plugin, or `posts` for an "Events" post category), `YT_PLAYLISTS` (YouTube playlist IDs for Learn's videos, comma-separated).

Deploy:

```bash
npx supabase functions deploy
```

Then **Database → Webhooks**: add two webhooks, on `requests` and on `reservations`, for Insert and Update. Point them at the `notify` function and add the header `x-webhook-secret` with your `WEBHOOK_SECRET`.

### 3. The first owner account

1. **Authentication → Users → Invite user** with your email.
2. In the SQL editor:
   ```sql
   update members set role = 'owner', name = 'Ethan' where email = '<your email>';
   ```
3. Open the invite email and sign in. Invite everyone else from **Account → Staff admin → Members**. To make someone staff or admin, change their `role` in the `members` table.

### 4. Run against the real backend

Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key (Project Settings → API). The anon key is safe in the app: the access rules in the database decide what each person can see.

### 5. Hosting on Vercel

Import the GitHub repository in Vercel. `vercel.json` already sets the build command, output folder and the rewrite that lets links like `/watch/…` open the app. Add the three environment variables from `.env.example`.

Add the domain (for example `collective.simmonsfinejewelry.com`) and the DNS record Vercel shows.

## Checks

```bash
npm run typecheck
```

```bash
npm run test:db
```

`test:db` runs the database migrations in an in-memory Postgres and checks the access rules: members can't see each other's vaults, serials are encrypted and every staff view is logged, members can't answer their own requests, and so on.

## Security notes

- Every table has row-level security. A member reads only their own vault. Staff read by role. Writes are checked again by triggers, so a member can't change their own role, answer their own request, or confirm their own reservation.
- Serial numbers are encrypted with a key held in Supabase Vault and are only readable through `reveal_watch_serial`. Each staff view is written to `serial_access_log`, and the owner can see that log.
- Photos are re-encoded on the device before upload, which strips GPS location and camera details. They sit in a private bucket and are shown through links that expire after an hour.
- WooCommerce keys stay in the `content` function and never reach the app.
