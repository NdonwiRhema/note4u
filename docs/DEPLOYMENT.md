# Deployment Guide

## 1. Prerequisites

- Node.js 22+
- Firebase CLI (`npm i -g firebase-tools`)
- A Firebase project with **Blaze** plan enabled (required for Cloud Functions outbound requests and Secret Manager)
- Polar account (Sandbox for testing, Production for live payments)
- Netlify account (for SPA hosting)

---

## 2. Firebase Setup

1. Authenticate and link project:
   ```bash
   firebase login
   cp .firebaserc.example .firebaserc
   # Replace YOUR_FIREBASE_PROJECT_ID with your real project ID
   ```
2. Enable in Firebase Console:
   - **Authentication**: Google and Email/Password providers
   - **Cloud Firestore**: Production database
   - **Firebase Storage**: Default bucket
3. In Google AI Studio, create an API key for the Gemini Developer API. The browser uses it directly, so restrict it to your app's HTTP referrer and the Generative Language API.
4. Set Cloud Functions secrets:
   ```bash
   firebase functions:secrets:set POLAR_ACCESS_TOKEN
   firebase functions:secrets:set POLAR_WEBHOOK_SECRET
   ```
5. Configure non-secret Functions environment variables in `functions/.env.<project-id>`:
   - `APP_URL=https://your-domain.netlify.app`
   - `POLAR_ENVIRONMENT=sandbox` (or `production`)
   - `POLAR_PRODUCT_ID_STARTER_PACK=...`
   - `POLAR_PRODUCT_ID_CREATOR_PACK=...`
6. In Polar, create two one-time products and add fixed prices in each currency:
   - Starter Pack: USD 10, EUR 10, GBP 10, INR 149; grants 50 credits.
   - Creator Pack: USD 25, EUR 25, GBP 25, INR 399; grants 500 credits.
   Configure each product's prices for all four currencies so Polar can select by buyer location. The checkout Function forwards the incoming buyer IP to Polar for localization.
   Use new Polar product IDs for these one-time packs. Keep old `POLAR_PRODUCT_ID_STARTER`, `POLAR_PRODUCT_ID_CREATOR`, `POLAR_PRODUCT_ID_PLUS`, and `POLAR_PRODUCT_ID_STUDIO` values configured while old checkouts or subscriptions may still send webhook events. Polar API price amounts use minor units (for example, INR 149 is `14900`).
7. Deploy Firestore rules, indexes, and Functions:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules
   npm --prefix functions run build
   firebase deploy --only functions
   ```
   The former `generateNoteImage` renderer is no longer exported. Confirm Firebase removes that deployed function during deployment; `reserveNoteImage` and `saveNoteImage` remain for secure token accounting and note persistence. Storage rules use a Firestore lookup to require an active reservation before upload; approve the cross-service rules permission when prompted.

---

## 3. Netlify SPA Setup

1. Connect repository to Netlify. `netlify.toml` already configures:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - SPA fallback rewrite (`/* -> /index.html 200`)
   - Security headers (HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy)
2. Add frontend variables in Netlify, including `VITE_GEMINI_API_KEY`. This browser key is public; restrict it to your site and the Generative Language API. Never add server secrets here.
3. Update `APP_URL` in Firebase Functions env and add your Netlify domain to Firebase Auth **Authorized domains**.

---

## 4. Extending the App

- **Add a new emotional theme**: Add an entry to `src/lib/constants/themes.ts` (and mirror its ID in `functions/src/config/constants.ts`).
- **Add a new handwriting font style**: Add its webfont and style ID in `src/lib/constants/noteTemplates.ts`.
- **Add a new paper/wood template**: Add the template definition and preview asset in `src/lib/constants/noteTemplates.ts`.
- **Add a new Polar product/tier**: Update `functions/src/config/products.ts` and `src/lib/config/products.ts`, then set the matching Polar Product ID in Functions env.
