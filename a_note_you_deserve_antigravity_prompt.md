# Antigravity Build Prompt — A Note You Deserve

You are a senior product engineer and software architect. Build a polished, production-minded, responsive web application called **Note You Deserve** using **Vite, React, and TypeScript**.

The product lets a person create a deeply personal New Year wish, choose from AI-written message options, and turn the selected message into a beautifully photographed handwritten note on textured paper resting on polished wood. The final still image is downloadable and shareable.

Your job is to implement the application end-to-end with clean architecture, strong separation of concerns, reusable components, secure server-side operations, and maintainable styling. Do not produce a throwaway prototype or put the entire application in a few files.

---

## 1. Product vision and experience

The product is not a generic greeting-card generator. It helps a sender express something meaningful that the recipient deserves to hear.

The core experience has three stages:

1. **Tell us what you want them to know**
   - The user enters the recipient's name.
   - The user describes in their own words what they want the recipient to know or feel.This is where the user pours out his heart without worrying about being correct. He is just fcused on saying his heart
   - The user chooses an emotional theme.
2. **Choose the words**
   - The client calls a Google Gemini model to generate several concise, emotionally resonant message options.(3 options)
   - The user reviews, selects one option.
3. **Create the handwritten note**
   - The selected text is sent to a Firebase serverless function.
   - The server creates a premium paper-on-polished-wood image and places the exact message text onto the paper.
   - The user previews the final image and can share or download it.

The emotional quality of the writing is the primary product value. The visual treatment should feel intimate, thoughtful, understated, and premium.

### Product principles

- The sender supplies the sentiment. AI helps express it; it must not invent a personal relationship or claim knowledge of the recipient's private life.
- Never invent struggles, achievements, personality traits, or history that the sender did not provide.
- Messages should be concise, specific to the sender's input, warm, and emotionally intelligent.
- Avoid generic clichés, exaggerated sentiment, manipulative language, and overly poetic writing.
- The user remains in control: allow selection and editing before image generation.
- Do not place the message text inside the image model's prompt and rely on the image model to render it accurately. Generate the visual background and render the exact text separately.

---

## 2. Technology stack

Use current stable versions compatible with one another. Avoid deprecated packages and APIs.

### Frontend
- Vite
- React
- TypeScript with strict mode
- React Router
- Tailwind CSS, or a well-structured CSS Modules approach if Tailwind is not appropriate. Prefer Tailwind for consistent responsive styling.
- A small, consistent component library built from reusable primitives. shadcn/ui is acceptable if configured cleanly.
- Lucide React icons
- TanStack Query for server state and mutations
- React Hook Form + Zod for form validation where useful

### Backend and infrastructure
- Firebase Authentication
- Cloud Firestore
- Firebase Cloud Functions (TypeScript, second generation where supported)
- Firebase Storage for generated assets
- Firebase App Check
- Firebase Emulator Suite for local development and tests

### AI
- Google Gemini models.
- Client-side message generation must use the supported Firebase AI Logic client SDK with Firebase App Check where available, rather than embedding a privileged Gemini API key in browser code.
- If direct Gemini API access from the browser is explicitly configured, clearly document that any browser-exposed key is public and restrict it appropriately. Never place service-account credentials or privileged server keys in frontend environment variables.
- Server-side image generation must call Gemini through a Firebase Function using server-side secrets/configuration.
- Keep model names and generation settings in centralized configuration so they can be changed without editing feature components.

### Payments
- Polar for products, checkout, subscriptions, and purchase events.
- Token-based usage economy.
- Polar webhook handled by Firebase Functions.
- Never trust client-submitted payment status or token balances.

### Hosting
- Netlify for the production SPA, with Cloud Functions for backend endpoints.
- Configure SPA rewrites and appropriate security headers.

---

## 3. Visual design system

Create a refined, warm, editorial visual identity. Avoid the appearance of a generic SaaS dashboard.

