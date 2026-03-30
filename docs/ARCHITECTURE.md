# Architecture

## Overview

OmniTask HyperCore 9000 uses a reducer-first client architecture:

1. Domain model, reducer, metrics, migration logic, and seed data are defined in `app/hypercore.ts`.
2. UI orchestration and all visual modes are implemented in `app/page.tsx` as a single client entrypoint.
3. Styling and responsive behavior are centralized in `app/globals.css`.

The app intentionally keeps most complexity local and explicit rather than splitting into many packages.

## Runtime Flow

1. App boot:
   - `stateInitializer()` loads serialized state from localStorage.
   - If state exists, `runMigrations()` normalizes schema and defaults.
   - If state is missing or invalid, `createInitialState()` hydrates seed data.
2. State mutation:
   - UI emits typed `Command` objects.
   - `reduceState()` processes command cases and returns next immutable state.
   - History snapshots are managed for `undo`/`redo`.
3. Side effects:
   - State is serialized and persisted via `serializeState()`.
   - `storage` events enable cross-tab synchronization/import behavior.
4. Derived views:
   - Filtering uses query tokenization + free-text matching.
   - Sorting uses mode-based comparators (score, due date, energy, etc.).
   - Metrics and analytics are recomputed from live reducer state.

## Key Modules

## `app/hypercore.ts`

- Defines all entities (`TaskEntity`, `ProjectEntity`, `TagEntity`, etc.).
- Defines `AppState`, `Command`, and reducer command cases.
- Implements:
  - scoring (`computeTaskScore`)
  - metrics (`computeMetrics`, `computeChaosIndex`)
  - dependency analysis (`buildDependencyLinks`, `findCriticalPath`)
  - migrations and persistence helpers
  - recurring task expansion and achievement progression

## `app/page.tsx`

- Contains:
  - Top-level `useReducer` state wiring
  - command palette command parser/executor
  - all major views and inspector panels
  - focus timer session controls
  - import/export vault UI
- Uses `startTransition`, `useDeferredValue`, and `useEffectEvent` for modern React behavior in high-churn state.

## `app/globals.css`

- Defines both light and dark theme token sets.
- Implements dashboard layout, panel system, task cards, chart primitives, overlays, and responsive breakpoints.

## Data Ownership

- Source of truth: reducer state in memory.
- Durable persistence: localStorage serialized state.
- No backend/API is required by default.

## Why This Works

- Strongly typed command contracts prevent accidental state shape drift.
- Centralized reducer logic keeps mutation behavior auditable.
- Migration layer allows schema versioning without hard state resets.
- View-specific rendering stays decoupled from core state rules.
