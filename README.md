# Nexus

**English** · [Português](README.pt-BR.md) · [Español](README.es.md)

**Today's tasks and a streak that keeps you consistent.**

Nexus is a minimalist, mobile-first task app built around one idea: separate what is *important to do today* from everything else, and turn consistency into a streak of days. You mark what is a priority, get it done, and the meter at the top moves forward: first a 3-day goal, which already counts toward the first 7-day cycle, then 7-day cycles. Tasks can be linked to goals with a start and end date that show how far you've come.

🔗 **Open the app:** [nexusproductivity.com](https://nexusproductivity.com) · 🗺️ [Roadmap](docs/ROADMAP.md) · 💛 [Support the project](https://nexusproductivity.com/support)

<p align="center">
  <img src="docs/screenshots-app-en.png" alt="The four app tabs: Today with the streak meter and today's tasks; Tasks with search and filters; Goals with progress and history; Progress with totals and a heatmap of the last year" width="100%" />
</p>

> **New in v2.0:** optional account with email and password or Google, sync between phone and computer (including after using it offline), app in English, Portuguese and Spanish, settings, a status page and a support page.

## Features

### Tasks
- **Four ways to schedule a task**
  - **Normal:** stays on the list until it's done.
  - **Weekly:** shows up only on the chosen weekdays (e.g. Mon, Wed, Fri) and comes back unchecked on the next day it applies.
  - **Every X days:** shows up every 2 to 30 days from a start date.
  - **Scheduled:** shows up from a date on and, if the day passes without it being done, it becomes **overdue**.
- **Optional time** on scheduled and recurring tasks, with a notification at that time (while the app is open).
- **Priority:** priority tasks decide whether the day counts toward the streak.
- **Tasks tab:** every task, including future ones, with search, type filter, drag to reorder, edit and remove.

### Streak and goals
- **Daily streak:** a first goal of 3 days that already counts toward the first 7-day cycle; cycles close every 7 days in a row (7, 14, 21…).
- **Goals** with a start and end date, one of them featured. Linked tasks move the progress forward. Completed and missed goals go to the history and can be reopened.
- **Progress tab:** current and best streak, cycles, completed days, completed goals and a heatmap of the last year.
- **Works without opening it every day:** when you open it, every day since your last visit is evaluated.

### Account and sync
- **Optional account:** without one, everything stays in the browser. With an account, data goes to the server and shows up on every device.
- **Sign in with email and password or with Google**, with a password strength meter. Google can be connected and disconnected in Settings.
- **Automatic sync** when you open the app, come back to it and reconnect. Changes made offline are **merged** with the ones from other devices, and the app warns you when the same item was changed on both.
- **First sign-in:** the data already on the device becomes the account's data (or the app asks which to keep, if both sides have data).

### Settings and more
- **Settings:** name, Google sign-in, sign out, light or dark theme, language, privacy and terms, and account deletion (with all its data).
- **Backup:** export everything to a `.json` file and import it back, with validation and a summary before replacing anything.
- **Three languages:** English, Portuguese and Spanish, with translated addresses (`/settings`, `/configuracoes`, `/configuracion`).
- **Status page** with the health of the server and the database.
- **PWA:** can be installed on the phone's home screen. **Dark mode** follows the system until you pick one.
- **Private by default:** no ads, analytics or tracking. The only cookies are the language one and the sign-in session ones.

<p align="center">
  <img src="docs/screenshots-account-en.png" alt="Sign-in screen with email, password and Google; Settings with account, Google sign-in, session and appearance; the Support Nexus page; and the Today tab in dark mode" width="100%" />
</p>

## The "day done" rule

The streak is evaluated day by day, always on the user's **local date**. For each day:

1. **Does the day have priority tasks that apply to it?**
   - **Yes** → the day only counts when **all** of those priority tasks are done that day. Non-priority tasks neither help nor hurt.
   - **No** → the day counts if **at least one task** (of any type) is done.
2. **If the day didn't count** (including a day with no task done) → the streak **resets** and the meter goes back to 0/3.

When a priority task "applies" to a day:

| Type | Applies to the day when… |
| --- | --- |
| Normal | always, while it isn't done (it weighs on every day until it's done) |
| Weekly | the weekday is one of the chosen ones |
| Every X days | the day falls on the fixed calendar: start, start + X, start + 2X… |
| Scheduled | from its date on, including while it's overdue |