### Brand feeling
- Intimate
- Thoughtful
- Quietly premium
- Human
- Warm and tactile

### Color direction
Use design tokens, not scattered literal colors.

Suggested palette:
- Warm paper: `#F6F0E6`
- Ivory surface: `#FBF8F2`
- Ink: `#211D1B`
- Muted brown: `#77695C`
- Warm wood: `#5A3523`
- Amber accent: `#B8793D`
- Soft border: `#E5DCCF`
- Muted background: `#EEE7DC`

Use dark ink on light surfaces for readability. Use amber sparingly for accents and progress indicators.

### Typography
- Use a clean modern sans-serif for the application interface.
- Use a carefully selected handwriting/cursive font only for the rendered note preview and final image.
- Ensure the handwriting font is legible at mobile image dimensions.
- Load fonts locally or from a reliable font provider with appropriate fallbacks and licensing.
- The note should look handwritten, not like a decorative wedding invitation.

### Layout and responsive behavior
- Mobile-first design.
- Desktop experience should use a two-column layout in the final creation stage: controls/details on one side and a large note preview on the other.
- On mobile, use a single-column flow with a prominent preview and native share action.
- Keep content widths comfortable and avoid excessive empty space.
- Respect safe areas on mobile devices.
- Ensure keyboard navigation, focus states, accessible labels, and adequate contrast.

### Main note visual
The final exported still image should have:
- A nearly square composition (target 1:1, with a configurable safe margin).
- A warm ivory or lightly textured paper sheet.
- Clearly defined, sharp paper edges.
- The sheet visibly resting on a polished dark wooden surface.
- Natural contact shadow and subtle warm highlights.
- Dark charcoal or near-black handwriting.
- Minimal handwritten italic/cursive style.
- No candle, pen, hand, envelope, table accessories, or decorative objects in the still export.
- The paper and its message should be the only focal point.

The wood should be visible around all four edges of the paper, enough to establish that the paper is resting on a polished wooden surface. Do not crop away the paper edges.

The writing video is a future extension. Do not let video implementation block the still-image MVP. Structure the rendering service so an animated writing-video renderer can be added later.

---

## 4. User journey and screens

### A. Public home page

Create a beautiful landing page that communicates the idea immediately.

Suggested hero:
- Headline: **Some things deserve to be said.**
- Supporting copy: “Turn what you wish someone knew into a little handwritten note they'll want to keep.”
- Primary CTA: **Write a note**
- Secondary CTA: **See an example**
- make use of animations framer motion grade

Include:
- A compelling sample note visual.
- A concise explanation of the three-step process.
- A section explaining the emotional themes.
- A simple pricing/token explanation.
- Footer with product name, terms, privacy, and contact placeholders.

The primary CTA starts the creation flow. If the visitor is unauthenticated, preserve their intended destination and prompt them to sign in before continuing.

### B. Authentication

Support:
- Google sign-in.
- Email/password sign-up and sign-in.
- Password reset.
- Sign-out.
- Auth state persistence.

Use Firebase Authentication. Create reusable auth forms and an auth context/provider. Protect authenticated routes.

After successful login, return the user to the note creation flow and preserve any safe, non-sensitive draft state that was collected before login.

### C. Authenticated creation workspace

The workspace should feel like a focused, ChatGPT-like conversation interface, but visually consistent with the brand.

Use a guided, step-based conversation rather than a generic chatbot.

#### Stage 1 — Recipient and intention

Collect:
- Recipient's first name (optional; do not force it into the letter).
- A free-text description: “What do you want this person to know?”
- Emotional theme selection.

Themes:
- Self-worth
- New beginnings
- Courage
- Peace
- Happiness
- Recognition
- Possibility
- Personal growth
- Belonging
- Gratitude
- Hope
- Other / let the sender describe it

Theme selection should use attractive selectable cards/chips with a clear selected state.

