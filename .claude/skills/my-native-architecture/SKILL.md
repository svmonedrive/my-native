---
name: my-native-architecture
description: How the my-native Angular workspace works - host apps (club/tenant sites), shared and private service apps, the a-common-lib library, ports, the create-app script, build-pages/deploy to GitHub Pages, and project conventions. Load before creating, moving, renaming, building, deploying or restructuring any app in this repo, or when the user asks how something in the workspace works.
---

# my-native architecture (keep this file up to date)

This skill lives in the repo (`.claude/skills/my-native-architecture/`) so it travels with the project and does not depend on any machine. **Whenever you change the structure, a convention, a port, a script or a workflow described here, update this file in the same change.**

Stack: Angular 22 workspace (`my-native`), standalone components, SCSS, Vitest, npm, Firebase (auth/firestore), Cloudinary (images). Remote: `github.com/svmonedrive/my-native`, branch `main`, deployed to GitHub Pages.

## 1. The big picture

| Kind | Folder | What it is |
|---|---|---|
| Library | `projects/a-common-lib` | Reusable components/services/directives. Imported everywhere as `a-common-lib` (a `tsconfig.json` path alias to `projects/a-common-lib/src/public-api.ts`; consumed from source, not from a built package). |
| Host app | `projects/host-app/<name>-app` | A **tenant / club** website (one per club house, each in a different location). Own theme, layout, texts, events, map. Shows the service apps as links/cards. |
| Service app | `projects/service-app/<name>-app` | A product (trendhub, matrimony, ...). Shown inside host apps. End user clicks it in a host and is redirected to it. |
| Admin | `projects/admin-portal` | Separate app where an admin does CRUD. Not a host, not a service; has no start script (`ng serve admin-portal`). |

