# Firestore Data Model & Security Schema

## Collections

### `users/{uid}`
Profile and server-managed entitlement summary. Created idempotently in the authenticated client flow on first sign-in; new users receive five signup tokens with a matching ledger entry in the same Firestore transaction. Firestore rules restrict client-created profiles to the fixed initial free tier and balance.

| Field | Type | Mutability | Description |
| --- | --- | --- | --- |
| `uid` | `string` | Immutable | Firebase Auth UID |
| `displayName` | `string` | Initial client write / Owner / Server | User display name (max 80 chars) |
| `email` | `string \| null` | Initial client write / Server | Email address from Auth |
| `photoURL` | `string \| null` | Initial client write / Server | Avatar URL from Auth |
| `tokenBalance` | `number` | Initial fixed client grant / Server | Non-negative integer spendable balance |
| `reservedTokens` | `number` | Server only | Tokens currently held by in-flight generations |
| `subscriptionStatus` | `'none' \| 'active' \| 'past_due' \| 'canceled' \| 'expired'` | Server only | Authoritative Polar subscription state |
| `polarCustomerId` | `string \| null` | Server only | Polar customer identifier |
| `activeProductId` | `string \| null` | Server only | Internal product ID |
| `activeSubscriptionId` | `string \| null` | Server only | Polar subscription ID |
| `tierId` | `'free' \| 'starter' \| 'creator' \| 'plus' \| 'studio'` | Server only | Active tier ID |
| `createdAt` | `Timestamp` | Immutable | Creation time |
| `updatedAt` | `Timestamp` | Owner / Server | Last update time |

### `users/{uid}/tokenTransactions/{transactionId}`
Append-only audit ledger. Writes are server-only except the fixed five-token signup-bonus document, which is allowed only atomically with initial profile creation.

| Field | Type | Description |
| --- | --- | --- |
| `type` | `'signup_bonus' \| 'purchase' \| 'reservation' \| 'generation_charge' \| 'refund' \| 'admin_adjustment'` | Event category; clients can only create the fixed signup bonus |
| `amount` | `number` | Signed integer delta applied to `tokenBalance` (`0` for commit when already deducted at reservation) |
| `balanceAfter` | `number` | Authoritative `tokenBalance` after this transaction |
| `referenceId` | `string` | Generation ID, Polar order ID, or subscription invoice ID |
| `idempotencyKey` | `string` | Unique key preventing duplicate ledger mutations |
| `createdAt` | `Timestamp` | Server timestamp |
| `metadata` | `Record<string, string \| number \| boolean>` | Minimal non-sensitive context (never raw private notes) |

### `users/{uid}/generations/{generationId}`
One document per saved note image. `generationId` is derived deterministically from `requestId` (`gen_${sha256(uid + ':' + requestId).slice(0, 24)}`) for idempotency.

| Field | Type | Description |
| --- | --- | --- |
| `requestId` | `string` | Client-supplied UUID |
| `status` | `'reserved' \| 'completed'` for new notes; older state values remain for migrated records | Save status |
| `themeId` | `string` | Selected emotional theme ID |
| `recipientName` | `string \| null` | Optional first name |
| `salutation` | `string \| null` | Optional salutation rendered on the note |
| `messageText` | `string` | Exact body text rendered on the note |
| `closing` | `string \| null` | Optional closing line |
| `signOff` | `string \| null` | Optional sender sign-off |
| `templateId` | `string` | Blank background template ID |
| `fontStyleId` | `string` | Handwriting font style ID |
| `storagePath` | `string \| null` | Firebase Storage path (`users/{uid}/notes/{generationId}/note.{png\|jpeg}`) |
| `imageWidth` | `number \| null` | Exported image width (`1600`) |
| `imageHeight` | `number \| null` | Exported image height (`1600`) |
| `imageFormat` | `'png' \| 'jpeg'` | Browser-exported image format |
| `tokenCost` | `number` | Token cost charged atomically with the saved record |
| `backgroundSource` | legacy field | Present only on records created by the former server renderer |
| `createdAt` | `Timestamp` | Request start time |
| `updatedAt` | `Timestamp` | Last transition time |
| `completedAt` | `Timestamp \| null` | Completion time |
| `failureCode` | `string \| null` | Safe client-facing error code |

### `polarWebhookEvents/{eventId}`
Webhook idempotency registry. **Strictly server-only.**

### `polarPurchases/{purchaseId}`
Verified Polar order/renewal grants linked by `firebaseUid`. Owner read-only; server writes.

### `noteBackgrounds/{backgroundId}`
Legacy metadata from the former server-side background-image cache; new notes do not use this collection.

---

## Retention & Privacy

- Users can delete individual generation metadata records (`users/{uid}/generations/{generationId}`) from their account.
- Full account deletion can be triggered server-side (removing profile, generations, and Storage note images) while preserving legally required anonymized billing/payment records in `polarPurchases`.
- Application logs never emit full private `messageText` or `intention`.
