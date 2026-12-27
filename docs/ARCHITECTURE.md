# Note You Deserve — Architecture & Technical Design

## 1. Overview

**Note You Deserve** is a production-minded web application built with **Vite, React, TypeScript (strict mode), Tailwind CSS, Firebase, Google Gemini, and Polar**. It helps a sender turn raw, heartfelt feelings into a concise personal New Year note and render the exact approved words onto a warm, textured ivory paper sheet resting on polished dark wood.

The architecture strictly separates:
- **Client UI & editorial experience** (`src/`) — public landing page, Firebase Auth, guided creation workspace, direct Gemini Developer API REST message generation, wallet/billing views, desktop download modal, and mobile Web Share API flow.
- **Authoritative backend** (`functions/`) — Firebase Cloud Functions v2 (TypeScript) handling secure token ledger transactions and note metadata persistence, Polar checkout session creation, and signature-verified Polar webhook processing. Note images are composed from the live browser preview and uploaded directly to Firebase Storage.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React SPA (Netlify)"]
    UI["Landing & Guided Workspace"]
    Auth["Firebase Auth"]
    AI["Gemini Developer API REST"]
    TQ["TanStack Query + Draft Reducer"]
  end

  subgraph Firebase["Firebase Backend"]
    CF["Cloud Functions v2 (TS)"]
    FS["Cloud Firestore"]
    ST["Cloud Storage"]
  end

  subgraph External["External Services"]
    GeminiC["Gemini Developer API"]
    Polar["Polar (Checkouts & Webhooks)"]
  end

  UI --> Auth
  UI --> AI --> GeminiC
  UI --> TQ --> CF
  TQ --> FS
  CF --> FS
  CF --> ST
  CF --> Polar
  Polar -- "Signed Webhook (raw body)" --> CF
```

---

## 3. Core Flows

### 3.1 Message Generation (Client-Side Gemini REST)

1. User enters optional recipient first name, raw intention text, and selects one of 12 emotional themes.
2. `geminiMessageService` sends a REST `generateContent` request directly to `generativelanguage.googleapis.com` with centralized model configuration and structured JSON output.
3. Every response is strictly parsed and validated against `messageOptionsResponseSchema` (Zod) before rendering.
4. The browser uses `VITE_GEMINI_API_KEY`, which is public in the built application. Restrict it to the app's HTTP referrers, the Generative Language API, and appropriate quotas.
5. Message drafting does **not** consume tokens in the MVP.

### 3.2 Note Image Export and Save

```mermaid
sequenceDiagram
  participant C as Client SPA
  participant R as reserveNoteImage (CF v2)
  participant F as saveNoteImage (CF v2)
  participant DB as Firestore
  participant ST as Firebase Storage

  C->>C: Wait for handwriting fonts; capture the live preview as a 1600×1600 PNG or JPEG
  C->>R: requestId and note metadata
  R->>DB: Transaction: check idempotency and reserve one token
  C->>ST: Upload to the authenticated user's notes path
  ST->>ST: Storage rule permits upload only for a matching reserved generation
  C->>F: requestId, note metadata, format, dimensions
  F->>F: Verify Auth, schema, rate limit, uploaded object and content type
  F->>DB: Transaction: commit reservation and save generation
  F-->>C: { generationId, imageUrl, format, dimensions, tokenBalanceAfter, status }
```

The exported image is a capture of the exact live preview, including its selected handwriting style and the text the user approved. The server does not generate or compose the image. Storage rules restrict uploads to the signed-in user's active reservation, PNG/JPEG content types, and a 10 MB maximum. The callables only reserve/commit tokens and persist metadata.

### 3.3 Token Economy & Transactional Safety

- All balances live in `users/{uid}.tokenBalance` and are strictly read-only to clients.
- Every balance mutation appends an immutable audit record to `users/{uid}/tokenTransactions/{transactionId}`.
- Saving an exported note reserves its token before upload, then commits the reservation and completed generation atomically after upload.
  - Duplicate `requestId` calls return the existing generation record without double-charging.
  - If the wallet has insufficient tokens, the uploaded file is removed and no generation is saved.
  - The reconciliation helper remains temporarily for reservations created by older deployed rendering code.

### 3.4 Polar Checkout & Webhook Fulfillment

1. Client calls `createCheckout` callable function with an internal `productId` / `tierId`.
2. Server looks up the authoritative Polar product mapping in `functions/src/config/products.ts` and creates a Polar checkout session attaching `metadata: { firebaseUid, tierId }`.
3. Polar redirects the browser to `/billing/return`. The UI **never** trusts the redirect as proof of payment; it polls/subscribes to Firestore `users/{uid}` and `tokenTransactions` for the server-verified update.
4. `polarWebhook` HTTPS function reads `req.rawBody`, verifies signatures with `@polar-sh/sdk` (`webhooks.validateEvent`), checks `polarWebhookEvents/{webhookId}` for idempotency, records verified orders/subscriptions in `polarPurchases/{purchaseId}`, and grants tokens atomically inside a Firestore transaction.

---

## 4. Security Boundaries

- **Authentication**: Firebase Auth (Google Sign-In + Email/Password + password reset).
- **Firestore Rules**: Owner read-only on `users/{uid}`, `tokenTransactions`, and `generations`. Writes to entitlements, ledger, and billing collections are denied to clients; the `saveNoteImage` callable writes saved-note records using the Admin SDK.
- **Storage Rules**: Users can read their own note images and upload PNG/JPEG files up to 10 MB only for an active owner reservation; they can delete their own images, and updates are denied.
- **Secrets**: `POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET` are Firebase Functions secrets. Gemini message drafting uses an explicitly public, restricted browser key.
- **Privacy**: Logs never print full private note messages or secrets; only opaque IDs, status transitions, and safe error codes.

---

## 5. Key Directory Layout

- `src/app/` — App shell, router, providers, public & workspace layouts
- `src/components/` — Reusable UI primitives, feedback dialogs/toasts, shared layout blocks
- `src/features/` — `auth`, `note-creation`, `message-generation`, `note-rendering`, `wallet`, `billing`
- `src/lib/` — Firebase client, config, constants, formatters, helpers
- `functions/src/config/` — Centralized server config and product catalog
- `functions/src/modules/` — note image persistence, `billing`, `wallet`, `users`
- `functions/src/shared/` — Admin SDK singleton, errors, validation, logging, rate limiting
- `tests/` — Unit, integration (emulator-ready), and E2E (Playwright) tests
- `docs/` — Schema, billing, AI prompts, and deployment documentation