The text area should support natural, unstructured writing. Show a few helpful examples, but never make the user feel they need to write perfectly.

Validate input length and provide helpful limits. Do not silently truncate user input.

#### Stage 2 — Message options

Call Gemini from the client using the supported Firebase AI Logic SDK and App Check.

Generate 3–4 alternative messages from:
- Recipient name, if supplied.
- Sender's raw description.
- Selected theme.
- Product writing guidelines.

Each result should have a distinct but appropriate tone, for example:
- Gentle and heartfelt
- Deep and reflective
- Short and powerful
- Warm and hopeful

The model must:
- Preserve the sender's intended meaning.
- Avoid adding facts or personal history not supplied.
- Avoid assuming hardship or trauma.
- Avoid generic filler.
- Keep each option concise enough to fit on a square note.
- Return structured JSON conforming to a Zod schema.

Expected message structure:
- Optional salutation, e.g. “Dear Maya,” or “Dear You,”.
- Main message in one or two short paragraphs.
- Optional closing line.
- Optional sign-off.

Do not force a salutation or sign-off if it makes the note less natural.

Display the options as selectable cards. Let the user:
- Select one option.
- Ask for another set of options.
- Edit the selected message.
- Go back and refine their original intention.

Do not charge tokens for client-side message suggestions in the initial MVP unless explicitly configured as a future monetization option. The token charge applies to image generation.

#### Stage 3 — Render and share

Once the user confirms the selected message:
- Show the token cost before generation.
- Show available token balance.
- Disable generation if the balance is insufficient and provide a clear purchase/top-up path.
- Call a protected Firebase Function to generate the final image.
- Show a clear progress state and handle retryable failures.
- Do not deduct tokens multiple times for duplicate requests.

Desktop:
- Two-column layout.
- Left column: selected message, edit/back controls, token cost, generate/regenerate action.
- Right column: large rendered note preview.
- Download action opens a modal with image preview and download controls.
- Include a clear PNG download action.

Mobile:
- Single-column layout.
- Preview should be prominent.
- Use the Web Share API when available and supported.
- Share the generated image as a `File` using `navigator.share({ files: [...] })` when supported.
- Check `navigator.canShare({ files: [...] })` before attempting file sharing.
- If file sharing is unsupported, fall back to downloading the image and offer copy/share-link options where appropriate.
- Do not assume the Web Share API is available on desktop browsers.
- Handle user cancellation gracefully; cancellation is not an application error.

Include a “Create another note” action.

---

## 5. Gemini message generation design

Create a dedicated AI module. Do not put prompts or model calls inside page components.

Suggested structure:
- `src/features/message-generation/services/geminiMessageService.ts`
- `src/features/message-generation/prompts/messageGenerationPrompt.ts`
- `src/features/message-generation/schemas/messageOptionsSchema.ts`
- `src/features/message-generation/types/message.ts`

Centralize:
- Model selection
- Temperature
- Output token limits
- Retry behavior
- Prompt version
- Output schema

Use structured output/JSON mode where supported, and validate all model output with Zod before displaying it.

The prompt should include these instructions:

“You are helping a sender express a sincere wish to another person. The sender's input is the source of truth. Preserve the intended meaning and any personal observation they supplied. Do not invent personal facts, shared memories, hardships, achievements, personality traits, or relationship context. Do not imply that the sender knows more about the recipient than they do. Write with emotional depth through precision and restraint, not through dramatic language. Produce concise, natural messages suitable for handwriting on a small square note. Avoid clichés and generic New Year filler. Return the requested number of distinct alternatives in the requested structured format.”

Add robust error handling for:
- Model unavailable
- Rate limit
- Invalid structured response
- Network interruption
- Empty or inappropriate model output

The UI should allow regeneration without losing the user's original input or selected theme.

---

## 6. Server-side image generation and composition

This is a critical architectural requirement.

**The server must produce the final image.** The browser must not call the privileged image-generation API directly.

