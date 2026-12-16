# Last Mile Guardian — AI Medicine Safety System

A full-stack medicine safety and adherence application for older adults and their caregivers.

It turns prescriptions and medicine lists into one clear daily plan, checks combinations against a curated interaction dataset, tracks adherence from real dose records, and includes a chat assistant that answers from the user's saved data.

> **Safety note:** Last Mile Guardian is a support tool, not a medical device. It does not diagnose, prescribe, or replace a doctor, pharmacist, or emergency service.

## What works

| Area | Implemented behaviour |
| --- | --- |
| Landing page | Problem framing, how it works, features, benefits, clearly labelled illustrative examples, FAQ, footer, responsive navigation |
| Authentication | Email + password signup, login, logout, password change, HTTP-only cookie session, protected dashboard routes |
| Dashboard | Welcome summary, today's doses, upcoming doses, missed doses, weekly adherence chart, adherence score, safety alerts, recent activity — all from saved data |
| Medicines | Add, edit, delete, active/inactive toggle, dosage, daily / alternate-day / weekly / as-needed frequency, morning/afternoon/evening/night times, food instruction, start/end dates, special instructions |
| Prescriptions | Drag-and-drop image/PDF selection, preview, on-device English OCR for images (Tesseract.js), editable extracted text, editable medicine review, explicit confirmation checkbox, saved prescription history |
| Safety checker | Two or more items, severity, explanation, next step, named source, explicit "could not verify" list for pairs missing from the dataset, saved history |
| Adherence | 7-day and 30-day calendar, taken / missed / upcoming counts, completion percentage, per-day dose list, mark taken and undo with persistence |
| AI assistant | Saved chat history, typing indicator, suggested questions, source citations, emergency-first reply, deterministic answers for schedule / adherence / missed dose / interactions, local education topics, optional OpenAI answers for other general questions |
| Voice | Browser text-to-speech in English and Telugu, play/stop, large controls, honest notice when a Telugu voice is missing |
| Caregiver | One saved caregiver contact, alert-record list for missed doses in the last 7 days, 30-day adherence overview, review markers, explicit notice that no external message is sent |
| Settings | Profile, timezone, voice language/speed, text size, high contrast, dose reminder and caregiver alert preferences, password change, logout |
| Persistence | SQLite file locally; Postgres when `DATABASE_URL` is set. Schema is created automatically on first query. |

## Honest scope and limitations

- **Interaction data:** The built-in dataset has 21 curated, well-documented interactions (see `lib/safety-data.ts`). Each entry names a US FDA product-label source. It is **not** a licensed clinical database. Pairs not present in the dataset are reported as "not verified", never as safe.
- **OCR:** Image OCR runs in the browser and needs a network connection on first use (Tesseract downloads its English language data). OCR output is never treated as medically verified. PDF files can be selected, previewed, and saved with typed/pasted text; direct PDF text extraction is not implemented.
- **Prescription parsing:** Without an OpenAI key, a local text parser suggests medicine details. It handles common patterns such as `1-0-1`, `OD`, `BD`, `SOS`, `after food`, and strengths. The user edits and confirms every field. With `OPENAI_API_KEY`, the parser uses OpenAI and falls back to the local parser on error.
- **Caregiver alerts:** Missed doses are recorded in an in-app alert list only. No SMS, email, or push notification is sent. Caregiver login/roles are not implemented; the caregiver view is inside the patient's protected account.
- **AI assistant:** With no `OPENAI_API_KEY`, the assistant works in **local answers mode**: schedule, adherence, missed doses, saved-medicine lists, verified interaction checks, emergency guidance, caregiver/prescription help, and a small set of general education topics. For other general questions it says it cannot answer rather than guessing. With a key it uses OpenAI (default `gpt-4o-mini`) for general questions and injects retrieved patient context; interaction results are always computed locally from the dataset, never by the model. OpenAI mode was not exercised in the test environment because no key was available.
- **Language:** Voice reading supports Telugu when the device has a Telugu voice, and Telugu can be set as the preferred voice language. Full-page Telugu translation is not included.
- **Deployment:** The full app needs a Node.js server. The previous GitHub Pages static deployment cannot run these API routes. Deploy to Vercel (or another Node host) with Postgres.
- **Postgres path:** The Postgres adapter is implemented and shares the same SQL schema, but the automated tests ran against SQLite. Verify it against your provisioned database after deployment.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript (strict)
- Tailwind CSS v4, shadcn/Radix UI primitives, Lucide icons, Sonner toasts, Recharts (available; dashboard chart is custom SVG/CSS)
- SQLite (`better-sqlite3`) locally; Postgres (`pg`) through `DATABASE_URL`
- Auth: `jose` HS256 JWT in an HTTP-only cookie, `bcryptjs` password hashing
- AI: `openai` SDK (optional)
- OCR: `tesseract.js` (client-side, dynamically imported)
- Validation: Zod on every write route

## Run locally

Requirements: Node.js 20 or newer (tested on Node 22), npm.

```bash
npm install
cp .env.example .env.local
# Generate a session secret and paste it into AUTH_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm run dev
```

Open http://localhost:3000, create an account, and add a medicine.

