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
   - **Firebase AI Logic**: Enable the Gemini Developer API backend in Firebase Console
3. Set Cloud Functions secrets:
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   firebase functions:secrets:set POLAR_ACCESS_TOKEN
   firebase functions:secrets:set POLAR_WEBHOOK_SECRET
   ```
4. Configure non-secret Functions environment variables in `functions/.env.<project-id>`:
   - `APP_URL=https://your-domain.netlify.app`
   - `POLAR_ENVIRONMENT=sandbox` (or `production`)
   - `POLAR_PRODUCT_ID_STARTER_PACK=...`
   - `POLAR_PRODUCT_ID_CREATOR_PACK=...`
   - `GEMINI_IMAGE_MODEL=...` (optional override)
5. In Polar, create two one-time products and add fixed prices in each currency:
   - Starter Pack: USD 10, EUR 10, GBP 10, INR 149; grants 50 credits.
   - Creator Pack: USD 25, EUR 25, GBP 25, INR 399; grants 500 credits.
   Configure each product's prices for all four currencies so Polar can select by buyer location. The checkout Function forwards the incoming buyer IP to Polar for localization.
   Use new Polar product IDs for these one-time packs. Keep old `POLAR_PRODUCT_ID_STARTER`, `POLAR_PRODUCT_ID_CREATOR`, `POLAR_PRODUCT_ID_PLUS`, and `POLAR_PRODUCT_ID_STUDIO` values configured while old checkouts or subscriptions may still send webhook events. Polar API price amounts use minor units (for example, INR 149 is `14900`).
6. Deploy Firestore rules, indexes, and Functions:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules
   npm --prefix functions run build
   firebase deploy --only functions
   ```

---

## 3. Netlify SPA Setup

1. Connect repository to Netlify. `netlify.toml` already configures:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - SPA fallback rewrite (`/* -> /index.html 200`)
   - Security headers (HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy)
2. Add public frontend environment variables in Netlify (only `VITE_*` variables from `.env.example`). Never add secrets here.
3. Update `APP_URL` in Firebase Functions env and add your Netlify domain to Firebase Auth **Authorized domains**.

---

## 4. Extending the App

- **Add a new emotional theme**: Add an entry to `src/lib/constants/themes.ts` (and mirror its ID in `functions/src/config/constants.ts`).
- **Add a new handwriting font style**: Bundle its OFL TTF file under `functions/assets/fonts/`, register in `functions/src/config/templates.ts`, and add matching webfont + style ID in `src/lib/constants/noteTemplates.ts`.
- **Add a new paper/wood template**: Add the template definition in both `functions/src/config/templates.ts` and `src/lib/constants/noteTemplates.ts`, plus its prompt descriptor for `noteBackgroundService`.
- **Add a new Polar product/tier**: Update `functions/src/config/products.ts` and `src/lib/config/products.ts`, then set the matching Polar Product ID in Functions env.
