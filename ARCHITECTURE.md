# bildbyme: product and architecture (for AI agents)
Updated 28 Dec 2026.

## Product
Desktop app that reads a React + Vite project's code and running site, suggests UI improvements for that business, and on approval installs a shared component library without breaking functionality.
User: a developer with little design or AI-tool knowledge. The app suggests, the user chooses. Never require prompt writing.
v1 scope: Node + React + Vite. Backend repos are read-only. Tailwind projects first.

## User flow
Add project → business context (business.md) → preview on localhost → scan → suggestions (problem, reason, before/after, source, 3-4 palettes) → select → diff → apply → verify or roll back.

## Current state (keep this honest)
| Area | State |
|---|---|
| UI shell, projects, port, Desktop/Mobile | Working; projects saved in renderer localStorage |
| Repo scan | `window.api.scanRepo()`; code in `src/main/scanner.ts` (not reviewed for this document) |
| Preview | iframe; target is WebContentsView |
| business.md | Questions or import; saved in app, not written to the repo |
| Suggestions, chat | Sample data / disabled |
| Diff, apply, rollback, library, plugin | Not built |

## Phase 1 update
Built: saved repo path, color and font scan, theme plan and diff, apply on a `bildby/*` branch, Vite build check, keep or roll back (`src/main/theme.ts`). This supersedes the older rows above for these items. Git is called directly, without simple-git.
Missing: screenshot check, `tsc` check, Tailwind and inline-style colors. A pending apply is held in memory, so restarting the app leaves the repo on the `bildby/*` branch.

## Processes
- Renderer (`src/renderer/src`): React UI only. No file system access.
- Preload (`src/preload`): the only bridge. Keep `index.d.ts` in sync.
- Main (`src/main`): files, Git, scanning, LLM calls, secrets.

IPC today: `scanRepo(): {element, file, line}[] | null`.
IPC to add: `pickRepo`, `saveBusinessMd`, `planChanges`, `applyChanges`, `rollback`. The project record must store the repo path so Scan does not ask for the folder again.

## Modules to build
1. Scanner: ts-morph, PostCSS. Components, props, routes, styles.
2. Source mapping: dev-only Vite plugin tagging elements with file and line.
3. Screen audit: Playwright screenshots, axe-core.
4. Design RAG: curated UI, accessibility and industry rules in LanceDB with Transformers.js embeddings. No custom model. Every suggestion cites its source.
5. Suggestion engine: scan + business.md + rules → LLM → Zod-validated JSON.
6. Shared library: copied to `src/bildby-ui/` (Button, Input, Card, Modal). Radix, CSS variable tokens. User owns the code.
7. Migration: LLM only matches old to new; AST codemods edit files. Prop mismatch → manual review.
8. VS Code extension: local WebSocket, import hint and quick fix for approved suggestions only.

## Safety rules (mandatory)
- Git checkpoint on a separate branch before every apply.
- Never change API calls, auth, routing, validation or state logic.
- After apply: type check, build, before/after screenshots. On failure, stop and roll back.
- Code stays on the user's PC. Send only needed snippets to the LLM, never .env or secrets, and show what is sent.
- Keep Electron `contextIsolation` on; authenticate the local WebSocket.

## Build order and done criteria
1. Project, preview, scan, palette and typography apply: a real app's theme changes, nothing breaks.
2. Component library and migration: imports replaced safely, rollback works.
3. business.md, RAG, chat: two businesses get different, relevant suggestions.
4. VS Code plugin: import hint and quick fix work.
5. Tables, navigation, layouts, later Next.js.

## UI rules
Neutral desktop chrome, one accent for the primary action, sentence case, 13px system font. Disabled features say why. Never present sample data as real analysis.

## Open decisions (ask the owner)
Non-Tailwind support in v1; who pays for the LLM; editors beyond VS Code.
