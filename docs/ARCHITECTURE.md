# Note You Deserve — Architecture & Technical Design

## 1. Overview

**Note You Deserve** is a production-minded web application built with **Vite, React, TypeScript (strict mode), Tailwind CSS, Firebase, Google Gemini, and Polar**. It helps a sender turn raw, heartfelt feelings into a concise personal New Year note and render the exact approved words onto a warm, textured ivory paper sheet resting on polished dark wood.

The architecture strictly separates:
- **Client UI & editorial experience** (`src/`) — public landing page, Firebase Auth, guided creation workspace, Firebase AI Logic (`firebase/ai`) client-side message generation, wallet/billing views, desktop download modal, and mobile Web Share API flow.
- **Authoritative backend** (`functions/`) — Firebase Cloud Functions v2 (TypeScript) handling token ledger transactions, server-side Gemini background image generation and caching, deterministic SVG + Sharp text composition onto blank paper, Firebase Storage persistence, Polar checkout session creation, and signature-verified Polar webhook processing.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React SPA (Netlify)"]
    UI["Landing & Guided Workspace"]
    Auth["Firebase Auth + App Check"]
    AI["Firebase AI Logic (firebase/ai)"]
    TQ["TanStack Query + Draft Reducer"]
  end

  subgraph Firebase["Firebase Backend"]
    CF["Cloud Functions v2 (TS)"]
    FS["Cloud Firestore"]
    ST["Cloud Storage"]
  end

  subgraph External["External Services"]
    GeminiC["Gemini Developer API (via Firebase AI Logic)"]
    GeminiS["Gemini Image Gen / Imagen (Server Secret)"]
    Polar["Polar (Checkouts & Webhooks)"]
  end

  UI --> Auth
  UI --> AI --> GeminiC
  UI --> TQ --> CF
  TQ --> FS
  CF --> FS
  CF --> ST
  CF --> GeminiS
  CF --> Polar
  Polar -- "Signed Webhook (raw body)" --> CF
```

---

## 3. Core Flows

### 3.1 Message Generation (Client-Side via Firebase AI Logic)

1. User enters optional recipient first name, raw intention text, and selects one of 12 emotional themes.
2. `geminiMessageService` calls `getAI(firebaseApp, { backend: new GoogleAIBackend() })` and `getGenerativeModel()` with centralized configuration (`src/features/message-generation/config/modelConfig.ts`) and structured JSON output (`responseMimeType: 'application/json'`).
3. Every response is strictly parsed and validated against `messageOptionsResponseSchema` (Zod) before rendering.
4. App Check protects the Firebase AI Logic endpoint in production. No privileged Gemini API key is embedded in the browser bundle.
5. Message drafting does **not** consume tokens in the MVP.

### 3.2 Note Image Generation (Server-Side Authoritative Pipeline)

```mermaid
sequenceDiagram
  participant C as Client SPA
  participant F as generateNoteImage (CF v2)
  participant DB as Firestore
  participant BG as noteBackgroundService
  participant COMP as noteCompositionService (Sharp + SVG)
  participant ST as Firebase Storage

  C->>F: requestId (UUID), salutation, body, closing, signOff, themeId, templateId, fontStyleId
  F->>F: Verify Auth, App Check, Zod schema, per-user rate limit
  F->>DB: Transaction: check idempotency by requestId, verify balance, reserve tokens (status=reserved)
  F->>BG: Get cached blank paper-on-wood background (or generate via Gemini server SDK / fallback template)
  F->>COMP: Measure font width, wrap lines, dynamically fit size within legibility floor, composite exact text via SVG + Sharp
  F->>ST: Upload 1600x1600 sRGB PNG
  F->>DB: Transaction: commit reservation -> generation_charge, mark generation completed
  F-->>C: { generationId, imageUrl, width, height, tokenBalanceAfter, status }
