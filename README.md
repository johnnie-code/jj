# J&J — Two minds. One workspace.

A private, invitation-only collaboration workspace built for exactly two people.
Messaging, projects, tasks, files, a shared calendar, GitHub context and a
Monaco-powered code studio, wrapped in a dark, glassy macOS-inspired interface.

> **Brand** · J&J  
> **Tagline** · Two minds. One workspace.  
> **Stack** · React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · Lucide · Monaco · Supabase

**Live demo:** https://maxraphael456-sketch.github.io/jj/  
**Source:** https://github.com/maxraphael456-sketch/jj

The deployed build runs in local demo mode until Supabase repository
variables/secrets are configured. Open the link, choose Jules or Jordan, and
explore the entire product. Demo data never leaves the browser.

---

## 1. What is included

### Authentication & access
- Email/password sign-in and password reset through Supabase Auth.
- **No public registration.** New accounts can only join through a single-use,
  email-bound invitation token (`/join?token=…`).
- Security-definer RPCs validate the token and the invited email before the
  second seat is filled (`invitation_preview`, `accept_invitation`).
- The owner account is bootstrapped once from the Supabase SQL editor.
- Local demo mode with two personas when Supabase is not configured.

### Realtime messaging
- One conversation per workspace, backed by Postgres and Supabase Realtime.
- Replies, edit/delete, read receipts, typing indicators and presence.
- Attachments uploaded to a private storage bucket with signed URLs.
- Optimistic-free: every message is written to the database before it appears.
- Unread counts, jump-to-unread, date separators, markdown, code blocks.
- Demo mode uses `BroadcastChannel` between tabs — never fake cloud data.

### Projects, tasks & collaboration
- Projects with status, colour, progress, repository link and archive state.
- Milestones, discussion comments, notes and activity history.
- Kanban task board (todo / in progress / review / done), priorities,
  assignees, due dates, subtasks, and inline editing.
- Shared files and folders backed by a private bucket.
- Shared calendar with month grid, all-day events and project links.
- Notification centre with per-category preferences.

### Code Studio
- Monaco editor with a custom `jj-dark` theme.
- Shared, persistent snippets per workspace/project with language selection.
- Code is stored and shared — it is **never executed**.

### GitHub integration
- OAuth App flow handled by the `github` Supabase Edge Function.
- Access tokens are stored server-side in a service-role-only table and never
  reach the browser.
- Repository browser, live metadata, README, file tree, commits, open PRs,
  issues and contributors pulled from the GitHub API.
- Link a repository to a project. Nothing is fabricated: in demo mode (or
  before OAuth is configured) the UI states exactly what is missing.

### Product surface
- Command palette (`⌘K` / `Ctrl+K`), global search, keyboard-friendly menus.
- Responsive layouts for desktop, laptop, tablet and mobile.
- Lazy-loaded routes, skeletons, error boundary, empty states, toasts and
  confirmations.
- Accent, density and reduced-motion preferences persisted per profile.

---

## 2. Folder structure

```
.
├── public/                     favicon, Netlify redirects
├── src/
│   ├── components/
│   │   ├── common/             Markdown renderer
│   │   ├── layout/             AppShell, Sidebar, TopBar, palette, guards…
│   │   ├── projects/           project form modal
│   │   ├── tasks/              task form modal
│   │   └── ui/                 design-system primitives
│   ├── data/
│   │   ├── adapter.ts          DataAdapter contract + errors
│   │   ├── cloudAdapter.ts     Supabase implementation + realtime
│   │   ├── demoAdapter.ts      localStorage/IndexedDB implementation
│   │   ├── demoSeed.ts         isolated demo workspace content
│   │   ├── demoBlobs.ts        demo file payloads
│   │   ├── mappers.ts          camelCase ⇄ snake_case mapping
│   │   └── index.ts            adapter selection
│   ├── features/
│   │   ├── auth/               AuthProvider (demo + cloud sessions)
│   │   └── workspace/          WorkspaceProvider, mutation hooks
│   ├── lib/                    constants, utils, storage, image, supabase
│   ├── pages/                  one module per route
│   ├── services/               domain actions (messaging, tasks, files, …)
│   └── types/models.ts         shared domain models
├── supabase/
│   ├── migrations/             full schema, triggers, RPCs, RLS, storage
│   └── functions/github/       OAuth + GitHub API edge function
├── .env.example
├── vercel.json
└── vite.config.ts
```

