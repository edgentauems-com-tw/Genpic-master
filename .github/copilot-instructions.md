# Copilot Instructions — Pixora 智繪

## Hard requirements

These rules are mandatory for every change:

- **Do not preserve backward compatibility.** Remove obsolete code and paths. Do not add compatibility wrappers, behavior fallbacks, or data migrations whose only purpose is preserving obsolete behavior.
- **Choose the simplest complete implementation.** Avoid speculative abstractions, configuration, and indirection.
- **Grow the system in layers.** Start with the smallest version that works end to end; add capabilities only on top of a working product.
- **Keep concerns separated.** Components, hooks, services, API handlers, and shared infrastructure must retain clear responsibilities.
- **Prefer established libraries and existing dependencies.** Check current documentation and types before adding packages or reimplementing common functionality.
- **Make long-term architectural decisions.** Do not introduce temporary stopgaps intended to be replaced later.
- **Make breaking changes completely.** Update all callers, tests, documentation, and contracts in the same change; remove the replaced implementation.
- **Do not hide failures.** Surface errors through existing UI or API patterns; do not add silent catches or success-shaped fallbacks.
- Treat current source code and this file as authoritative. `openwiki/` is the generated record of how the system currently behaves; do not duplicate it in `docs/`. `docs/` holds only what cannot be derived from the repository: external portal setup (Azure, Entra ID), deployment secrets placement, product vision and roadmap, point-in-time audits, and proposals for unimplemented features.

## Repository investigation workflow

Use this sequence when working on repository changes:

1. Use relevant OpenWiki pages for quick orientation and to locate the likely files and subsystems.
2. Confirm the current behavior, contracts, and edge cases in source code and tests.
3. Implement the change only after that source and test confirmation.

## Commands

```powershell
# Frontend
corepack pnpm@10.33.2 install
corepack pnpm build
corepack pnpm lint
corepack pnpm exec vitest run
corepack pnpm exec vitest run <test-file>
corepack pnpm dev

# Backend
npm ci --prefix api
npm --prefix api start
node --check api/<function>/index.js
```

The frontend uses the repository-pinned pnpm version. The `api/` package uses npm and its own `package-lock.json`.

## Architecture

- `src/main.jsx`: initializes MSAL, handles redirect responses, restores the active account, then renders React.
- `src/App.jsx`: owns routing and protected routes.
- `src/InfographicGenerator.jsx`: owns the creation workspace, active tabs, and responsive application navigation.
- `src/components/`: feature UI grouped by `create`, `admin`, `auth`, `history`, `settings`, `styles`, and `templates`.
- `src/components/ui/`: shadcn/ui adapters; modify only when the shared primitive itself must change.
- `src/hooks/`: feature state and asynchronous workflows.
- `src/services/`: API, authentication, storage, and provider clients.
- `api/server.js`: Express entry point and canonical API route registration.
- `api/<endpoint>/index.js`: endpoint handlers.
- `api/_shared/`: authentication, identity, database, model policy, image jobs, HTTP, storage, and provider helpers.
- `db/migrations/`: ordered PostgreSQL schema changes required by the current product.

Azure Static Web Apps serves `dist/`. The linked App Service runs `api/server.js`, receives `/api/*`, and starts the image-job worker. The `main` workflow deploys both surfaces.

## Authentication

- The application supports Microsoft Entra ID through MSAL and Google OAuth.
- MSAL MUST initialize and process redirect responses before React renders.
- MSAL cache remains in `localStorage`; restore the active account after reload.
- Microsoft token acquisition MUST try silent renewal first. On HTTP 401, force one silent refresh and retry once.
- Interaction-required MSAL errors MUST use redirect re-authentication. Do not add popup fallback.
- `api/_shared/auth.js` returns `{ displayName, email }`; identity resolution MUST prefer `user.displayName || user.name || email`.
- `getOrCreateUser` MUST update `display_name` on every login.

## Image generation

- Tenant policy in `api/_shared/modelPolicy.js` controls the model: `defaultModel` for generate jobs and `defaultEditModel` for edit jobs (refine, precise edit, transforms); both must be in `allowedModels`. Do not add a client-side model selector.
- Image deployments are tenant-managed in `api/_shared/imageModels.js`. Azure OpenAI Images v1 is the supported protocol; do not hardcode an image-model name whitelist or restore global `GPT_IMAGE_*` runtime configuration.
- API keys use `secretCrypto.js`; management responses expose `hasApiKey` only, and `/api/me` exposes only public image-model metadata.
- Image quality is validated against the selected model's capabilities. Only an omitted quality may use its configured default; explicit invalid values must fail.
- Generation, reference-image generation, and transforms return HTTP `202` with a `jobId`; the frontend polls through `aiService.waitForImageJob()`.
- Image history requires an owned succeeded job; persist that job's model, not the current policy or a browser-provided model.
- Precise edit (精確編輯) sends a brush mask as an owned `image` upload (PNG, painted area transparent) via `maskUploadId`. It is refine-only: `image-transform` accepts it only with `mode: "refine"`, and a chat turn with a mask requires `sourceJobId`, cannot carry an attachment, and limits the agent to `refine_image`. The worker resizes the mask to the source size. Masks guide the model; UI copy must not promise untouched pixels outside the area.
- If the image-job contract changes, update the worker, endpoint, polling client, tests, and UI together. Current states are `queued`, `processing`, `succeeded`, and `failed`.