Details worth knowing:

- **Days without opening the app:** when you open it, each day since the last evaluation goes through the rule. Since nothing was done on the days the app stayed closed, those days reset the streak.
- **An every-X-days task that wasn't done** doesn't wait: it disappears, the day resets (if it's a priority) and it comes back on the next calendar date.
- **Done normal and scheduled tasks** stay struck through until the end of the day and leave at midnight. Recurring tasks are never removed, they just come back unchecked.
- **Today is previewed:** if today is already secured, the meter shows it, but the day is only confirmed at midnight.

The rules live in pure, tested functions: [`streak.ts`](src/features/progress/streak.ts) (`dayStatus` and `rollover`) and [`schedule.ts`](src/features/tasks/schedule.ts) (`appliesOn`).

## Stack

| | |
| --- | --- |
| **App** | [Next.js 16](https://nextjs.org) (App Router, Cache Components) · [React 19](https://react.dev) · [TypeScript](https://www.typescriptlang.org) · [Tailwind CSS 4](https://tailwindcss.com) |
| **Data** | `localStorage` on the device · [MySQL](https://www.mysql.com) + [Prisma 7](https://www.prisma.io) on the server |
| **Sign-in** | [Auth.js v5](https://authjs.dev) (JWT, Google and email/password) · bcrypt · [zod](https://zod.dev) |
| **Interface** | [dnd-kit](https://dndkit.com) for drag and drop |
| **Quality** | `node:test` running TypeScript straight in Node (250 tests) · ESLint · [Husky](https://typicode.github.io/husky) + [lint-staged](https://github.com/lint-staged/lint-staged) (lint, types and tests on every commit) |

## Running locally

Requires Node.js 24+ and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Without a database, the app works normally in no-account mode. To use accounts and sync, copy `.env.example` to `.env.local` and fill it in:

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/DATABASE` (special characters in the password URL-encoded) |
| `DATABASE_POOL_LIMIT` | connections per instance (default 3) |
| `DATABASE_SSL` | `true` to require TLS with a valid certificate |
| `AUTH_SECRET` | JWT secret: `pnpm dlx auth secret` or `openssl rand -base64 33` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | OAuth client from the Google Cloud Console |
| `AUTH_TRUST_HOST` | `true` outside Vercel (detected automatically on Vercel) |
| `SITE_URL` | public address (e.g. `https://nexusproductivity.com`), used for absolute links, the sitemap and Open Graph |
| `NEXT_PUBLIC_CONTACT_EMAIL` | contact email on the privacy and terms pages |
| `NEXT_PUBLIC_DONATION_URL` | donation link (`https` only) on the support page; without it, the button is hidden |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web Push key pair: `pnpm exec web-push generate-vapid-keys`. Without them, push reminders are off and the push routes answer 503 |
| `VAPID_SUBJECT` | sender contact required by push services (`mailto:...` or `https://...`) |
| `CRON_SECRET` | secret the scheduler sends as `Authorization: Bearer ...` to `/api/push/dispatch` (`openssl rand -base64 33`) |

In the Google Cloud Console, add the redirect URIs `http://localhost:3000/api/auth/callback/google` and `https://YOUR-DOMAIN/api/auth/callback/google`.

```bash
pnpm db:deploy  # applies the migrations to the database (or pnpm db:migrate in development)
pnpm test       # tests
pnpm lint       # ESLint
pnpm build      # production build
```

On Vercel, set the same variables and run `pnpm db:deploy` against the production database before the first deploy and after every new migration.

## Technical decisions

### Database: MySQL + Prisma
The data is relational (user → tasks, goals, completions, history) and fits well in a managed MySQL, which is easy to find at external hosts. Prisma gives a versioned schema (`prisma/schema.prisma`), SQL migrations and generated types. Version 7 uses a *driver adapter*, here `@prisma/adapter-mariadb`.

- **Serverless on Vercel:** each instance keeps **a single** `PrismaClient` in `globalThis` ([`client.ts`](src/server/db/client.ts)), with a small pool (3 connections, idle ones closed after 60 s), because many instances start at the same time and MySQL plans limit connections.
- **UUID ids** in every table. Tasks and goals get their id on the device itself (`crypto.randomUUID()`), because the app works offline; old ids are converted on the first sync. In `tasks` and `goals` the key is `(user_id, id)`, so one user never collides with another.
- **One row per user** holds the streak, the preferences and the `revision`, which keeps the conflict check on a single row. Every table has `user_id` with `ON DELETE CASCADE`.

### Authentication: Auth.js v5
- **JWT session** in an httpOnly cookie: credentials sign-in requires it, and no database query is made just to read the session.
- **Email and password:** the password is stored only as a **bcrypt** hash (cost 12), from 8 characters to 72 bytes; the email is normalized.
- **Google:** the `PrismaAdapter` creates the user and the link in `accounts` on the first sign-in.
- **Accounts are not linked automatically by email:** this stops someone from registering another person's email and taking over their account when they sign in with Google. To use both, the person signs in with a password and taps **Connect Google** in Settings. Disconnecting is only allowed if the account has a password, so nobody is left without a way in.
- **Account name:** when it changes, the session is refreshed and the `jwt` callback re-reads the name from the database, without trusting the value sent by the browser.

### Sync: snapshot + revision + merge
`localStorage` remains the local source (that's what makes offline use possible), and the app sends the **whole state**:

1. `PUT /api/state` sends `{ state, baseRevision }`. In a transaction, the server runs `UPDATE … WHERE revision = baseRevision` (which locks the row), replaces the user's rows and returns the new revision.
2. If another device wrote first, the response is **409** with the server's state.
3. If this device has unsent changes, the client runs a **three-way merge** ([`merge.ts`](src/features/sync/merge.ts)) between the last synced version, this device's and the server's:
   - what changed on only one side wins; new items from both sides are kept; what was deleted on one side without changes on the other goes away;
   - completions and history are combined item by item;
   - **conflict** (the same item changed on both devices): the account's version is kept and the app says how many items conflicted.
4. On the **first sign-in**, if the account is empty, the device's data is uploaded; if both sides have data, the app asks which to keep.

Everything that arrives goes through the same validation as `localStorage` (`validateState`), plus checks for UUIDs, duplicate ids and size limits (body up to 4 MB, 1,000 tasks, 200 goals, 50,000 completions).

### Security and privacy
- Every API route takes the `userId` **from the session only** and every query uses `where: { userId }`. A `userId` in the body is ignored.
- Handlers receive their dependencies by injection and are tested with in-memory repositories: no session, a user trying to read or change another user's data, revision conflicts, invalid payloads.
- Deleting the account requires typing the confirmation word, also checked on the server, and removes everything in cascade.
- `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Permissions-Policy` headers; no `X-Powered-By`.
- Only strictly necessary cookies (language and session), so there is no consent banner.

### Languages and addresses
Addresses have no language prefix, only the translated page name. The language comes from the `NEXUS_LOCALE` cookie (chosen in Settings), then from the browser's `Accept-Language` and, with no match, English.

| Page | en | pt | es |
| --- | --- | --- | --- |
| Home | `/` | `/` | `/` |
| Sign in | `/login` | `/entrar` | `/acceder` |
| Settings | `/settings` | `/configuracoes` | `/configuracion` |
| Privacy | `/privacy` | `/privacidade` | `/privacidad` |
| Terms | `/terms` | `/termos` | `/terminos` |
| Status | `/status` | `/status` | `/estado` |
| Support | `/support` | `/apoiar` | `/apoyar` |

- [`proxy.ts`](src/proxy.ts) rewrites the address to `src/app/[lang]/<English folder>`, whose three versions are generated statically.
- A page name from another language redirects to the visitor's; old prefixed addresses (`/pt/privacidade`) redirect without it and save the language.
- On Vercel it's safe to serve three languages at the same address, because the proxy runs before the cache. Behind another CDN you would need `Vary: Cookie, Accept-Language`.
- The proxy skips paths with a dot in its own code, not in the `matcher`, because Next strips the backslash from `\.` in the `matcher`.

### Push reminders
With the app open, reminders still come from the browser itself ([`use-reminders.ts`](src/features/reminders/use-reminders.ts)). To get them with the app closed, signed-in users can turn on **Web Push**:

1. The browser subscribes with the public key (`GET /api/push/key`) and sends the subscription and its IANA time zone to `POST /api/push/subscribe`. Each device is one subscription (up to 10 per account; the oldest are dropped).
2. A scheduler calls `GET /api/push/dispatch` every minute with `Authorization: Bearer CRON_SECRET` (compared in constant time).
3. For each subscription, the server converts the current time to the **user's time zone** and uses the app's own rules ([`reminders.ts`](src/features/reminders/reminders.ts) and [`schedule.ts`](src/features/tasks/schedule.ts)) to find pending tasks with a reminder in that minute. It looks at the **last 5 minutes**, since the scheduler can run late. The database only returns tasks whose time falls inside those windows, and deliveries run for at most 5 subscriptions at a time, because the pool has 3 connections.
4. Before sending, the server **claims** the reminder in `push_deliveries`, with a unique key `(subscription, task, day, time)`, and sets `sent_at` after sending. So a reminder never reaches the same device twice, even with two runs at once.
   - Temporary error (429, 5xx, network): the claim is undone and the next run retries.
   - Permanent error (400, 401, 403, 404, 410): the subscription is deleted. Rotating the VAPID keys lands here (403), and devices must subscribe again.
   - **Misconfigured VAPID** (wrong keys or `VAPID_SUBJECT`): the push service answers 400, 401 or 403 to every send, and **every subscription with a reminder in that run is deleted**. This shows up as a high `removed` in the `/api/push/dispatch` response. Once the configuration is fixed, each device recovers when the user reopens the app and it subscribes again.
   - If the function dies between the claim and the send, a claim without `sent_at` expires after 2 minutes and a later run, still inside the 5-minute window, sends the reminder. A crash near the end of the window can still lose that reminder.
   - Records older than 2 days are removed.

- **Only what is needed:** the notification carries `{ title, body, tag, url }` (task text, `Nexus · HH:MM`, `taskId:HH:MM` and `/`). It is end-to-end encrypted (RFC 8291) up to the browser; the push service (Google, Mozilla, Apple, Microsoft) cannot read it. The `tag` matches the local notification, so with the app open the alert is not duplicated.
- **Accepted endpoints:** only `https` on known push services (`fcm.googleapis.com`, `*.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`), so the server never calls arbitrary addresses. The `p256dh` and `auth` keys are checked (base64url, 65 and 16 bytes) and the time zone is validated with `Intl`.
- **The server knows what was synced:** a task completed offline, before syncing, may still trigger its reminder.
- **Scheduler:** on Vercel Hobby, Cron runs at most once a day, and a `vercel.json` with a per-minute schedule makes the deploy fail, so the repository has no `vercel.json`. For on-time reminders, use Vercel Pro with `{"crons":[{"path":"/api/push/dispatch","schedule":"* * * * *"}]}` (Vercel Cron sends `CRON_SECRET` by itself) or an external cron (cron-job.org, GitHub Actions, your own server) calling `curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-DOMAIN/api/push/dispatch` every minute.
- **Chosen scheduler: [cron-job.org](https://cron-job.org).** Step by step:
  1. Create an account and click **Create cronjob**.
  2. In **URL**, use `https://YOUR-DOMAIN/api/push/dispatch`.
  3. In **Execution schedule**, choose **Every minute**.
  4. In the **Advanced** tab, under **Headers**, add `Authorization` with the value `Bearer <CRON_SECRET>` (the same value set on Vercel). The method can stay `GET`.
  5. If the service offers to store the response body (**Save responses**), leave it off.
  6. Save and check in the history that runs answer 200. 401 means a wrong secret; 503 means push or `CRON_SECRET` is not configured.

  The response only holds counters (`{ sent, failed, removed }`), with no task text or user data.
- **iPhone and iPad:** Web Push only works on iOS/iPadOS 16.4 or later with Nexus **installed to the home screen**; plain Safari has no push.

### SEO and sharing
- `robots.txt` blocks `/api/` and `/og/`; `sitemap.xml` lists only public pages, with each language's version.
- Sign in, Settings and Status have `noindex`; the API responds with `X-Robots-Tag: noindex`.
- Every page has `canonical`, `hreflang`, Open Graph and Twitter Card, with a 1200×630 image per language generated in [`og/[lang]/route.tsx`](src/app/og/[lang]/route.tsx).

## API

| Method and route | What it does | Responses |
| --- | --- | --- |
| `POST /api/register` | creates an account with `{ name?, email, password }` | 201, 400, 409 (email already registered) |
| `GET /api/state` | the account's state and revision | 200, 401 |
| `PUT /api/state` | saves `{ state, baseRevision }` | 200, 400, 401, 409 (another device wrote first), 413 |
| `GET /api/account` | whether the account has a password and Google | 200, 401 |
| `PATCH /api/account` | changes the name | 200, 400, 401 |
| `DELETE /api/account` | deletes the account with `{ confirm: "EXCLUIR" }` | 204, 400, 401 |
| `DELETE /api/account/google` | disconnects Google | 204, 401, 409 (account without a password) |
| `GET /api/push/key` | VAPID public key `{ publicKey }` | 200, 503 (push not configured) |
| `POST /api/push/subscribe` | saves the device subscription `{ endpoint, keys: { p256dh, auth }, timeZone }` (other fields are ignored) | 204, 400, 401, 413, 503 |
| `DELETE /api/push/subscribe` | removes the subscription `{ endpoint }` from your own account | 204, 400, 401, 503 |
| `GET` or `POST /api/push/dispatch` | sends the reminders for the current minute; requires `Authorization: Bearer CRON_SECRET` | 200 `{ sent, failed, removed }`, 401, 503 |
| `GET /api/health` | health of the database and sign-in, without exposing details | 200, 503 |
| `/api/auth/*` | Auth.js routes (sign-in, Google callback, session) | — |

## Structure

```
public/sw.js          # minimal service worker for notifications
prisma/               # database schema and migrations
src/
├── app/              # routes only: pages in [lang]/, API, OG images, manifest and icons
├── proxy.ts          # language and translated addresses
├── features/         # each feature with its pure rules, tests and components
│   ├── home/         # main screen (Today tab and navigation between tabs)
│   ├── tasks/        # tasks, scheduling, ordering and forms
│   ├── goals/        # goals, progress, history and success message
│   ├── progress/     # streak, totals and heatmap
│   ├── reminders/    # which tasks to notify and when
│   ├── sync/         # sync and merge with the account
│   ├── account/      # sign-in, sign-up, settings and account deletion
│   ├── legal/        # privacy and terms
│   ├── status/       # status page
│   └── support/      # support for the developer
├── i18n/             # languages, dictionaries, translated addresses and SEO
├── server/           # runs on the server only
│   ├── auth/         # Auth.js, credentials and password hashing
│   ├── db/           # Prisma Client, repositories and state ↔ rows conversion
│   ├── push/         # reminders in the user's time zone and Web Push delivery
│   └── api/          # route handlers
└── shared/
    ├── lib/          # dates, types, ids, theme, viewport and localStorage
    └── ui/           # base components, icons, illustrations and providers
```

Business rules live in pure `.ts` files next to each feature's components and use relative imports so they run directly under `node --test`. Components use the `@/` alias to import from other areas.

## Support the project

Nexus is free, ad-free and made by an independent developer. If it helps you, you can support it at [nexusproductivity.com/support](https://nexusproductivity.com/support). 💛
