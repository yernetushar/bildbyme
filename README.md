# bildbyme

A desktop app that reads your React + Vite project, suggests a UI that fits your business, and applies your choice without breaking how the app works.

## Problem

Developers can get an app running, but its UI often looks generic or inconsistent. Many do not know design or AI tools well enough to fix it by writing prompts.

## Idea

The user never writes a prompt. bildbyme studies the code, the running site and the business, then offers choices. The user picks one, and bildbyme changes the code safely.

## Working flow

```mermaid
flowchart TD
    A[Add project: repo folder and localhost port] --> B[Business context: business.md or short questions]
    B --> C[Scan code and screens]
    C --> D[AI layer: design rules and LLM]
    D --> E[Suggestions: palette, fonts, components]
    E --> F[User chooses]
    F --> G[Preview diff]
    G --> H[Git checkpoint on a new branch]
    H --> I[Install libraries, add shared folder, run codemods]
    I --> J{Build and checks pass?}
    J -- No --> K[Undo everything]
    J -- Yes --> L{User accepts?}
    L -- No --> K
    L -- Yes --> M[Keep changes]
```

## How it connects to the user's project

| Link | Used for |
|---|---|
| Repo folder | Reading and changing code |
| Localhost port | Live preview and screen checks |
| VS Code plugin | Suggesting shared components while coding |

## AI layer

1. The scanner lists components, routes and styles.
2. Retrieval (RAG) picks design and accessibility rules that fit the business.
3. An LLM returns 3 to 4 options, each with the problem, reason, before and after, and source.
4. The user chooses. The LLM only matches old components to new ones. Codemods edit the files.

No custom model is needed at the start.

## What gets added to the user's project

- `src/bildby-ui/` with Button, Input, Card, Modal and design tokens
- Required npm packages, installed with the user's permission
- The user owns all of this code, so there is no lock-in

## Safety rules

- Git checkpoint before every change
- API calls, auth, routing, validation and state logic are never touched
- Failed build or check means no change
- `.env` and secrets are never sent to an LLM, and the user sees what is sent

## Status (28 December 2026)

| Part | State |
|---|---|
| Desktop UI, projects, live preview | Working |
| Code scan | Basic |
| Theme diff, apply, rollback | Written for CSS files, not yet tried on the demo app |
| Shared components and migration | Not built |
| AI suggestions, RAG, chat | Not built |
| VS Code plugin, installer | Not built |

## Roadmap

| Phase | Deliverable | Done when |
|---|---|---|
| 1 | Preview, scan, theme apply | A real app's theme changes and nothing breaks |
| 2 | Shared library and migration | Imports are replaced safely and rollback works |
| 3 | business.md, RAG, chat | Two businesses get different, relevant suggestions |
| 4 | VS Code plugin | Import hint and quick fix work |
| 5 | Tables, navigation, layouts, then Next.js | Phases 1 to 4 are stable |

## Tech stack

Electron, React, TypeScript, ts-morph, PostCSS, Git, Vite, Playwright, axe-core, Radix UI, LanceDB, Transformers.js, Gemini or Ollama.

## Open decisions

- Support projects without Tailwind in version 1? (The current theme apply works on plain CSS.)
- Who pays for the LLM: a subscription or the user's own API key?
- Plugins for editors other than VS Code?