The app talks to a single typed `DataAdapter`. `CloudAdapter` uses Supabase;
`DemoAdapter` uses `localStorage` + IndexedDB and a `BroadcastChannel` for
cross-tab realtime. Selecting an adapter is automatic: if
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are present, cloud mode is
used; otherwise the app runs in clearly-labelled local demo mode.

---

## 3. Local development

Requirements: Node 18+ (tested on Node 20/22) and npm.

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`).

With no environment variables the login screen offers the two demo personas:

| Persona | Role | Focus |
| --- | --- | --- |
| Jules Avery | Owner | Design & Frontend |
| Jordan Vale | Member | Engineering & Systems |

Demo data is stored under `jj.demo.workspace.v1` in this browser. Use
**Settings → Account → Reset demo data** (or clear site data) to start again.
The yellow demo banner appears on every screen so demo data is never mistaken
for live data.

Other commands:

```bash
npm run typecheck     # TypeScript project build, no emit
npm run build         # production bundle in dist/
npm run preview       # serve the production build locally
```

---

## 4. Environment variables

Copy `.env.example` to `.env.local`:

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

Only `VITE_` values reach the browser. **Never place the service-role key in a
Vite env file.**

Server-side secrets for the edge function are set in Supabase (Section 5.5):

```
SUPABASE_SERVICE_ROLE_KEY
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
APP_URL                 # e.g. https://jj.example.com
GITHUB_REDIRECT_URL     # optional override
```

---

## 5. Supabase setup

### 5.1 Create the project
1. Create a project at [supabase.com](https://supabase.com).
2. Copy the Project URL and **anon public** key into `.env.local`.
3. Keep the service-role key out of the repository — it is only used by the
   edge function.

### 5.2 Apply the schema
The full schema is in
[`supabase/migrations/20261208000000_init.sql`](supabase/migrations/20261208000000_init.sql).
It creates:

- profiles, workspaces, members, invitations
- projects, milestones, tasks, subtasks, folders, files, snippets
- conversations, messages, attachments
- calendar events, notes, project comments
- notifications, activity log
- repositories, GitHub connections and the server-only token table
- indexes, `updated_at` triggers, ownership helpers
- `invitation_preview`, `accept_invitation`, `bootstrap_workspace` RPCs
- complete Row Level Security policies
- the private `workspace-files` storage bucket and its policies
- Realtime publication entries for every synced table

Apply it either with the Supabase CLI:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

or paste the SQL into **Dashboard → SQL Editor** and run it once.

### 5.3 Create the owner account
Public registration is intentionally disabled in the app, so create the first
user manually:

1. **Dashboard → Authentication → Users → Add user.** Use the owner’s real
   email, set a password (or send an invite), and add user metadata
   `{ "display_name": "Jules Avery" }`.
2. In the SQL editor, bootstrap the workspace:

```sql
select public.bootstrap_workspace('owner@example.com', 'J&J Studio', 'Two minds. One workspace.');
```

This creates the profile if needed, the workspace, the owner membership and
the single conversation. It returns the workspace id.

> The trigger `on_auth_user_created` also creates a profile for every new
> auth user, so the manual insert above is just a safety net.

### 5.4 Invite the second person
1. Sign in as the owner and open **Settings → Workspace**.
2. Enter the partner’s email and create an invitation.
3. Copy `/join?token=…` and send it privately.
4. The partner signs up on the join page with the **same email**. The RPC
   checks the pending token, the email match and the two-seat limit, then
   creates the membership.

Invitations can be revoked at any time. Pending tokens never allow a third
member: `accept_invitation` refuses when the workspace already has two members.

### 5.5 Deploy the GitHub edge function

```bash
supabase functions deploy github
supabase secrets set \
  GITHUB_CLIENT_ID=... \
  GITHUB_CLIENT_SECRET=... \
  APP_URL=https://your-deployed-app.example \
  GITHUB_STATE_SECRET=...   # optional; defaults to the client secret
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are
provided to edge functions automatically. The function verifies the caller’s
JWT, signs a 10-minute OAuth state, exchanges the code, and upserts the token
into `github_tokens`, which has RLS enabled and **no policies** plus revoked
grants for `anon`/`authenticated` — only the service role can read it.

### 5.6 GitHub OAuth App
1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Homepage URL: your deployment URL.
3. Authorization callback URL:
   `https://YOUR-PROJECT.supabase.co/functions/v1/github` is **not** used;
   the app sends users back to `https://YOUR-APP/github/callback`, which then
   calls the edge function. Register that app URL as the callback:
   `https://YOUR-APP.example/github/callback`
