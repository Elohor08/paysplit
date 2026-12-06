# PaySplit (Web)

PaySplit automatically routes a person's salary into wallets and beneficiaries based on rules they define. This is the web frontend, built against the provided PaySplit API.

| | Link |
|---|---|
| **User app (live)** | https://paysplit-plum.vercel.app |
| **Admin portal (live)** | https://paysplit-plum.vercel.app/admin/login (the users list is at `/admin/users` after signing in) |
| **API** | https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1 (the provided PaySplit dev API; OpenAPI/Swagger supplied by Talent Nation) |
| **Demo video** | https://drive.google.com/drive/folders/10QW2wR7BBYp2xYFFC2CzIRFkJQsRHB7Z?usp=sharing |
| **Repository** | https://github.com/Elohor08/paysplit |

## What you can do

**User app**
- Sign up with email verification, set a password, and sign in
- KYC stepper: profile basics, identity (BVN/NIN), liveness
- Setup checklist: income and payday, first wallet, first beneficiary, first split rule
- Wallets (category, colour, optional target and progress), beneficiaries (bank, account lookup, pause/resume), and split rules (fixed or percentage, priority, pause, edit, delete)
- Dashboard: salary account balance, split allocation, total in wallets, next split run, salary partition, cash-flow chart, recent activity
- Receive salary, automatic split, and **Run Now**
- Move money from a wallet back to the salary account
- Transaction history with search and tabs, per-wallet and per-beneficiary history, CSV statement export
- Profile, notification preferences, avatar

**Admin portal**
- Admin sign-in and sign-out
- Overview of total, verified and pending users
- User list with search and verification status
- User detail: profile and KYC, wallets, beneficiaries, split rules, transactions
- Pay salary to an eligible (verified) user and inspect the resulting split
- Admin profile and password settings

## Setup and how to run

Requires Node.js 20 or newer.