Implement a Firebase Callable Function or authenticated HTTPS Function such as:

`generateNoteImage`

Input:
- `requestId` (client-generated UUID for idempotency)
- Recipient name / salutation if used
- Final approved message text
- Closing/sign-off
- Selected visual theme/template identifier
- Optional handwriting style identifier

Server responsibilities:
1. Verify Firebase Authentication.
2. Verify Firebase App Check where supported.
3. Validate and sanitize all input.
4. Enforce maximum message length and allowed template/style identifiers.
5. Check the user's token balance using server-side Firestore data.
6. Ensure the request has not already been processed.
7. Reserve or deduct the required tokens transactionally.
8. Generate or retrieve the visual paper-and-polished-wood background.
9. Render the exact message text over the paper using a server-side image composition pipeline.
10. Store the final image in Firebase Storage.
11. Save generation metadata in Firestore.
12. Return a short-lived or appropriately protected download URL and generation ID.

### Important: exact text fidelity

Do not ask an image model to draw the actual message text. Image models can misspell, duplicate, distort, or invent characters.

Instead:
- Use Gemini image generation on the server to create the paper-on-polished-wood background with a blank paper surface.
- Use a deterministic server-side composition library to render the exact text over the blank paper.
- Use a real handwriting font with a commercial-use license.
- Use SVG or a server-side canvas/image library to lay out the text.
- Wrap text based on measured font width and paper safe margins.
- Calculate font size dynamically within defined minimum and maximum limits.
- Maintain readable line spacing and paragraph spacing.
- Ensure the salutation, message, and sign-off fit without clipping.
- Never shrink text below a legibility threshold; if the message is too long, return a validation response asking the user to shorten it.
- Keep text rendering separate from background generation so the background can be reused and the exact text remains crisp.

Use a server-compatible image library such as Sharp for final compositing, with SVG overlays where appropriate. Confirm package compatibility with the Firebase Functions runtime.

### Background generation

Create a dedicated `noteBackgroundService` that:
- Calls the configured Gemini image model server-side.
- Requests a square, top-down or subtly angled composition.
- Produces a warm ivory textured paper sheet with sharp, clearly visible edges.
- Shows polished dark wood around all four sides.
- Uses warm, soft, cinematic lighting.
- Leaves the paper blank and unobstructed.
- Includes no hands, pens, candles, envelopes, stamps, flowers, or other props.
- Places the paper centrally with sufficient safe margins.

If image generation fails:
- Fall back to a locally stored, approved blank background template.
- Do not fail the whole generation if the fallback is available.
- Log the failure without exposing secrets or sensitive user content.

Create a background cache keyed by template/version so repeated requests do not unnecessarily regenerate the same visual background.

### Rendering output

- PNG, square (e.g. 1600 × 1600 or higher).
- sRGB color profile.
- Crisp dark ink.
- Proper safe margins.
- No watermark unless a configurable subtle product mark is explicitly enabled.
- Ensure the final image is suitable for WhatsApp sharing and saving.

### Token transaction safety

Do not permanently charge a user if image generation fails.

Use a safe reservation/commit/refund pattern:
- Create an idempotent generation record.
- Reserve tokens transactionally.
- Generate and upload the image.
- Commit the token deduction on success.
- Release/refund the reservation on terminal failure.
- Ensure retries cannot double-charge.
- Use Firestore transactions and a clearly defined generation status state machine.
- Include reconciliation handling for interrupted function executions.

Suggested generation statuses:
`pending`, `reserved`, `processing`, `completed`, `failed`, `refunded`.

---

## 7. Authentication, user profile, and token economy

Create a Firestore user profile on first sign-in.

Suggested user document:
`users/{uid}`

Fields:
- `uid`
- `displayName`
- `email`
- `photoURL`
- `createdAt`
- `updatedAt`
- `tokenBalance`
- `subscriptionStatus`
- `polarCustomerId`
- `activeProductId`
- `activeSubscriptionId`
- `tierId`