4. Put the client id/secret into the Supabase secrets above.
5. Sign in to J&J, open **GitHub → Connect GitHub**, approve the scopes
   (`read:user repo`), and the connection appears in Settings → GitHub.

### 5.7 Storage
The migration creates the private `workspace-files` bucket (25 MB limit) and
member-only policies keyed by the first path segment (the workspace id). The
client requests short-lived signed URLs; no bucket is public.

---

## 6. Row Level Security model

- Every row is scoped to a workspace, and every policy calls a
  `security definer` membership helper to avoid recursive policy evaluation.
- `profiles` are readable only by yourself and members who share a workspace.
- `github_tokens` is service-role only.
- Storage objects are restricted to members of the workspace that owns the
  path prefix.
- Invitations are readable by workspace members; token validation happens in
  security-definer RPCs, not through open table access.
- Two seats are enforced in `accept_invitation` (and can additionally be
  enforced with a database constraint if you later allow re-invites).

---

## 7. Deployment

The app is a static Vite build with client-side routing, so the host must
rewrite unknown paths to `index.html`.

### Vercel
```bash
npm i -g vercel
vercel
```
`vercel.json` already sets the SPA rewrite, build command and asset caching.
Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in
**Project → Settings → Environment Variables** for production cloud mode.

### Netlify
Build command `npm run build`, publish directory `dist`.
`public/_redirects` contains the SPA fallback.

### GitHub Pages
The included workflow (`.github/workflows/deploy.yml`) builds and pushes
`dist` to the `gh-pages` branch, which this repository already uses as its
Pages source. Because Pages cannot rewrite SPA deep links, the client switches
to hash routing automatically on `*.github.io` and the workflow builds with a
relative base (`VITE_BASE=./`), so every route works from a static branch.

Set repository **Variables** `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
(Settings → Secrets and variables → Actions → Variables) to enable cloud mode
on Pages. Manual deploys are possible with:

```bash
VITE_BASE=./ npm run build
npx gh-pages -d dist --nojekyll
```

### Supabase Auth URLs
After deploying, add the production URL to
**Authentication → URL Configuration → Site URL** and **Redirect URLs**
(`https://YOUR-APP/reset-password`, `https://YOUR-APP/join`). Password reset
emails point at `/reset-password`.

---

## 8. What still needs your credentials

These features are fully implemented but inert until the corresponding
external configuration exists. The UI shows honest setup-required states
rather than simulated success.

| Feature | Needs |
| --- | --- |
| Cloud sync, invite-only auth, RLS | Supabase project + `.env.local` |
| Realtime messaging, presence, typing | Supabase project + applied migration |
| File uploads and signed URLs | Supabase Storage bucket (created by migration) |
| GitHub OAuth and repository data | GitHub OAuth App + deployed `github` function secrets |
| Password reset email delivery | Supabase Auth SMTP (or built-in email limits raised) |
| Custom production domain | Hosting configuration |

Demo mode works offline and is fully interactive, including messaging between
two browser tabs, but it is explicitly local-only and labelled as such.

---

## 9. Security notes

- RLS is enabled on every table. The service-role key only exists inside the
  edge function runtime.
- GitHub tokens live in `github_tokens`, which no browser role can read.
- OAuth state is HMAC-signed and bound to the signed-in user with a 10-minute
  expiry.
- Uploads are resized client-side avatars or private bucket files; no public
  URLs are stored.
- Never commit `.env`, `.env.local`, service-role keys, OAuth secrets or
  personal access tokens. `.gitignore` already excludes them.
- If a personal access token was shared in plain text, revoke it in GitHub
  settings and create a new one.

---

## 10. Design system

| Token | Value |
| --- | --- |
| Background | `#08090D` |
| Surface | `#101117` |
| Glass | `rgba(255,255,255,0.045)` |
| Elevated | `rgba(255,255,255,0.075)` |
| Border | `rgba(255,255,255,0.09)` |
| Ink | `#F5F5F7` |
| Sub | `#92939E` |
| Muted | `#626472` |
| Accent | `#9B87F5` |
| Blue | `#7EA7FF` |
| Success | `#63D9A2` |
| Warning | `#F2C879` |
| Error | `#FF737D` |

Cards use 22px radii, modals 24px, buttons 12–16px, inputs 12–14px. Type is
Inter with JetBrains Mono for code. Motion is handled by Framer Motion and can
be reduced from Settings.

---

Built as a private two-person product. Invitation-only by design.