```bash
git clone https://github.com/Elohor08/paysplit.git
cd paysplit
npm install
cp .env.example .env      # on Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173.

Other scripts: `npm run build` (production build into `dist/`), `npm run preview` (serve the build), `npm run lint`.

### Environment variables

Vite reads these at **build time**, so restart `npm run dev` or redeploy after changing them.

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the provided API, ending in `/api/v1` (`https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1`) |
| `VITE_KYC_DEV_SKIP` | `true` turns on the local-storage fallback (see below) |
| `VITE_LOCAL_ONLY` | Optional. `true` skips the API for all post-login data |
| `VITE_SUPPORT_EMAIL` | Support address shown in the app |

No secrets belong in the client or the repo. `.env` is git-ignored.

### Deployment

The app deploys to Vercel as a static Vite build. `vercel.json` rewrites every path to `index.html` so React Router deep links such as `/admin/dashboard` survive a refresh. Set the same environment variables in the Vercel project settings.

## My approach

**API-first, with a deliberate local fallback.** Sign-up, email verification and sign-in use the real API. Everything after sign-in calls the real API first.

During development the dev backend's identity endpoint (`POST /api/v1/kyc/identity/nigeria`) returned `422 IDENTITY_NOT_FOUND` for every BVN/NIN I tried, in my app and directly in Swagger, and some Swagger request bodies did not match what the API accepts (for example `PUT /kyc/profile`). Since KYC gates everything after it, I added a fallback so the rest of the product could still be built and demonstrated within the timebox. This was a conscious trade-off, and I reported the backend issues to my coding mentors and to support.

How the fallback works:
- Each service method is wrapped in `withFallback(apiCall, localCall)`. It tries the API; if the network is down, the server returns a 5xx, or the server refuses because KYC is not approved, it uses the local implementation instead.
- Real errors still reach the UI (validation errors, name taken, wrong password, 401).
- KYC always tries the API first, so real verification takes over the moment the endpoint works. When the server reports KYC approved, the app switches back to the API.
- Local data is stored **per signed-in user**, so accounts on one browser never mix.
- Local KYC stores progress flags only. It never stores ID numbers, photos or selfies.
- No on-screen label announces the mode. The behaviour is documented here instead.

**Local split engine** (mirrors the PRD and API rules as closely as I could):
- Money is stored as integer **kobo**. No floating-point money.
- Rules run in ascending priority order (1 first).
- Percentages are calculated from the credited salary. A fixed amount that can't be paid in full is **skipped**, not partly paid, and the run continues with the next rule.
- Each credit can be split only once, so pressing Run Now twice cannot double-allocate.
- A credit of at least half the expected monthly salary splits automatically (as the API describes); a smaller one waits for Run Now.
- Every run keeps a snapshot of its rules, so history survives later edits and deletes of rules or destinations.
- Remaining salary stays in the salary account.

**Admin portal** runs fully on local storage. It reads the same per-user stores as the user app, so a user's KYC status, account number and salary payments appear consistently on both sides.

## Tool choices and why

| Tool | Why I chose it |
|---|---|
| **Vite 8** | Fast dev server and builds, and static output that deploys to any free host. A single-page app is enough for an authenticated dashboard. |
| **React 19** | Component model suits a UI built from many repeated pieces (stat cards, tables, modals, steppers). |
| **React Router 7** | Nested routes fit the layouts: user shell, admin shell, and the setup checklist rendered as a route-driven modal over the dashboard. |
| **TanStack Query 5** | Server state, caching and loading/error states per screen. After a salary credit or split, one `invalidateQueries` call refreshes the dashboard, wallets, activity and chart together. |
| **Axios** | Interceptors keep token handling and error shaping in one place, and the local fallback reuses the same error shape the UI already reads. |
| **react-hook-form + zod (+ @hookform/resolvers)** | Typed, reusable validation for forms (sign-up, wallet, beneficiary, rule, receive salary) with little re-rendering. Rules live next to the form and give clear inline messages. |
| **Tailwind CSS 4** (`@tailwindcss/vite`) | Quick, consistent styling to match the supplied designs, with no separate CSS files to keep in sync. |
| **sonner** | Lightweight toasts for success and error feedback. |
| **lucide-react** | Consistent icon set that tree-shakes. |
| **ESLint** (with React Hooks and React Refresh plugins) | Catches hook mistakes early. |
| **Browser `localStorage`** | The fallback data layer. It needs no backend, works offline, and is easy to scope per user. |
| **Vercel** | Free hosting with Git-based deploys and simple SPA rewrites. |
| **GitHub** | Public repository and deploy source. |

I did not add a global state library, because TanStack Query covers server state and React state covers the rest. I did not add a UI kit, to keep the bundle small and match the designs exactly.

## Admin access

Open https://paysplit-plum.vercel.app/admin/login :

| | |
|---|---|
| Email | `admin@paysplit.demo` |
| Password | `Admin@12345` |

These credentials live in the frontend because the admin portal is local-only. That's acceptable for this assessment and **must not be reused anywhere real**.

The admin portal shows users who signed in **on the same browser**, plus seeded sample users (`u1` to `u8`). A reviewer opening the deployed site starts with empty browser storage, so to see real data: sign up, complete KYC and set up rules as a user, then open `/admin/login` in the same browser.

## Known limitations

- KYC runs on the local fallback while the dev API's identity endpoint rejects every BVN/NIN. Local KYC does no real verification.
- Account numbers and beneficiary names created locally are generated for demonstration. They are not real bank data.
- Local data lives in one browser. Clearing site data erases it.
- Login and sign-up always use the real API. I do not store passwords in the browser.
- The admin portal is local-only and does not call the admin API endpoints.
- The notification bell in both headers is not wired up yet.
- Split-run history is stored and has service functions, but no screen shows it yet.
- Wallet delete has no button in the UI.
- Statements export as CSV only. There are no PDF receipts or statements.
- No automated tests are included yet.