The local database is created automatically at `data/last-mile-guardian.db` (ignored by git).

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `AUTH_SECRET` | Yes in production | Long random string used to sign session tokens. In development an ephemeral secret is used if it is missing, so logins reset when the server restarts. |
| `DATABASE_URL` | No locally; required on Vercel | Postgres connection string. When set, the app uses Postgres instead of SQLite. |
| `DATABASE_SSL` | No | Set to `false` for a local Postgres without SSL. Remote Postgres uses SSL by default. |
| `DATABASE_PATH` | No | Override the local SQLite file path. |
| `OPENAI_API_KEY` | No | Enables OpenAI answers for general assistant questions and AI prescription parsing. |
| `OPENAI_MODEL` | No | Defaults to `gpt-4o-mini`. |

`.env.local` and `.env.example` are not committed with real credentials.

### Scripts

```bash
npm run dev         # development server
npm run build       # production build
npm run start       # run the production build
npm run typecheck   # tsc --noEmit
npm run test:api    # API smoke test against a running server (default http://localhost:3000)
npm run test:ui     # Chrome browser test using playwright-core (needs a running server + Chrome)
npm run test:ocr    # Image OCR check in Chrome (needs a running server, Chrome, and network access)
```

Run the tests against a specific URL:

```bash
npm run test:api -- http://localhost:3000
npm run test:ui -- http://localhost:3000
```

`test:ui` uses the locally installed Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe` by default. Override with `CHROME_PATH` if needed. Screenshots are written to `screenshots/`.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository. The Next.js preset works without a custom build command.
3. Create a Postgres database (for example Neon, Supabase, or Vercel Marketplace Postgres) and copy its connection string.
4. Add environment variables in Vercel:
   - `AUTH_SECRET` — a long random value.
   - `DATABASE_URL` — the Postgres connection string.
   - `OPENAI_API_KEY` — optional, enables OpenAI answers.
5. Deploy. Tables are created automatically on the first request.
6. Open the deployment, sign up, add a medicine, and run a safety check to confirm database access.

Notes for production:

- Use a pooled/serverless-friendly Postgres connection string when one is offered.
- Do not deploy to GitHub Pages; it cannot serve the API routes or sessions.
- Rotate `AUTH_SECRET` to invalidate all sessions.

## Project structure

```text
app/
  page.tsx                        Landing page
  login/, signup/                 Auth pages
  dashboard/
    layout.tsx                    Protected shell (session check + sidebar)
    page.tsx                      Overview
    medicines/page.tsx            Medicine CRUD
    prescriptions/page.tsx        Upload / OCR / review / confirm
    safety/page.tsx               Interaction checker + history
    assistant/page.tsx            Chat assistant
    adherence/page.tsx            7/30-day adherence calendar
    caregiver/page.tsx            Caregiver contact, alerts, overview
    settings/page.tsx             Profile, accessibility, password
  api/
    auth/…                        signup, login, logout, me, password
    medicines/…                   list/create/read/update/delete
    doses/                        day doses, mark taken, undo
    dashboard/, adherence/        aggregated real data
    prescriptions/…               parse text, save confirmed, list, delete
    safety/                       check + history
    assistant/                    history, ask, clear
    caregiver/                    contact, alerts, overview
    settings/, profile/           preferences and profile
components/
  app-shell.tsx                   Sidebar, top bar, mobile drawer, assistant launcher
  auth-form.tsx                   Login / signup form
  dashboard-preview.tsx           Illustrative landing preview
  dose-row.tsx                    Dose card + mark/undo helpers
  medicine-form-dialog.tsx        Add/edit medicine dialog
  voice-reader.tsx                English/Telugu text-to-speech controls
  ui/                             shadcn/Radix primitives
lib/
  db.ts                           SQLite/Postgres adapter + schema
  auth.ts                         Sessions and password hashing
  data.ts                         Dashboard, adherence, caregiver queries
  schedule.ts                     Dose generation, frequency, adherence math
  safety-data.ts, safety.ts       Curated interactions + checker
  assistant.ts                    Retrieval, deterministic answers, OpenAI path
  prescription-parser.ts          Local prescription text parser
  validation.ts                   Zod request schemas
scripts/
  smoke-test.mjs                  API end-to-end checks
  browser-check.mjs               Chrome UI flow checks
  ocr-check.mjs                   Image OCR + review check in Chrome
```

## Tested in this environment

- `npm run typecheck` — passed.
- `npm run build` — passed.
- API smoke test — 80 checks passed: auth, validation, medicine CRUD, doses, adherence, caregiver alerts, safety checks, assistant answers and history, prescription parsing/saving, settings, profile, password change, logout, protected pages.
- Browser flow in headless Chrome (desktop + 390px mobile) — 27 checks passed: signup, add/edit medicines, mark a dose, safety check, chat with the assistant, clear chat, preview a prescription image, review and confirm medicines, 7/30-day adherence, caregiver save, accessibility settings, mobile navigation, and no horizontal overflow on mobile dashboard/assistant/landing. No console errors, page errors, or failed HTTP responses.
- OCR check in headless Chrome — 1 check passed: a generated prescription image was read on-device with Tesseract, the extracted text contained both medicine lines, and review parsing produced `Metformin` and `Amlodipine` with the expected timings.

Not exercised here: OpenAI API responses (no key), real Telugu speech output (depends on device voices and was not audible in headless tests), live Postgres deployment, and PDF direct text extraction (not implemented).

## License

MIT
