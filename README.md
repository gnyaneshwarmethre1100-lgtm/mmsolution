# MM Solution development report

## Scope and baseline

Development branch `dev/mm-storefront` starts at `68c3423`. The project uses Vite, React, TypeScript, Tailwind, Zustand, Firebase Auth, a named Firestore database, Cloud Functions, local storage and IndexedDB. Vercel reported the existing production deployment ready on Node 24 and returned HTTP 200 for the home page. The inspection covered the repository structure, the main UI and business flows, checked-in rules, build outputs, Firebase configuration, notification triggers, and Vercel project metadata and environment variable names. Live database contents, deployed rules and private logs were not inspected. No production changes were made.

## Findings and changes

| Finding | Branch change | Remaining risk |
|---|---|---|
| Public read and write grants across Firestore, including a catch-all match | Restrictive rules, verified account ownership and server-issued admin claims. New orders go through a callable transaction. | Existing deployed permissions are unknown. Validate both configured databases before rollout. |
| Client session trusted browser data, password collection, password display and client-side admin passwords | Google sign-in through Firebase, ID token observer and reauthentication for gallery deletion. Removed credential collection and tracker. | Legacy records and previously installed clients require incident response. |
| Telegram token in source, public Vite variables, client notification calls, open Express relays and sensitive log data | Removed relays and browser sends. Existing notification triggers use server environment variables. Reduced Firestore log details. | Revoke exposed credentials. Old Git history and deployments can still contain the originals. Check notification settings and recipients. |
| Public transaction PDF and bundled statement records | Original PDF moved outside public assets. All 639 statement records preserved under functions and returned by an admin-only callable. | Git permissions and historical deployment access still matter. |
| Successful order UI could appear before a remote write succeeded, totals came from browser state and IDs could collide | Stable UUID per checkout, authenticated owner, server pricing, idempotent retry, inventory ledger, stock checks and transactional writes. Offline drafts require reconnection for confirmation. | Validate against staging accounts and reconcile older local-only orders before retiring the old client. |
| Server bundle and source map emitted into static output, duplicate service worker registration, SPA routing and external shortener mismatch | Vite-only static build, same-origin service worker, clean routes with legacy hash handling, canonical and social tags, sitemap, direct share links. | Verify real deployment redirects, social previews and search indexing. |
| No existing automated test script and dependency audit findings | Node tests, browser smoke tests, updated dependencies and lockfiles. | Run emulator, signed-in browser, cross-browser and payment tests before launch. |

## Implemented scope

- Responsive storefront, generated concept artwork identified on the page, interactive Three.js concept viewer, motion with reduced-motion handling, size and cap previews, zoom, drag and keyboard rotation.
- Search, price ceiling, category filter, side-by-side comparison, size sorting, wishlist, cart, product detail pages and admin-curated collections. Existing 500 ml and 1 L boxes only. No fictional listings or ratings. Catalog images use labeled placeholders until uploads are available.
- Each size uses a separate branding and delivery flow. Existing pricing is 12 bottles per box, with the order total equal to ₹100 times boxes less ₹0.01. Cash on delivery only.
- Profile editing, authenticated support messages, order status and tracking reference, numeric ratings for delivered orders placed via the new function. Admin product editing includes descriptions, categories, stock, photos, availability and merchandising flags. Existing order, customer, billing, gallery and PDF workflows retained in source.
- Firestore paths include products by size, baskets by UID, users by verified email for legacy compatibility, orders and inventory records by order ID, and reviews by order ID. Private rate limit documents use UID. Contact messages and audit records are server-created. Current queries use single-field indexes. Configured stock is decremented on checkout. Missing stock preserves the legacy made-to-order behavior. Set real quantities before enforcing finite inventory.

## Verification and rollout

1. Install using `npm ci` and `npm ci --prefix functions`. Run `npm run lint`, `npm test`, `npm run build --prefix functions`, `npm run build`, `npm audit` and `npm audit --prefix functions`. The backend targets Node 22. Cloud workspace tests used Node 24.
2. Start `npm run preview -- --port 4173` and run `npm run test:browser`. Set CHROME_PATH if Chromium is outside /usr/bin/chromium. This test blocks third-party traffic and service workers. It covers public pages, redirects and browser state. Transaction tests use an in-memory substitute. Neither suite establishes deployed Firebase behavior.
3. Revoke the exposed Telegram token, remove client-prefixed bot configuration, investigate legacy auth records, logs, browser caches, Git history and public statement access. Preserve evidence securely. Review disclosure obligations and arrange password resets for affected users. No historical records were purged here.
4. Use an isolated Firebase staging project. Replace the client project binding and named database references for staging. Enable Google authentication, authorize the preview domain and assign the admin custom claim only via a trusted Admin SDK process after verifying the operator. Existing local passwords and email allowlists confer no authority. Confirm legacy email ownership and check existing blocked-user records.
5. Validate Firestore and Storage rules in emulators. Check guest, customer, other-account, blocked, unverified and admin access. Exercise catalog upload restrictions, checkout retries, concurrent low-stock orders, messages, status changes, ratings, statement retrieval and the two notification triggers. Verify the bucket and named database exist. The emulator JAR download returned HTTP 403 here.
6. Configure server-only notification variables in Cloud Functions using the names in .env.example. Vercel variables do not automatically transfer to Firebase. Use test recipients and confirm provider delivery before activation. Review the configured admin phone and email destinations. Configure backups and test rollback before any live migration.
7. Coordinate rules, functions and client release. A frontend-only promotion cannot support the new checkout or private billing reads. Check old PWA clients and cached releases. Use Vercel Vite, Node 24, npm run build and dist. Verify the preview before promotion. Do not restore permissive rules as a rollback strategy.

## Further work before production

- Obtain approved product photos, exact model specifications and brand sign-off. The hero uses concept art with scroll movement. The rotatable model opens on demand. It is a procedural approximation, without a verified production GLB or video-quality fluid simulation.
- Expand beyond current sizes, add flexible pricing, discounts, coupons, combined multi-size checkout, full product lifecycle, model and avatar upload UI, detailed analytics, written review moderation, cancellation and refund handling. Tracking currently uses a manually entered reference.
- Review all policy copy, product claims, sample designs, localization, shared-device data retention and accessibility. Test Safari, Firefox, real phones, reduced motion, keyboard-only use and PWA upgrades. Optimize the main and viewer chunks and measure Core Web Vitals.
- No online gateway is active. For Indian gateway integration, create orders server-side from authoritative totals, keep provider keys server-side, verify signed responses and raw webhooks, deduplicate event IDs, reconcile settlement before marking paid, and test refunds in sandbox.