## Conversation agents

- Image, deck, and video agents behave the same way: remember earlier messages, search the web when a request needs facts, ask one question before producing anything when key information is missing, and show steps, searches, and the reasoning summary while they run.
- Image chat streams over SSE. Its `Content-Type` MUST be exactly `text/event-stream`; Azure Static Web Apps buffers the whole reply when a charset is added. Deck and video turns outlast the 45-second request limit, so they run as jobs that save progress through `api/_shared/jobProgress.js` and are polled.
- Web research for queued turns goes through `api/_shared/agentResearch.js`. Render progress with `ExecutionHistory`, `Reasoning`, and `jobSteps()` in `src/components/chat/`; do not build a separate progress UI per mode.
- A storyboard question returns `{ question, request }` instead of a storyboard, and the next message continues that request. Direct generation, script imports, and edits scoped to `shotIds` never ask.

## Environment variables

- `VITE_*` variables are injected at build time. Changing one requires a new CI/CD deployment.
- Frontend variables MUST be declared in `src/config.js` and added to the workflow `env` block.
- Backend-only variables belong in App Service settings, not `VITE_*`.
- Image model endpoints and encrypted keys belong in the tenant catalog; keep `SECRET_ENCRYPTION_KEY` in App Service settings. Do not hardcode provider endpoints or credentials in components.

## UI conventions

- Use `cn()` from `src/lib/utils.js` for conditional Tailwind classes.
- Use existing CSS color variables and shadcn/ui primitives.
- Quick creation uses the 60/40 layout (`lg:col-span-3` controls, `lg:col-span-2` preview). In `UnifiedCreate`, image, deck, and video share a centered composer and single-column conversation. Only an active or existing result opens the desktop 400px conversation + fluid dotted canvas (`lg:grid-cols-[400px_minmax(0,1fr)]`).
- `UnifiedCreate` owns the cross-mode history sidebar. Dock it only in the single-column layout; with an open canvas, use a non-modal desktop overlay. On phones use the history-backed drawer and the shared app header actions. Mode switches retain each workspace's draft and work.
- Do not use fixed-width panels for full-page layouts.
- Web and phone are separate layouts split at `lg` (1024px, `MOBILE_LAYOUT_QUERY` in `src/hooks/useMediaQuery.js`):
  - `lg` and above: web layout with full header tabs and the inline result preview. Do not add tablet-only variants.
  - Below `lg`: phone layout with bottom navigation, the compact generate bar, and the full-screen result view.
- Navigation labels MUST remain on one line. Shrinkable flex children use `min-w-0` and `truncate`.
- Interactive controls MUST use semantic elements, visible `focus-visible` states, and accessible labels for icon-only actions.
- `StylePalette` and `PromptTemplates` are controlled components.
- `STYLE_DIMENSIONS` is defined only in `src/components/create/styleDimensions.js`.

### UI icons

- **Phosphor only.** Import named, semantic icons from `@/components/icons`, including in shadcn/ui adapters. Only `src/components/icons/index.jsx` may import individual modules such as `@phosphor-icons/react/dist/csr/PencilLine`. Do not add other libraries or inline UI icons. Brand marks, illustrations, and data graphics are separate.
- **Regular** is the default. For navigation, modes, tools, and bookmarks, pass `selected` from the same state as the control to switch to **Fill**. A bookmark is filled only after a successful save. Quick creation uses `Lightning`; precise editing uses `PaintBrush` and `SelectionInverse`.
- **Duotone** identifies AI-assisted actions. Register a distinct semantic export with `icon(Glyph, "duotone")`: `PencilLine` for text optimization, `HeadCircuit` for automatic selection, `Image`, `Presentation`, and `FilmSlate` for generation. Keep mode icons separate from generation actions. Do not use wands, sparkles, stars, or tiny AI lettering as generic AI markers; reserve stars for featured content.
- Keep Phosphor's native viewBox and `currentColor`. Use `icon-*` or `size-*` utilities, not CSS fill or stroke overrides. Hide decorative icons from assistive technology and give icon-only controls accessible names. ESLint enforces import boundaries; extend the icon policy tests for new behavior.

## Backend and database safety

- Shared backend logic belongs in `api/_shared/`; do not duplicate it across handlers.
- API handlers MUST reuse existing authentication, rate-limit, URL-validation, HTTP-response, and database helpers.
- SQL MUST remain parameterized.
- After changing an API handler, run `node --check` and verify every `$N` placeholder matches the parameter array.
- Product-required schema changes use the next numbered file in `db/migrations/`. Do not create migrations solely to preserve obsolete behavior or data shapes.
- CI applies pending migrations (tracked in `schema_migrations`) before deploying the API, so a migration must work with the currently deployed API. Never edit an applied migration file.
- Never commit or log secrets, credentials, tokens, or connection strings.

## Validation and Git

- Run the smallest relevant lint and test commands for changed behavior.
- Run `corepack pnpm build` before every push.
- Do not reset, checkout, or revert unrelated user changes.
- Do not amend commits unless explicitly requested.
- When a task includes a commit, push it immediately to `origin main`.

## OpenWiki

The `openwiki/` directory is the generated knowledge base for this repository. The scheduled OpenWiki workflow refreshes it; do not run `openwiki --update` as part of a change. Do not manually edit generated files under `openwiki/` unless explicitly requested. Treat source code and tests as authoritative.
