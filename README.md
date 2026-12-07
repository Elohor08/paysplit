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
- Forgot password: email code, verify, set a new password
- KYC stepper: profile basics, identity (BVN/NIN), liveness
- Setup checklist: income and payday, first wallet, first beneficiary, first split rule
- Wallets (category, colour from the API's colour list, optional target and progress, edit, delete when empty), beneficiaries (bank, account lookup, pause/resume), and split rules (fixed or percentage, priority, pause, edit, delete)
- Dashboard: salary account balance, split allocation, total in wallets, next split run, salary partition, cash-flow chart, recent activity
- **Simulate salary**, automatic split, and **Run Now**. Simulate salary calls `POST /salary-account/simulate-credit`, which the PaySplit backend team confirmed is the way to simulate salary payments for now
- Split history: every automatic split and Run Now, with the allocations and skipped rules of each run
- If the salary account needs it (`actionRequired: add_bvn_or_nin`), a prompt to add a BVN or NIN so the account can be issued
- Notification bell with unread count, mark one or all as read
- Move money from a wallet back to the salary account
- Transaction history with search and tabs, per-wallet and per-beneficiary history, CSV statement export
- Profile, notification preferences, avatar

**Admin portal** (connected to the real admin API)
- Admin sign-in and sign-out
- Overview of total, verified and unverified users, verification rate and total salary paid
- User list with server-side search, verification filter and pagination, salary account, pay date and pay-in eligibility
- Recent salary payments across all users
- User detail: profile and KYC checklist, wallets and wallet activity, beneficiaries, split rules, transactions
- Admin profile details (view and edit)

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

**Admin portal** uses the real admin API (`/api/v1/admin/*`) only, with no local fallback, so it shows the same users, KYC status, salary accounts, rules and transactions as the backend. Money from the API is in kobo and is converted to naira for display. An expired admin token signs the admin out and returns to `/admin/login`.

Three admin actions have no API endpoint yet, so the buttons show a "not available yet" message instead of faking a result: paying a salary (the official PaySplit admin frontend shows the same message), deleting a user's beneficiary, and changing the admin password. I reported the missing pay-salary endpoint to support.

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

Open https://paysplit-plum.vercel.app/admin/login and sign in with the PaySplit admin credentials supplied with the assessment (the same account as the official PaySplit admin frontend). They are not stored in this repository or in the app.

## Known limitations

- The dev API verifies identity against Dojah's sandbox, so only Dojah sandbox BVN/NIN test values pass KYC there. If the API refuses KYC, the app falls back to local storage, where KYC does no real verification.
- Account numbers and beneficiary names created locally are generated for demonstration. They are not real bank data.
- Local data lives in one browser. Clearing site data erases it.
- Login and sign-up always use the real API. I do not store passwords in the browser.
- The admin API has no endpoints to pay a salary, delete a beneficiary or change the admin password, so those admin actions show "not available yet".
- The admin header's notification bell is not wired up: the API has no admin notification endpoints.
- Salary payments come from the dev/QA simulate-credit endpoint, not a real employer transfer.
- Statements export as CSV only. There are no PDF receipts or statements.
- No automated tests are included yet.
