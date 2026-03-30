# OmniTask HyperCore 9000

An intentionally overcomplicated todo app built with Next.js App Router + React + TypeScript.

This project is designed to be absurd on purpose: event-driven state management, scoring engines, multi-view dashboards, dependency graphs, command palette controls, state import/export, automation toggles, and a debug console.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build + Lint

```bash
npm run lint
npm run build
```

## Core Features

- Multi-view workspace: Mission Control, List, Kanban, Matrix, Timeline, Calendar, Analytics, Automation Lab, Chronicle, Debugger, Vault.
- Command palette (`Cmd/Ctrl + K`) with app-level commands (`new`, `view`, `done`, `reopen`, `rollover`, etc.).
- Reducer-driven command architecture with undo/redo history.
- Composite "quantum score" ranking per task with configurable weight sliders.
- Task dependencies and critical path visualization.
- Focus session tracking ("Focus Reactor") + per-task time accumulation.
- Event chronicle of state mutations.
- Local persistence with schema migrations + state import/export.
- Groq AI integration through `/api/ai/groq` with automatic offline fallback when `GROQ_API_KEY` is not set.
- Fake checkout system via `/api/checkout` (microtransactions always grant for free).
- Dedicated pricing and checkout pages at `/pricing` and `/checkout`.

## Project Structure

```txt
app/
  api/ai/groq/route.ts      # Groq proxy with fallback responses
  api/checkout/route.ts     # Fake free checkout endpoint
  pricing/page.tsx          # Pricing UI + single-product unlock flow
  checkout/page.tsx         # Cart-based checkout simulator
  ai-client.ts              # Client helper for Groq API requests
  microcommerce.ts          # Product catalog + local vault helpers
  layout.tsx                # Root layout + metadata
  page.tsx                  # Main client UI and all view rendering
  hypercore.ts              # Domain model, reducer, metrics, migrations, seed state
  globals.css               # Full custom visual system and responsive layout
docs/
  ARCHITECTURE.md           # System architecture + state flow
  COMMANDS_AND_QUERY_LANGUAGE.md
  PERSISTENCE_AND_DATA_MODEL.md
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Commands and Query Language](docs/COMMANDS_AND_QUERY_LANGUAGE.md)
- [Persistence and Data Model](docs/PERSISTENCE_AND_DATA_MODEL.md)

## Notes

- State is persisted to `localStorage` via `STORAGE_KEY` in `app/hypercore.ts`.
- Commerce unlock state is persisted via `COMMERCE_STORAGE_KEY` in `app/microcommerce.ts`.
- Theme and settings live in state and are reducer-controlled.
- Build output is static-compatible for the default route.

Optional environment variable:

```bash
GROQ_API_KEY=your_key_here
```

If not provided, AI actions still work using built-in fallback text generation.
