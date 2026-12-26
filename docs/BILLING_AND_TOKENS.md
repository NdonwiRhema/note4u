# Billing, Polar Integration & Token Economy

## 1. Design Principles

- **Server-authoritative balances**: Clients never write `tokenBalance`, `tierId`, `subscriptionStatus`, or Polar IDs.
- **Append-only ledger**: Every balance change creates a matching document inside `users/{uid}/tokenTransactions`.
- **Exact-once token charging**: Image generation uses **reserve → process → commit / refund** inside Firestore transactions.
- **Zero-trust client redirects**: The `/billing/return` page never assumes payment succeeded. It waits for Firestore to reflect the verified webhook update.

---

## 2. Token Lifecycle State Machine

```text
  pending --> reserved --> processing --> completed (charge finalized)
                  |            |
                  +------------+--> failed --> refunded (tokens restored once)
```

1. **Reserve (`reserveTokens`)**:
   - Checks idempotency by `generationId`.
   - If a generation record already exists for `requestId`, returns the existing record without touching tokens.
   - Otherwise, verifies `tokenBalance >= tokenCost`, decrements `tokenBalance`, increments `reservedTokens`, sets `status = 'reserved'`, and appends a `reservation` ledger entry with `amount = -tokenCost`.
2. **Commit (`commitTokens`)**:
   - Runs after PNG upload to Firebase Storage succeeds.
   - Atomically decrements `reservedTokens`, sets `status = 'completed'`, sets `storagePath`, `imageWidth`, `imageHeight`, `completedAt`, and appends a `generation_charge` ledger entry with `amount = 0` (confirming the already-deducted reservation as finalized).
3. **Refund (`refundTokens`)**:
   - Runs on terminal failure (validation error, rendering failure, storage upload error) or stale reservation reconciliation.
   - Atomically restores `tokenBalance += tokenCost`, decrements `reservedTokens`, sets `status = 'refunded'`, and appends a `refund` ledger entry with `amount = +tokenCost` keyed by `refund:${generationId}` so retries can never refund twice.

---

## 3. Product & Tier Catalog (Placeholder Mapping)

All Polar product IDs, prices, and token grants are **placeholders** configured centrally in:
- Server (authoritative): `functions/src/config/products.ts`
- Client (display metadata): `src/lib/config/products.ts`

Before going live, replace each `POLAR_PRODUCT_ID_*` placeholder with your real Polar Product IDs in Firebase Functions environment configuration (`functions/.env` or Google Secret Manager).

| Tier ID | Type | Grant Cadence | Example Tokens | Env Var for Polar Product ID |
| --- | --- | --- | --- | --- |
| `starter` | One-time pack | `once` | Placeholder (configurable) | `POLAR_PRODUCT_ID_STARTER` |
| `creator` | Subscription | `monthly` | Placeholder (configurable) | `POLAR_PRODUCT_ID_CREATOR` |
| `plus` | Subscription | `monthly` | Placeholder (configurable) | `POLAR_PRODUCT_ID_PLUS` |
| `studio` | Subscription | `monthly` | Placeholder (configurable) | `POLAR_PRODUCT_ID_STUDIO` |

---

## 4. Polar Setup Checklist

1. Create a Polar organization (start in **Sandbox**).
2. Create one-time and recurring products matching the tiers above.
3. Generate an organization access token with checkout read/write permissions.
4. Configure a webhook endpoint pointing to your deployed `polarWebhook` HTTPS Cloud Function URL:
   - `https://<region>-<project-id>.cloudfunctions.net/polarWebhook`
5. Subscribe to these webhook events:
   - `order.paid`
   - `subscription.active`
   - `subscription.updated`
   - `subscription.canceled`
   - `subscription.revoked`
   - `subscription.uncanceled`
6. Store secrets using Firebase Functions secrets:
   ```bash
   firebase functions:secrets:set POLAR_ACCESS_TOKEN
   firebase functions:secrets:set POLAR_WEBHOOK_SECRET
   ```
7. Webhook handler verifies signatures using `@polar-sh/sdk` (`webhooks.validateEvent`) over `req.rawBody` before parsing or granting tokens.

> **Note:** Check exact Polar API version matching between `@polar-sh/sdk` and the webhook endpoint configuration in your Polar dashboard.
