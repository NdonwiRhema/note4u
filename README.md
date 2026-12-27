# Note You Deserve

**Some things deserve to be said.**

A refined, responsive web application that helps a sender turn heartfelt thoughts into concise, emotionally grounded New Year notes, then deterministically typesets the exact approved words onto textured warm ivory paper resting on polished dark walnut wood.

---

## Architecture Highlights

- **Frontend (`src/`)**: Vite, React 19, TypeScript (strict), Tailwind CSS v4, Framer Motion, React Router, TanStack Query, React Hook Form + Zod, Lucide icons. Signup atomically creates the Firestore profile and five-token welcome ledger entry in the authenticated client flow, guarded by Firestore rules.
- **Client AI (Gemini Developer API REST)**: Message drafting calls Google's `generativelanguage.googleapis.com` endpoint directly from the browser. `VITE_GEMINI_API_KEY` is public in the built app and must be restricted by website referrer, API, and quota.
- **Note images**: The browser exports the live preview as a 1600×1600 PNG or JPEG. An authenticated callable reserves one token first; Storage rules then allow the owner upload only for that reservation. A second callable verifies the file and commits the saved note and token ledger entry. The server no longer generates or composes note images.
- **Backend (`functions/`)**: Firebase Cloud Functions v2 (TypeScript) featuring:
  - `reserveNoteImage` / `saveNoteImage` — idempotent token reservation, then upload verification and note persistence.
  - `reconcileStaleGenerations` — scheduled safety net retained for any legacy reservations during rollout.
  - `createCheckout` — server-controlled Polar checkout session creation.
  - `polarWebhook` — signature-verified (`@polar-sh/sdk/2026-10` `webhooks.validateEvent` over `req.rawBody`), deduplicated Polar webhook fulfillment.
- **Security**: Restrictive `firestore.rules` & `storage.rules` (clients cannot modify balances, ledger entries, tiers, or Polar IDs; note uploads are owner-scoped and limited to PNG/JPEG files under 10 MB).

See [`docs/`](docs/) for detailed documentation:
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/FIRESTORE_SCHEMA.md`](docs/FIRESTORE_SCHEMA.md)
- [`docs/BILLING_AND_TOKENS.md`](docs/BILLING_AND_TOKENS.md)
- [`docs/AI_PROMPTS.md`](docs/AI_PROMPTS.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## Local Development Setup

### 1. Install dependencies
```bash
npm install
npm --prefix functions install
```

### 2. Configure frontend environment
```bash
cp .env.example .env
```
Populate the Firebase client variables (`VITE_FIREBASE_*`) and `VITE_GEMINI_API_KEY`. The Gemini key is exposed in the browser bundle and network requests; restrict it to your site and the Generative Language API. Never put service-account credentials or other privileged server secrets in `VITE_*` variables.

### 3. Run the app
```bash
npm run dev
```

### 4. Local Firebase Emulator Suite (optional)
Set `VITE_USE_FIREBASE_EMULATORS=true` in `.env`, build functions, and launch emulators:
```bash
npm run functions:build
npm run emulators
```

---

## Required Production Credentials & Configuration

Before deploying live, configure:
1. **Firebase Project** (Blaze plan) with Auth (Google + Email/Password), Firestore, and Storage enabled.
2. **Firebase Functions Secrets**:
   - `POLAR_ACCESS_TOKEN`
   - `POLAR_WEBHOOK_SECRET`
3. **Browser environment**: Set `VITE_GEMINI_API_KEY` to a Google AI Studio API key and restrict it to your deployed site and the Generative Language API. This key is public by design when used by the browser.
4. **Firebase Functions Env Vars** (`functions/.env.<project-id>`):
   - `APP_URL`
   - `POLAR_ENVIRONMENT` (`sandbox` | `production`)
   - `POLAR_PRODUCT_ID_STARTER_PACK`
   - `POLAR_PRODUCT_ID_CREATOR_PACK`
5. Create the two one-time Polar products with fixed prices in USD, EUR, GBP, and INR. Polar uses the buyer's location to select the currency; the Functions checkout forwards the buyer IP.

> **Note:** Note images are exported from the browser preview; no server-side Gemini image key or image-rendering dependency is needed.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check and build production SPA |
| `npm run preview` | Preview production bundle locally |
| `npm run typecheck` | Strict TypeScript check across app, node configs, and functions |
| `npm run lint` | Run ESLint |
| `npm test` | Run frontend unit tests (Vitest) |
| `npm run functions:test` | Run backend unit tests (Vitest) |
| `npm run test:e2e` | Run Playwright E2E smoke tests |
| `npm run functions:build` | Compile Cloud Functions v2 TypeScript |
| `npm run emulators` | Launch Firebase Emulator Suite |
| `npm run deploy:rules` | Deploy Firestore & Storage security rules and indexes |
| `npm run deploy:functions` | Build and deploy Cloud Functions |