Do not allow clients to write token balances, subscription status, or Polar identifiers.

### Token ledger

Use an append-only ledger collection:

`users/{uid}/tokenTransactions/{transactionId}`

Fields:
- `type`: `purchase`, `reservation`, `generation_charge`, `refund`, `admin_adjustment`
- `amount`: signed integer
- `balanceAfter`
- `referenceId`
- `idempotencyKey`
- `createdAt`
- `metadata` (minimal, non-sensitive)

The ledger is the audit trail. Update the user's balance and create the ledger entry atomically.

Do not rely only on a mutable balance field without a ledger.

### Tier and product configuration

Do not hardcode pricing or token grants throughout the application.

Create centralized product/tier configuration. Polar products map to application entitlements.

Example configuration (values are placeholders to be finalized):
- Starter: one-time token pack
- Creator: monthly subscription with recurring token allowance
- Plus: larger monthly token allowance
- Studio: highest allowance

For each Polar product define:
- Polar product ID
- Internal tier ID
- Product type: one-time or subscription
- Token grant amount
- Grant cadence: once, monthly, or per billing period
- Display name
- Display price/currency (prefer authoritative Polar data where appropriate)
- Active/inactive status

The product-to-entitlement mapping must be controlled by the server.

### Polar checkout and webhooks

Implement:
- Server function to create a Polar checkout session.
- Webhook endpoint to receive Polar events.
- Verify webhook signatures using the official Polar verification method.
- Process events idempotently.
- Grant tokens only after a verified successful purchase/payment event.
- For subscriptions, handle activation, renewal, cancellation, expiration, and payment failure.
- Avoid granting the same purchase or billing period twice.
- Store processed webhook event IDs.
- Keep Polar access tokens and webhook secrets in Firebase Functions secrets.
- Never trust a client redirect/success page as proof of payment.

The client should display a purchase success state only after it observes the server-verified entitlement/token update.

### Token spending

Before image generation:
- Show token cost.
- Show current balance.
- Prevent generation if insufficient.
- Provide a route to purchase more tokens.

The server must independently validate and enforce the balance regardless of client UI.

---

## 8. Firestore data model

Use a documented, consistent data model. Suggested collections:

### `users/{uid}`
Profile and server-managed entitlement summary.

### `users/{uid}/tokenTransactions/{transactionId}`
Append-only token ledger.

### `users/{uid}/generations/{generationId}`
Fields:
- `requestId`
- `status`
- `themeId`
- `recipientName` (only if needed)
- `messageText`
- `templateId`
- `storagePath`
- `imageWidth`
- `imageHeight`
- `tokenCost`
- `createdAt`
- `completedAt`
- `failureCode` (safe code, not sensitive stack trace)

### `polarWebhookEvents/{eventId}`
Webhook idempotency and processing status.

### `polarPurchases/{purchaseId}`
Verified purchase and token grant metadata.

### `noteBackgrounds/{backgroundId}`
Cached template metadata and storage path.

Do not store unnecessary sensitive personal information. Provide a clear retention policy and allow users to delete their generated notes and account data, subject to legally required payment records.

---

## 9. Security and Firestore rules

Write restrictive Firestore and Storage rules.

Requirements:
- Users can read their own profile and generation records.
- Users cannot update their own token balance, tier, Polar identifiers, or payment state.
- Token ledger writes are server-only.
- Generation creation and status changes are server-controlled.
- Generated image access is limited to the owner or served through appropriately scoped download URLs.
- Validate content type and size for Storage uploads.
- Use Firebase App Check.
- Apply rate limits to expensive generation and checkout endpoints.
- Validate every callable function input with Zod or equivalent.
- Never expose secrets in frontend environment variables.
- Do not log full private message content unnecessarily.
- Add abuse protection and sensible per-user generation limits.

---

## 10. Suggested project structure

