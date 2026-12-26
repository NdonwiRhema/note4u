# Note You Deserve

**Some things deserve to be said.**

A refined, responsive web application that helps a sender turn heartfelt thoughts into concise, emotionally grounded New Year notes, then deterministically typesets the exact approved words onto textured warm ivory paper resting on polished dark walnut wood.

---

## Architecture Highlights

- **Frontend (`src/`)**: Vite, React 19, TypeScript (strict), Tailwind CSS v4, Framer Motion, React Router, TanStack Query, React Hook Form + Zod, Lucide icons.
- **Client AI (`firebase/ai`)**: Supported Firebase AI Logic client SDK backed by the Gemini Developer API with App Check attestation — no privileged Gemini API key in browser code.
- **Backend (`functions/`)**: Firebase Cloud Functions v2 (TypeScript) featuring:
  - `ensureUserProfile` — idempotent profile bootstrap (read-only entitlements).
  - `generateNoteImage` — Auth + App Check + rate limit + Zod + idempotent token **reserve → render → commit / refund** + blank background cache (Gemini image model with bundled fallback `functions/assets/blank-note-paper.jpg`) + deterministic **Sharp + SVG** exact text composition (1600×1600 sRGB PNG).
  - `reconcileStaleGenerations` — scheduled safety net refunding stuck reservations.
  - `createCheckout` — server-controlled Polar checkout session creation.
  - `polarWebhook` — signature-verified (`@polar-sh/sdk/2026-10` `webhooks.validateEvent` over `req.rawBody`), deduplicated Polar webhook fulfillment.
- **Security**: Restrictive `firestore.rules` & `storage.rules` (clients cannot modify balances, ledger entries, tiers, or Polar IDs).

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
Populate only **public** Firebase client variables (`VITE_FIREBASE_*`). Never place server secrets in `VITE_*` variables.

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
1. **Firebase Project** (Blaze plan) with Auth (Google + Email/Password), Firestore, Storage, App Check (reCAPTCHA v3), and Firebase AI Logic enabled.
2. **Firebase Functions Secrets**:
   - `GEMINI_API_KEY` (for server-side blank paper background generation)
   - `POLAR_ACCESS_TOKEN`
   - `POLAR_WEBHOOK_SECRET`
3. **Firebase Functions Env Vars** (`functions/.env.<project-id>`):
   - `APP_URL`
   - `POLAR_ENVIRONMENT` (`sandbox` | `production`)
   - `POLAR_PRODUCT_ID_STARTER`, `POLAR_PRODUCT_ID_CREATOR`, `POLAR_PRODUCT_ID_PLUS`, `POLAR_PRODUCT_ID_STUDIO`
   - `ENFORCE_APP_CHECK=true`
4. **Placeholder pricing**: Update display labels in `src/lib/config/products.ts` and authoritative token grants in `functions/src/config/products.ts` once your Polar products are finalized.

> **Important:** The blank ivory-on-walnut background image is already bundled in `public/images/blank-note-paper.jpg` and `functions/assets/blank-note-paper.jpg`, so local previews and server fallback rendering work immediately. For consistent handwriting glyph rendering on Linux Cloud Functions containers, you can also install OFL `.ttf` fonts (`Kalam`, `Caveat`, `Patrick Hand`) in the container font path or bundle them with fontconfig inside `functions/assets/fonts/`.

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
