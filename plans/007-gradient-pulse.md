# 007 — Pulse the composer outline when a starter fills the draft

- **Status**: DONE
- **Commit**: 2c09583 (plus the local unified-create changes, including untracked files)
- **Severity**: LOW
- **Category**: Missed opportunities / Feedback
- **Estimated scope**: 5 files, one shared CSS effect, two trigger markers, one owner and focused tests

## Problem

The start page offers occasional, explicit actions below the field. The user
looks at the card, but the draft changes above it. Focus alone looks just like
a regular click in the field. Keep the existing synchronous fill and focus:

```jsx
// src/components/chat/ChatWorkspace.jsx:244
hasDraft={Boolean(chat.draft.trim())} onSuggest={(text) => { chat.setDraft(text); composerRef.current?.focus(); }}>
// src/components/create/PptMasterStudio.jsx:170
onSuggest={(text) => { setDraft(text); textarea.current?.focus(); }} />}>
// src/components/video/VideoWorkspace.jsx:1310
hasDraft={Boolean(brief.trim())} onSuggest={(text) => { setBrief(text); briefRef.current?.focus(); }}>
```

Both `src/components/create/CreatePromptExamples.jsx:59` (image and video)
and `src/components/create/DeckChatThread.jsx:23` (deck) run
`onClick={() => onSuggest(prompt)}`. `src/components/create/CreateStartShell.jsx:18-19`
owns the common placement:

```jsx
{children}
{explore && <div className="mt-8">{explore}</div>}
```

## Target

Only an enabled suggestion activated by mouse, pen or touch gives the active
composer one nonblocking, stationary 2px outline pulse. Its 90deg gradient uses
`hsl(var(--brand-primary))`, `hsl(var(--brand-secondary))` and
`hsl(var(--brand-accent))`. Animate only opacity: 0 at 0%, 0.65 at 40%, 0 at
100%, no delay, once over `var(--motion-enter)` (250ms), ease-out
`cubic-bezier(0.23, 1, 0.32, 1)` per segment. Under
`@media (prefers-reduced-motion: reduce)` use `var(--dur-micro)` (120ms)
and peak 0.3 instead. Keep the native focus treatment before, during and after.

## Repo conventions to follow

- React with Tailwind and shadcn: the composer already uses a relative
  `[data-slot="input-group"]` (`src/components/ui/input-group.jsx:16-20`).
  No wrapper around `children`: it can also contain alerts. Use the same
  non-interactive overlay principle as `src/components/create/ScriptEditor.jsx:314-321`.
- Reuse the light/dark brand and duration tokens from `src/index.css:324-333,385-389`
  and `tokens.css:54`. `--motion-enter` collapses under reduced motion; override
  the pulse duration explicitly. Keep the specified curve local, not a change
  to the app-wide `--ease-out` (`tokens.css:51`).

## Steps

1. In `CreatePromptExamples.jsx` and `DeckChatThread.jsx` in `src/components/create`,
   mark only the two existing starter button definitions with `data-prompt-suggestion`.
   Leave disabled checks, labels, focus and `onSuggest(prompt)` unchanged.
2. In `src/components/create/CreateStartShell.jsx`, handle bubbling clicks on the
   existing explore container. Require `event.detail > 0` and
   `event.target.closest("button[data-prompt-suggestion]:enabled")`. Store a
   local pulse flag and set `data-suggestion-pulse` on the owning section only
   while pulsing. Clear it on the matching `animationend` (`event.animationName`
   equals `suggestion-pulse`) and when `layout.active` becomes false; hidden
   modes stay mounted. Avoid queuing effects, delays, DOM-wide lookups and
   changing any React key. Draft protection prevents consecutive clicks.
3. In `src/index.css`, scope `[data-suggestion-pulse] [data-slot="input-group"]::after`
   to that lifetime. Use empty content, absolute inset -2px, inherited radius,
   `pointer-events: none`, 2px padding and a two-layer opaque mask (content-box
   and border-box, `mask-composite: exclude`) to keep the center transparent.
   Apply the gradient and `@keyframes suggestion-pulse` from Target. The
   pseudo-element must not affect layout or cover text, even with attachments.
4. Extend `src/components/create/__tests__/PptMasterStudio.test.jsx:63` to
   distinguish a pointer click from keyboard activation of a real suggestion.
   Check draft, focus, no submit and absence of pulse on keyboard. Keep existing
   cleanup. Cover the shared image/video marker with the browser check below.

## Boundaries

- No effect for typing, paste, focus, Enter/Space, assistive clicks with zero
  detail, recent assets, restored drafts, switching modes, or disabled buttons.
  Do not alter the history sidebar, icons, send logic, quick creation, shared
  UI primitives or global theme. No dependencies, polling, timeouts or loops.
- Work from the actual local unified-create snapshot, not a clean checkout of
  the stamped commit. Stop and report drift rather than replacing local edits.

## Verification

- **Mechanical**: run `corepack pnpm exec eslint src\components\create\CreateStartShell.jsx src\components\create\CreatePromptExamples.jsx src\components\create\DeckChatThread.jsx src\components\create\__tests__\PptMasterStudio.test.jsx`
  and `corepack pnpm exec vitest run src\components\create\__tests__\PptMasterStudio.test.jsx src\components\chat\__tests__\ChatStartView.test.jsx src\components\video\__tests__\VideoWorkspace.test.jsx`. Expect no errors or failures.
- **Feel check**: In the local preview with isolated empty-history mocks,
  click/tap a starter for each mode at 1440px and 390px. At 10% playback or
  scrubbed to 40%, check a blue-to-cyan ring only, no fill or geometry change.
  Check light and dark, normal and reduced motion. After it ends, clear and
  repeat; switch modes during feedback and return. No stale flash. Enter/Space
  still fills and focuses; typing or clicking the field alone does not pulse.
- **Done when**: all three modes have one pulse per eligible selection, none
  for keyboard or ordinary input, and no unintended writes or focus loss.