Flow: customer asks for a new club -> a new **host app** is generated with their theme/layout/content. The **service apps** are available in every host (shared) unless the tenant owner asks to hide some (`exclude` in the host's `app-catalog.ts`).

Everything is a standalone Angular `application` project in `angular.json` (builder `@angular/build:application`, dev-server `@angular/build:dev-server`). Project name = folder name (`kakdwip-app`, `trendhub-app`, `khata-book-app`, ...).

## 2. a-common-lib (what is shared)

`src/lib/`: `auth` (AuthService, `authGuard()`, `LoginComponent`; `AuthService.ensureSignedIn()` = reuse the browser's session or sign in anonymously, for apps without a login screen; needs the Anonymous provider on in the Firebase project), `firestore`, `cloudinary` (`provideCloudinary`), `i18n` (I18nService, `provideI18n`, `TranslatePipe` = `t`, `common-messages.ts`), `theme` (ThemeService, `provideTheme`, palettes), `preferences` (language/theme switcher), `shell` (`AppShellComponent`, used by every service app), `service-catalog` (`SERVICE_APPS`, `resolveServiceApps`, `serviceAppUrl`), `accordion` (`lib-accordion`, `[(expanded)]`), `event-broadcast` (`EventBroadcastService`: app-wide event bus, `next({ type, payload })` to send, `on<T>(type)` to listen; not replayed), `toaster` (`lib-toaster` placed once in the app component, `show(ToastMessage)`; `toast(kind, text, duration?)` builds a `TOAST_EVENT` for the bus; kinds success/error/warning/info, default 4s, errors 8s, `duration: 0` = until closed). Pattern: services/components `broadcast.next(toast('error', ...))`, the app component subscribes `on(TOAST_EVENT)` and calls `toaster.show()`. `confirm-dialog` (`ConfirmDialogService.confirm({ title, message, confirmText?, cancelText?, danger? }): Promise<boolean>` - use instead of `window.confirm()` before anything that cannot be undone; CDK dialog with title + X header (drag handle), focus starts on Cancel, red confirm button when `danger`; an app adds its own panel class with `provideConfirmDialog({ panelClass })`, the admin app passes `app-dialog-panel`). `progress-bar` (`lib-progress-bar [active] [label]`: thin indeterminate bar, absolutely positioned on the bottom edge of its nearest positioned ancestor, no layout space; on a table put it in the first `th` and make the header row `tr[cdk-header-row]` (not `th`, not `thead`) `position: sticky` so it runs along the header's bottom border; CDK table creates `<thead>` in its own template, so scoped component styles never reach it and the bar would anchor to the page), `tabs` (`lib-tabs` + `lib-tab` children; `variant="tabs" | "stepper"`, `[(selectedIndex)]`, `[linear]` stepper only moves forward past `[completed]` steps; `next()`/`previous()`/`isFirst()`/`canGoNext()` via a template ref; hidden tabs keep their content alive; `[fill]="true"` = full parent height, fixed tab bar, scrolling body (a flex column: a child that should fit exactly, e.g. a page with its own scrolling table and sticky header, sets `flex: 1; min-height: 0`) - pair it with `<lib-app-shell [fill]="true">`, which stops the shell's own scrolling and gives its child the full height), `site/*` (landing-page blocks: site-header, hero, services-section, event-timeline, map-section, contact-form, card-grid, cta-banner, ...). `provideFirebase(config)` comes from the auth/firebase part.

Rule: the library holds only what **every** app needs. `common-messages.ts` keeps `common.*` and `auth.*` plus the texts of the 4 shared services (`service.<slug>.name/description`). App-specific texts belong in the app (`provideI18n(APP_MESSAGES)`), never in the library.

Shared state between apps (same origin on GitHub Pages) via localStorage keys: `my-native.lang`, `my-native.mode`, `my-native.palette`. So a service app opened from a host keeps the host's language, light/dark mode and **club palette**: `provideTheme()` with no argument reuses the stored club palette; hosts pass their own palette.

## 3. Host apps

Examples: `kakdwip-app` (port 7201, template for new hosts), `namkhana-app` (7202). Files under `src/app/`:
- `app.component.*` landing page built from lib `site/*` blocks; `app.config.ts` (`provideI18n(APP_MESSAGES)`, `provideTheme(<CLUB>_THEME)`, `provideServiceWorker` enabled only in production).
- `app.theme.ts` (club palette, light+dark, generated from the name by the create script), `app.i18n.ts` (all page texts, en/bn/hi), `app.content.ts` (events, map position, contact email, hero video - mostly PLACEHOLDERS), `app-catalog.ts` (`HostCatalogConfig`: `exclude: ['<service path>']`), `app.routes.ts` (empty).
- `public/` (favicon, `manifest.webmanifest`, `icons/*`), root `ngsw-config.json` (PWA service worker, production only).
- `ngsw-config.json` `navigationUrls` lists `"!/<service>/**"` for every service so the host's service worker does not answer navigations to a service folder with the host's index.html.

Services are listed with `resolveServiceApps(<HOST>_CATALOG)` -> `<lib-services-section [services]="apps">`. Link target = `serviceAppUrl(app)`: dev `http://localhost:<devPort>/`, production relative `<path>/` (works under any host path).

## 4. Service apps (shared)

`trendhub` 6201 (template for new services), `matrimony` 6202 (most complete: users, profiles, photo gallery with Cloudinary, guards), `landhub` 6203, `doctors` 6204. Registered in `SERVICE_APPS` (`{ path, devPort }`) in `service-catalog.ts`; texts `service.<path>.name/description` in `common-messages.ts` (en, bn, hi).

A generated service app contains: `app.component.*` (uses `AppShellComponent [titleKey]="'service.<slug>.name'"` + router-outlet), `app.config.ts` (`provideFirebase(firebaseConfig)`, `provideI18n`, `provideTheme()`), `firebase.config.ts` (**empty, must be filled with the app's own Firebase web config** before login works), `app.routes.ts` (`login-page`, `home-page` guarded by `authGuard()`; everything else redirects to `home-page`), `pages/login-page`, `pages/home-page`.

## 5. Private groups: private host + its private services

A folder starting with `_` below `projects/service-app/` is a **group** of private services that belong to one private host. Currently:
- Host: `projects/host-app/_mannas-one-app` (project `mannas-one-app`, port **9200**, slug `mannas-one`). Minimal app, not a clone of kakdwip: no PWA, no i18n, no theme, no catalog. Page = hero + cards. Component files `app.ts/app.html/app.scss` (+ `app.content.ts`).
- Services (project name -> folder, port): `shree-maa-hardware-client-app` 9201, `shree-maa-hardware-manager-app` 9202, `shree-maa-hardware-admin-app` 9203 (all in `_mannas/shree-maa-hardware/`), `khata-book-app` 9204 (in `_mannas/`).
- Only the folder name has the `_`; project names, slugs and URLs do not (`/<repo>/mannas-one/khata-book/`).

How a private group differs from shared services:
- It is **not** in `SERVICE_APPS` and **not** in `common-messages.ts`; kakdwip/namkhana never see it and their `ngsw-config.json` has no entry.
- The host lists its own services in `app.content.ts`: `MANNAS_SERVICES` (`ServiceApp[]` with path + devPort) and `SERVICE_CARDS` (title, tag, emoji icon, accent colour, description, optional `backdrop` picture). Links use `serviceAppUrl()`. Unknown services still get a default card.
- Each private service holds its own title text in `src/app/app.i18n.ts` (`APP_MESSAGES`, key `service.<slug>.name`) passed to `provideI18n(APP_MESSAGES)`.
- Shree Maa Hardware cards have the Maa Kali picture (`public/images/maa-kali.png`, black line art, blurred, ~16% opacity, full card, `mix-blend-mode: multiply`; inverted + `screen` in dark mode). The picture has a "pngtree" watermark: tell the user to check the licence or swap the file.
- Dev ports for the group: host 9200, services 9201, 9202, ... (next free).
- `GROUPS` table at the top of `scripts/create-app.mjs` defines a group (`hostContent` file, `portBase`, `startScript`, `hostScript`). A new private group/host = new `GROUPS` entry + a host with the `// create-app:services` and `// create-app:cards` marker comments in its content file.
- Deeper tsconfig: a service in `_mannas/<x>/<app>` needs `extends` with the right number of `../` (the script fixes it; when moving folders by hand fix it).

## 5a. Shree Maa Hardware: Firebase and the order flow

Firebase project `shree-maa-hardware` (Spark / free plan, no billing card; the user chose this over FCM push + Cloud Functions, which would need Blaze). It holds 2 registered web apps, `client` and `manager`; they share auth users and the Firestore DB, only `appId` differs in their `firebase.config.ts` (filled). `shree-maa-hardware-admin-app` is NOT registered (its `firebase.config.ts` is still empty; it saves stock to Git).

- Auth providers (project-wide, not per app): **Anonymous** (customers) and **Google** (manager). Email/Password is off. Anonymous "auto clean-up" is off on purpose (avoids the Identity Platform upgrade; keeps the uid stable for a future "my orders").
- Authorized domains: defaults (`localhost`, `shree-maa-hardware.firebaseapp.com`, `shree-maa-hardware.web.app`) + `svmonedrive.github.io` (one entry covers every app under the repo).
- Firestore: database `(default)`, location asia-south1 (Mumbai), production mode. Collection `orders/{id}` = `OrderDoc` (`models/order/order-doc.ts`, same file in client and manager): `clientUid`, `customerName`, `customerPhone` (10 digits, 6-9 first), `items: {id, name, qty, unit: 'kg' | 'pcs'}[]` (id + English name from item-details.json; no price yet), `status: 'new' | 'seen' | 'done'`, `createdAt` (serverTimestamp).
- Rules (pasted in the console, no rules file in the repo): `orders` create if signed in, `clientUid == auth.uid` and `status == 'new'`; read if signed in and `sign_in_provider != 'anonymous'` (any Google account can read; the user accepted this, manager runs on 1 device). No update/delete yet: changing status from the manager needs a rule.
- Client app (9201): **mobile first**, **no login page**, no guards. 3 step pages (no home page): `select-item-page` (default route; item chips, a fixed full-width bottom button "{n} items selected, place order ›" appears once 1+ chip is picked) -> `order-place-page` (per picked item: amount number input + segmented Kg/Pcs switch, default kg; signal form bound straight to `CartService.lines` with `applyEach`: required, > 0, whole number for pcs; round × remove button on the left of each row (last one removed -> back to select-item-page); the template loops `@for (item of cart.lines(); ...)` + `@let line = f[i]` because looping `@for (line of f)` does NOT re-render when the array shrinks; submit button "Next: contact details ›") -> `contact-details-page` (name/mobile signal form with NO visible labels: placeholders "Enter your name" / "Enter 10 digits mobile number" + aria-label, bottom "Submit order" button, then a confirmation). Device storage: ONE localStorage key `shree_maa_hardware_space` = `{ contact: { name, mobile } }` via `LocalStoreService` (add new sections to its `LocalSpace` type, never new top-level keys; writes keep other sections; reads/writes in try/catch). The contact is saved only after a successful order and pre-fills the contact page. Client validation style (user choice, steps 2 and 3): an empty required field gets a red placeholder + red border (class `invalid`), no message; only wrong values (0, 5.5 pcs, bad mobile) get a short red line below. Steps 2 and 3 redirect to `select-item-page` when nothing is picked (e.g. after a reload). Shared `.bottom-bar` / `.bottom-action` / `.back-link` styles live in the client's global `src/styles.scss`. Selection lives in `CartService.lines` (`{id, qty, unit}[]`, in memory, shared by the 3 pages, so amounts survive Back). `OrdersService.submit(customer, items)` calls `auth.ensureSignedIn()` then `addDoc('orders')`. Use theme vars (`--color-primary`, `--color-on-primary`, `--color-surface`, `--color-border`, `--color-muted`, `--color-text`), tap targets >= 40px. Items: `ItemsService` fetches `https://raw.githubusercontent.com/svmonedrive/mannas-one-app-data/main/shree-maa-hardware/item-details.json` (public repo, no token, ~5 min GitHub cache; object keyed by id, written by the admin app's `ItemDetailsService` via the GitHub API) and the home page shows them as toggle chips (name only, `name_bn` when the language is bn); selected chips go into the order.
- Client is a **PWA** (installable from the phone's browser): `public/manifest.webmanifest` (relative `scope`/`start_url` `./`, theme `#2563eb`), `public/icons/` (192, 512, maskable 512, apple-touch 180, built from the shop logo `public/icons/logo.png` (206x222, Bengali "শ্রী মা হার্ডওয়্যার" + house/gear/wrench) centred on white with headless Edge; the logo's #fbfbfb background is snapped to pure white; the maskable one keeps the logo at 66% height for the safe zone; the 192 icon is also the tab favicon), PWA meta tags in `index.html`, `provideServiceWorker` (production only) in `app.config.ts`, `ngsw-config.json` at the app root (wired as `serviceWorker` in its production config in `angular.json`; `dataGroups` caches the raw item-details.json with `freshness`, 5s timeout, so the item list still opens offline). Safe under `mannas-one-app` because that host has no service worker. Sending an order still needs the network.
- Manager app (9202): Google login (`authGuard`), `OrdersService` keeps an `onSnapshot` on `orders` ordered by `createdAt` desc, limit 50, exposed as signals `orders` / `error`; home page shows cards with name, `tel:` link, time, status and the JSON. Orders sent while the app was closed show up on next open; there is no push while closed (that would be Option 2: FCM + Cloud Function, Blaze plan).

## 6. Ports and npm scripts

Series: shared services 62xx, shared hosts 72xx, private group `_mannas` 92xx. Each app has `start:service:<slug>` / `start:host:<slug>` (`ng serve <project> --port <n>`).
- `npm start` = the 4 shared services + kakdwip + namkhana (`concurrently`). Private apps are NOT in it.
- `npm run start:mannas` = mannas-one host + its 4 services.
- `npm run create:host:app`, `npm run create:service:app` (see 7), `npm run seed:matrimony[:clear]`, `build`, `watch`, `test`, `build:pages`, `deploy`.

## 7. Creating apps (`scripts/create-app.mjs`)

Never hand-create apps; run the script (it refuses to overwrite).
- Host: `npm run create:host:app -- <name> "Display Name"` -> clones `kakdwip-app` (renames, new generated palette, placeholder texts/address/map), registers in `angular.json`, `package.json` (`start:host:<name>`, rebuilds `start`), `tsconfig.json` references. Port = next free 72xx. Afterwards fill `app.i18n.ts`, `app.content.ts`, replace icons, set `exclude` in `app-catalog.ts` if needed.
- Shared service: `npm run create:service:app -- <name> "Display Name"` -> clones `trendhub-app`, adds login/home pages + Firebase set-up, registers in `angular.json`, `package.json`, `tsconfig.json`, `SERVICE_APPS` and `common-messages.ts` in the library, and `"!/<slug>/**"` in every host's `ngsw-config.json`. Port = next free 62xx.
- Private service: `... -- <name> "Display Name" --group=_mannas` (or `--group=_mannas/shree-maa-hardware`; without the flag it asks). Goes to `projects/service-app/<group>/<name>-app`, next free port in the group's range, added to the group's start script (`start:mannas`) and NOT to `start`, adds `app.i18n.ts` to the service, adds service + default card to the host's `app.content.ts`, does not touch `a-common-lib` or host ngsw files.
- `start` and `start:<group>` are regenerated by the script; a script belongs to a group when its `--port` is inside the group's range.
- After creating: run `npx ng build <project> --configuration development` to check.

## 8. Build, bundle, deploy

- Single app: `npx ng build <project>`; output `dist/<project>/` (ignored by git). Production budgets: initial 500kB warn / 1MB error; component styles 4kB warn / 8kB error. Hosts build with a service worker (`ngsw-config.json`) in production; `mannas-one-app` has none (but `shree-maa-hardware-client-app` has its own, see 5a). Testing a build with `--base-href /...` from Git Bash needs `MSYS_NO_PATHCONV=1`, or the path is rewritten to a Windows path.
- `npm run deploy` = `npm run build:pages` then `angular-cli-ghpages --dir=dist/pages --no-notfound` (pushes to the `gh-pages` branch of origin). It publishes; do not run it without the user's say-so.
- `scripts/build-pages.mjs` discovers apps from `angular.json` by folder (`projects/host-app/*` hosts, `projects/service-app/*` services). For every host it makes a production build with `--base-href /<repo>/<host-slug>/` into `dist/pages/<host-slug>/`, then a copy of each service **per host** with `--base-href /<repo>/<host-slug>/<service-slug>/` into `dist/pages/<host-slug>/<service-slug>/` (so relative links work). Slug = project name without `-app`. `<repo>` comes from `git remote get-url origin` (override `PAGES_REPO`). Writes `.nojekyll`. Build time = hosts x services.
- Deep links / reloads (GitHub Pages has no SPA fallback): the script writes a root `dist/pages/404.html` that picks the app whose base-href is the longest prefix of the path and redirects to `<base>?__route=<rest>#hash`, and injects a tiny script before `</head>` of every built `index.html` that restores the real URL with `history.replaceState` before Angular boots. `--no-notfound` in `deploy` only stops angular-cli-ghpages from making its own 404 (a copy of one index.html); keep it.
- Which services a host builds: a service in a `_group` folder is built only for hosts whose folder starts with `_group-` (`_mannas` -> `_mannas-one-app`), and such a host builds **only** its group's services; every other host builds the shared services.
- Live URLs: `https://svmonedrive.github.io/my-native/<host-slug>/` and `.../<host-slug>/<service-slug>/` (e.g. `/mannas-one/khata-book/`).

## 9. Conventions (from the user)

- Components: separate `.ts`, `.html`, `.scss` files; no inline `template`/`styles`.
- Forms: Angular signal forms (`@angular/forms/signals`: `form()`, `[formField]`, `[formRoot]`), not reactive/template-driven.
- New private/host-specific stuff stays in its own app; do not put app-specific texts or lists into `a-common-lib`.
- Commit/push only when the user asks. Commit messages end with the attribution line the harness gives.
- Window/shell notes: Windows 11; Git Bash and PowerShell. `python3` in Bash can hang here (use `node` for scripting). Git prints CRLF warnings; harmless. Edit files with LF/CRLF preserved (the script's `writeLike` does).

## 10. Known placeholders / open items

- New service apps: `firebase.config.ts` empty (filled for shree-maa-hardware client + manager, see 5a); description text "Placeholder service app."; private service cards use placeholder wording.
- Host texts (address, map position, events, contact email, hero video) are placeholders copied from kakdwip.
- `create-app.mjs` creates ungrouped services as shared (shown in every host) - correct for shared, wrong for private ones, hence `--group`.