```

**Why exact text is NEVER drawn by the image model:**
Image generation models can misspell, distort, or invent characters. The image model only produces (or falls back to) a **blank** textured ivory paper sheet on polished dark wood. `textLayoutService` and `noteCompositionService` render the exact approved text deterministically using a commercially licensed handwriting font bundled with Cloud Functions (e.g. Caveat / Kalam / Cormorant / Patrick Hand style — bundled OFL TTF/OTF font files for consistent server-side glyph metrics).

### 3.3 Token Economy & Transactional Safety

- All balances live in `users/{uid}.tokenBalance` and are strictly read-only to clients.
- Every balance mutation appends an immutable audit record to `users/{uid}/tokenTransactions/{transactionId}`.
- Image generation uses **reserve → process → commit / refund** inside Firestore transactions:
  - Generation statuses: `pending` → `reserved` → `processing` → `completed` | `failed` | `refunded`.
  - Duplicate `requestId` calls return the existing generation record without double-charging.
  - Terminal failures automatically release/refund the reserved tokens once (idempotently keyed by `refund:${generationId}`).
  - A reconciliation helper/scheduled function handles stuck `reserved` / `processing` records beyond a timeout window.

### 3.4 Polar Checkout & Webhook Fulfillment

1. Client calls `createCheckout` callable function with an internal `productId` / `tierId`.
2. Server looks up the authoritative Polar product mapping in `functions/src/config/products.ts` and creates a Polar checkout session attaching `metadata: { firebaseUid, tierId }`.
3. Polar redirects the browser to `/billing/return`. The UI **never** trusts the redirect as proof of payment; it polls/subscribes to Firestore `users/{uid}` and `tokenTransactions` for the server-verified update.
4. `polarWebhook` HTTPS function reads `req.rawBody`, verifies signatures with `@polar-sh/sdk` (`webhooks.validateEvent`), checks `polarWebhookEvents/{webhookId}` for idempotency, records verified orders/subscriptions in `polarPurchases/{purchaseId}`, and grants tokens atomically inside a Firestore transaction.

---

## 4. Security Boundaries

- **Authentication**: Firebase Auth (Google Sign-In + Email/Password + password reset).
- **App Check**: Enabled on client and enforced on callable functions in production (configurable via env for emulator development).
- **Firestore Rules**: Owner read-only on `users/{uid}`, `tokenTransactions`, and `generations`. All writes to entitlement, ledger, billing, webhook, and background cache collections are denied to clients (Admin SDK only).
- **Storage Rules**: Owner read-only on `users/{uid}/notes/*`. Uploads are server-only.
- **Secrets**: `GEMINI_API_KEY`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET` are declared via Firebase Functions `defineSecret(...)` and never prefixed with `VITE_`.
- **Privacy**: Logs never print full private note messages or secrets; only opaque IDs, status transitions, and safe error codes.

---

## 5. Future Extension: Writing Video Renderer

`noteCompositionService` operates behind a renderer interface (`NoteRendererInput` -> `NoteRendererOutput`) so an animated stroke/writing video renderer can be added as a sibling service later without altering auth, billing, token reservation, or storage orchestration.

---

## 6. Key Directory Layout

- `src/app/` — App shell, router, providers, public & workspace layouts
- `src/components/` — Reusable UI primitives, feedback dialogs/toasts, shared layout blocks
- `src/features/` — `auth`, `note-creation`, `message-generation`, `note-rendering`, `wallet`, `billing`
- `src/lib/` — Firebase client, Firebase AI Logic wrapper, config, constants, formatters, helpers
- `functions/src/config/` — Centralized server config, product catalog, models, templates
- `functions/src/modules/` — `image-generation`, `billing`, `wallet`, `users`
- `functions/src/shared/` — Admin SDK singleton, errors, validation, logging, rate limiting
- `tests/` — Unit, integration (emulator-ready), and E2E (Playwright) tests
- `docs/` — Schema, billing, AI prompts, and deployment documentation
