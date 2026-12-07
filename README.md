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
| `VITE_SUPPORT_EMAIL` | Support address shown in the app |

No secrets belong in the client or the repo. `.env` is git-ignored.

### Deployment

The app deploys to Vercel as a static Vite build. `vercel.json` rewrites every path to `index.html` so React Router deep links such as `/admin/dashboard` survive a refresh. Set the same environment variables in the Vercel project settings.

## My approach

**Everything uses the real PaySplit API.** Sign-up, KYC, salary account, wallets, beneficiaries, split rules, splits, transactions, notifications, profile and the admin portal all call the provided endpoints. All 79 documented endpoints are used. Money from the API is in kobo (₦1 = 100) and is converted for display.

**A temporary fallback, now removed.** During the 48-hour build, the dev identity endpoint (`POST /api/v1/kyc/identity/nigeria`) returned `422 IDENTITY_NOT_FOUND` for every BVN/NIN I tried, and some Swagger request bodies were out of date (for example `PUT /kyc/profile`). KYC gates everything after it, so I temporarily added a browser-storage fallback to finish and demonstrate the flow, and reported the issues to support and my mentors. Support then fixed the Swagger docs and confirmed the dev environment uses Dojah's sandbox. With sandbox test data, KYC passes on the real API, so I removed the fallback and the app now relies on the API alone. On first load the app also clears any data the old fallback left in the browser.

**Salary simulation.** The API has no admin endpoint to pay a salary. The PaySplit backend team confirmed that `POST /salary-account/simulate-credit` is how salary payments are simulated for now, so the user dashboard has a **Simulate salary** button. A credit of at least half the expected monthly salary is split automatically by the backend; **Run Now** (`POST /split-runs`) splits the current salary account balance on demand.

**Admin portal** uses the admin API (`/api/v1/admin/*`), so it shows the same users, KYC status, salary accounts, rules and transactions as the backend. Money from the API is in kobo and is converted to naira for display. An expired admin token signs the admin out and returns to `/admin/login`.

Three admin actions have no API endpoint yet, so the buttons show a "not available yet" message instead of faking a result: paying a salary (the official PaySplit admin frontend shows the same message), deleting a user's beneficiary, and changing the admin password. I reported the missing pay-salary endpoint to support.

## Tool choices and why

| Tool | Why I chose it |
|---|---|
| **Vite 8** | Fast dev server and builds, and static output that deploys to any free host. A single-page app is enough for an authenticated dashboard. |
| **React 19** | Component model suits a UI built from many repeated pieces (stat cards, tables, modals, steppers). |
| **React Router 7** | Nested routes fit the layouts: user shell, admin shell, and the setup checklist rendered as a route-driven modal over the dashboard. |
| **TanStack Query 5** | Server state, caching and loading/error states per screen. After a salary credit or split, one `invalidateQueries` call refreshes the dashboard, wallets, activity and chart together. |
| **Axios** | Interceptors attach the right token (user or admin) and handle an expired admin session in one place. |
| **react-hook-form + zod (+ @hookform/resolvers)** | Typed, reusable validation for forms (sign-up, wallet, beneficiary, rule, simulate salary) with little re-rendering. Rules live next to the form and give clear inline messages. |
| **Tailwind CSS 4** (`@tailwindcss/vite`) | Quick, consistent styling to match the supplied designs, with no separate CSS files to keep in sync. |
| **sonner** | Lightweight toasts for success and error feedback. |
| **lucide-react** | Consistent icon set that tree-shakes. |
| **ESLint** (with React Hooks and React Refresh plugins) | Catches hook mistakes early. |
| **Browser storage** | Holds only the sign-in token and basic profile ("Remember me" uses `localStorage`, otherwise `sessionStorage`). |
| **Vercel** | Free hosting with Git-based deploys and simple SPA rewrites. |
| **GitHub** | Public repository and deploy source. |

I did not add a global state library, because TanStack Query covers server state and React state covers the rest. I did not add a UI kit, to keep the bundle small and match the designs exactly.

## Admin access

Open https://paysplit-plum.vercel.app/admin/login and sign in with the PaySplit admin credentials supplied with the assessment (the same account as the official PaySplit admin frontend). They are not stored in this repository or in the app.

## Known limitations

- The dev API verifies identity against Dojah's sandbox, so only Dojah sandbox BVN/NIN test values pass KYC there (for example BVN `22222222222`, NIN `70123456789`). Real BVN/NIN numbers are not found in the sandbox.
- Passwords are never stored in the browser.
- The admin API has no endpoints to pay a salary, delete a beneficiary or change the admin password, so those admin actions show "not available yet".
- The admin header's notification bell is not wired up: the API has no admin notification endpoints.
- Salary payments come from the dev/QA simulate-credit endpoint, not a real employer transfer.
- Statements export as CSV only. There are no PDF receipts or statements.
- No automated tests are included yet.
