# PickLoop Agent Guide

Concise working agreements for AI agents modifying **轉個念 · PickLoop**.

## Context Pointers

- Domain terminology (use these exact names in code, tests, and copy): [GLOSSARY.md](./GLOSSARY.md)
- Roadmap & active backlog (check before proposing new work): [docs/plan.md](./docs/plan.md)
- Version history (append user-facing changes on each release): [docs/change-log.md](./docs/change-log.md)
- Stageshow demo rehearsal contract (read before editing `components/stageshow/`): [components/stageshow/REHEARSAL.md](./components/stageshow/REHEARSAL.md)

## Architectural Seams

- **`lib/data.ts`**: Schema v1, global limits (`MAX_WHEELS`, `MAX_OPTIONS`, `MAX_IMPORT_BYTES`), strict validation, text parsing, and unbiased CSPRNG `randomIndex`. Preserve backwards compatibility with existing v1 JSON backups.
- **`lib/wheel-domain.ts`**: Pure domain operations for wheel lifecycle, option mutations, import/export parsing & serialization, and turntable spin geometry (`computeSpinPlan`). Put new business rules here first and test them at this seam.
- **`lib/storage.ts`**: Storage adapter (`StorageLike`) for `pickloop:data`. Accept an injectable storage dependency so persistence logic stays testable without browser globals.
- **`components/` & `app/page.tsx`**: Keep `app/page.tsx` as a thin state coordinator; place feature UI in cohesive modules under `components/` and lazy-load heavy demo assets via `next/dynamic`.

## Web Platform & Design Policy

- **Browser Support**: Target Baseline Widely Available by default; allow Baseline Newly Available and progressive-enhancement features (e.g., `<dialog closedby>`, `@starting-style`, `overlay`, `scrollbar-color`) when paired with lightweight custom fallbacks (no external polyfill dependencies unless explicitly approved).
- **Stageshow Isolation**: Scope global host element rules in `app/globals.css` with `:not(:where(.ss-stage *))` so host styles never bleed into the Stageshow stage.
- **Language & Tone**: User-facing copy is Traditional Chinese (`zh-Hant`), concise, active-voice, and calm. Respect IME composition (`isComposing`) on custom keyboard shortcuts.

## Verification Bar

Before finishing any code change, run and pass all three checks:

1. `npm test` (or `npm.cmd test` in PowerShell)
2. `npm run typecheck`
3. `npm run build`
