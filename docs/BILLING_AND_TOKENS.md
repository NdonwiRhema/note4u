# Billing, Polar Integration & Token Economy

## 1. Design Principles

- **Server-authoritative balances**: Clients never write `tokenBalance`, `tierId`, `subscriptionStatus`, or Polar IDs.
- **Append-only ledger**: Every balance change creates a matching document inside `users/{uid}/tokenTransactions`.
- **Signup bonus**: First profile creation grants five tokens and writes a `signup_bonus` ledger entry atomically in a Firestore transaction from the authenticated client flow. Firestore rules permit only the fixed initial free-tier balance.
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

## 3. Credit Packs

The app sells two repeatable one-time packs. The server controls Polar product IDs and credit grants in:
- Server (authoritative): `functions/src/config/products.ts`
- Client (display metadata): `src/lib/config/products.ts`

Configure the Polar product IDs in Firebase Functions environment configuration (`functions/.env.<project-id>`):

| Pack | Polar prices | Credits per verified purchase | Env Var for Polar Product ID |
| --- | --- | --- | --- |
| Starter Pack | USD 10, EUR 10, GBP 10, INR 149 | 50 | `POLAR_PRODUCT_ID_STARTER_PACK` |
| Creator Pack | USD 25, EUR 25, GBP 25, INR 399 | 500 | `POLAR_PRODUCT_ID_CREATOR_PACK` |

Create each as a **one-time** Polar product and add a fixed price in each listed currency. Polar selects the price based on the buyer's location; the server forwards the incoming buyer IP as `customer_ip_address`. Its organization default currency is used if a matching local-currency price is unavailable.

Plus, Studio, and old subscription product mappings are inactive and no longer offered. Legacy mappings remain server-side to process already-created checkouts and subscription events.
The new product ID variables must point to newly created one-time Polar products. Keep the old `POLAR_PRODUCT_ID_STARTER`, `POLAR_PRODUCT_ID_CREATOR`, `POLAR_PRODUCT_ID_PLUS`, and `POLAR_PRODUCT_ID_STUDIO` values configured while old checkouts or subscriptions may still produce webhook events. When creating prices through Polar's API, use minor currency units (for example, INR 149 is `14900`).

---

## 4. Polar Setup Checklist

1. Create a Polar organization (start in **Sandbox**).
2. Create the Starter and Creator one-time products with all four currency prices above.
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