Use feature-based organization and separate domain logic from UI.

```text
a-note-you-deserve/
├── public/
│   ├── fonts/
│   ├── images/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   ├── providers/
│   │   │   ├── AuthProvider.tsx
│   │   │   ├── QueryProvider.tsx
│   │   │   └── AppProviders.tsx
│   │   └── layouts/
│   │       ├── PublicLayout.tsx
│   │       └── WorkspaceLayout.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── feedback/
│   │   └── layout/
│   ├── features/
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── schemas/
│   │   │   └── types/
│   │   ├── note-creation/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── pages/
│   │   │   ├── schemas/
│   │   │   ├── services/
│   │   │   └── types/
│   │   ├── message-generation/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── prompts/
│   │   │   ├── schemas/
│   │   │   ├── services/
│   │   │   └── types/
│   │   ├── note-rendering/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   ├── wallet/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   └── billing/
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── services/
│   │       └── types/
│   ├── lib/
│   │   ├── firebase/
│   │   │   ├── client.ts
│   │   │   ├── auth.ts
│   │   │   ├── firestore.ts
│   │   │   └── appCheck.ts
│   │   ├── ai/
│   │   │   └── firebaseAi.ts
│   │   ├── api/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── helpers/
│   │   ├── hooks/
│   │   ├── schemas/
│   │   └── utils/
│   ├── styles/
│   │   ├── globals.css
│   │   └── tokens.css
│   ├── types/
│   └── main.tsx
├── functions/
│   └── src/
│       ├── index.ts
│       ├── config/
│       ├── modules/
│       │   ├── image-generation/
│       │   │   ├── generateNoteImage.ts
│       │   │   ├── noteBackgroundService.ts
│       │   │   ├── noteCompositionService.ts
│       │   │   ├── textLayoutService.ts
│       │   │   └── schemas/
│       │   ├── billing/
│       │   │   ├── createCheckout.ts
│       │   │   ├── polarWebhook.ts
│       │   │   ├── polarService.ts
│       │   │   └── tokenGrantService.ts
│       │   ├── wallet/
│       │   │   ├── reserveTokens.ts
│       │   │   ├── commitTokens.ts
│       │   │   ├── refundTokens.ts
│       │   │   └── ledgerService.ts
│       │   └── users/
│       │       └── onUserCreated.ts
│       ├── shared/
│       │   ├── firebaseAdmin.ts
│       │   ├── errors/
│       │   ├── validation/
│       │   ├── logging/
│       │   └── utils/
│       └── types/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── FIRESTORE_SCHEMA.md
│   ├── BILLING_AND_TOKENS.md
│   ├── AI_PROMPTS.md
│   └── DEPLOYMENT.md
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
├── .env.example
├── package.json
└── README.md
```

You may adjust the structure if there is a clear architectural reason, but preserve feature boundaries and separation of concerns.

---

## 11. Componentization

Create small, composable components. Avoid giant page components.

Suggested reusable components:

### Public
- `HeroSection`
- `ExampleNotePreview`
- `HowItWorks`
- `ThemeShowcase`
- `PricingPreview`
- `SiteHeader`
- `SiteFooter`

### Creation workspace
- `CreationConversation`
- `CreationProgress`
- `RecipientNameStep`
- `IntentionInputStep`
- `ThemeSelector`
- `MessageOptions`
- `MessageOptionCard`
- `MessageEditor`
- `GenerationCostNotice`
- `TokenBalance`
- `GenerationProgress`
- `NotePreview`
- `NoteDownloadModal`
- `ShareNoteButton`
- `InsufficientTokensDialog`

### Account and billing
- `AuthDialog` or dedicated auth pages
- `AccountMenu`
- `WalletBalance`
- `TokenTransactionList`
- `TierCard`
- `PurchaseTokenDialog`
- `BillingStatus`

Keep components presentational where possible. Put side effects and business logic in hooks/services.

---

## 12. State management and DRY requirements

Use:
- React context for authentication and truly global app state.
- TanStack Query for remote data.
- Local component state or a focused creation-flow reducer for the draft workflow.
- Avoid adding Redux unless the implementation demonstrates a real need.

Create reusable helpers for:
- Currency formatting
- Date/time formatting
- Token balance formatting
- File naming
- Download handling
- Share API capability detection
- Message character/line estimation
- Safe error mapping
- Firestore timestamp conversion
- Idempotency key generation
- Environment configuration validation

Centralize:
- Theme definitions
- Model configuration
- Token costs
- Polar product mappings
- Image template IDs
- Handwriting style IDs
- Route paths
- Error codes

Do not duplicate business rules between frontend and backend. Backend remains authoritative for security-sensitive decisions.

---

## 13. Error handling and user feedback

Every async action must have:
- Loading state
- Success state where relevant
- Actionable error state
- Retry behavior when safe
- Protection against double submission

Provide clear messages for:
- Sign-in required
- Insufficient tokens
- Gemini generation failure
- Invalid AI response
- Image generation failure
- Payment checkout failure
- Payment still processing
- Share unsupported
- Download failure
- Network interruption

Use toast notifications for lightweight feedback and dialogs for decisions that require attention. Avoid alert boxes.

Never show raw server errors, stack traces, API keys, or internal provider messages to users.

---

## 14. Testing requirements

Write meaningful tests, not just placeholder test files.

### Unit tests
- Message output schema validation
- Prompt construction
- Text wrapping and line measurement
- Font-size fitting
- Image layout bounds
- Token grant calculations
- Token reservation/commit/refund logic
- Polar webhook signature and event handling
- Idempotency behavior
- Share capability helpers

### Integration tests
- Authenticated image-generation request
- Insufficient balance rejection
- Successful generation token deduction
- Failed generation token refund
- Duplicate request does not double-charge
- Verified Polar purchase grants tokens once
- Unverified/invalid webhook grants nothing

### E2E tests
- Visitor clicks Write a note and is prompted to authenticate.
- User signs in and completes the intention form.
- User selects a theme and generates message options.
- User selects and edits a message.
- User generates the image.
- User downloads the image on desktop.
- User shares or downloads the image on a supported mobile browser.
- User with insufficient tokens can navigate to checkout.

Use Firebase Emulator Suite for local integration tests where practical.

---

## 15. Developer experience and documentation

Provide:
- Clear README with setup and run instructions.
- `.env.example` containing variable names only, never secrets.
- Firebase project setup instructions.
- Gemini/Firebase AI Logic configuration instructions.
- Polar product and webhook setup instructions.
- Local emulator instructions.
- Deployment instructions.
- Firestore and Storage security rules.
- Explanation of the token reservation and refund lifecycle.
- Explanation of how to add a new theme, message style, product tier, or image template.

Add scripts for:
- `dev`
- `build`
- `preview`
- `lint`
- `typecheck`
- `test`
- `test:e2e`
- Firebase emulator development
- Functions build/deploy

Ensure the app passes linting, TypeScript checks, and production build.

---

## 16. Environment variables and secrets

Frontend configuration may include only public Firebase client configuration and public product identifiers.

Example frontend variables:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_APP_ID`
- `VITE_POLAR_ENVIRONMENT`
- `VITE_APP_URL`

Do not put Gemini privileged API keys, Polar access tokens, Polar webhook secrets, or service-account credentials in `VITE_` variables.

Use Firebase Functions secrets for:
- Server-side Gemini API key, if required by the chosen server integration.
- Polar access token.
- Polar webhook secret.
- Any other server-only credentials.

Prefer Firebase AI Logic's supported client setup for browser-side message generation and App Check protection. Verify current SDK support and document any configuration limitations rather than inventing APIs.

---

## 17. Implementation sequence

Build in deliberate, working increments. Do not attempt to generate every file in one unverified pass.

### Phase 1 — Foundation
- Scaffold Vite React TypeScript.
- Install and configure dependencies.
- Set up styling tokens and responsive shell.
- Set up Firebase client configuration.
- Add routing and providers.
- Create public landing page.

### Phase 2 — Authentication and profile
- Firebase Auth.
- Protected routes.
- User profile creation.
- Account menu and wallet summary.

### Phase 3 — Creation flow and Gemini
- Recipient/intention/theme steps.
- Gemini client service.
- Structured message generation.
- Selection and editing experience.

### Phase 4 — Note image pipeline
- Server-side callable function.
- Blank background generation and caching.
- Deterministic text composition.
- Firebase Storage upload.
- Desktop preview/download modal.
- Mobile Web Share API flow.

### Phase 5 — Token economy and Polar
- Token ledger.
- Reservation/commit/refund.
- Product/tier configuration.
- Polar checkout.
- Verified webhooks and idempotent token grants.
- Wallet and purchase UI.

### Phase 6 — Hardening
- Firestore/Storage rules.
- App Check.
- Rate limiting and abuse controls.
- Tests.
- Accessibility and responsive review.
- Documentation and deployment configuration.

At the end of each phase:
- Run typecheck, lint, tests, and build as appropriate.
- Fix issues before proceeding.
- Keep the app runnable.
- Summarize what was implemented and any credentials/configuration still required.

---

## 18. Acceptance criteria

The application is not complete until all of the following are true:

1. A visitor can understand the product and start creating a note.
2. An unauthenticated visitor is prompted to sign in without losing their intended flow.
3. An authenticated user can enter a recipient name, personal intention, and emotional theme.
4. Gemini returns 3–4 validated message options through the client-side Firebase AI Logic integration.
5. The user can select, edit, and confirm a message.
6. The UI displays the image-generation token cost and current balance.
7. The server independently validates identity, input, request idempotency, and token balance.
8. The server generates or retrieves a blank paper-on-polished-wood background.
9. The exact message is rendered deterministically with a legible handwriting font.
10. The finished image has a square composition, sharp paper edges, visible polished wood, and no distracting props.
11. The image is stored in Firebase Storage and associated with the user's generation record.
12. Tokens are charged exactly once on successful generation and refunded/released on terminal failure.
13. Mobile users can share the image with the Web Share API when supported, with a reliable fallback.
14. Desktop users can preview and download the image from a modal in the two-column layout.
15. Polar payments grant tokens only after verified server-side events.
16. Webhook retries and duplicate generation requests never grant or deduct tokens twice.
17. Users cannot manipulate their own balance, tier, or payment status.
18. The app is responsive, accessible, documented, and passes typecheck, lint, tests, and production build.
 
---

## 19. Important execution instructions for Antigravity

- First inspect the workspace and existing code before changing anything.
- If the workspace is empty, scaffold the application.
- Before implementation, create a concise `docs/ARCHITECTURE.md` describing the architecture and key data flows.
- Then implement the phases in order.
- Make reasonable product decisions without repeatedly asking for approval.
- Do not invent credentials, Firebase project IDs, Polar product IDs, prices, token grants, or deployed URLs. Use clearly named placeholders and document required setup.
- If a provider API or SDK has changed, verify its current official documentation before choosing an implementation. Do not fabricate SDK methods or webhook event names.
- Keep all secrets server-side.
- Do not use mock payment success in production code.
- Do not claim an integration is complete if it still requires credentials or dashboard configuration.
- Use realistic loading, empty, error, and success states.
- Keep the app visually polished throughout implementation, not just at the end.
- Prefer small files with clear responsibilities, but avoid needless abstraction.
- Use helpers for repeated logic and shared constants for repeated configuration.
- Comment only where the reasoning is non-obvious.
- Ensure every visible button has a real action.
- Deliver a working application, not just a design mockup.
