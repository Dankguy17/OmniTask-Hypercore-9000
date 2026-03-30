# Persistence and Data Model

## Persistence Strategy

- Storage backend: browser `localStorage`.
- Key: `STORAGE_KEY` in `app/hypercore.ts`.
- Save behavior: reducer state is serialized after updates using `serializeState()`.
- Import behavior: deserialized JSON can be loaded from Vault UI and migrated.

Undo/redo stacks are intentionally excluded from persisted snapshots to keep storage payload bounded.

## Schema Versioning

- Current schema version is defined by `CURRENT_SCHEMA_VERSION`.
- `runMigrations()` upgrades older snapshots and normalizes missing fields.
- Migrations preserve as much user state as possible while restoring new defaults.

## Top-Level State Shape

`AppState` contains:

- `tasks: Record<string, TaskEntity>`
- `projects: Record<string, ProjectEntity>`
- `tags: Record<string, TagEntity>`
- `rituals: Record<string, RitualEntity>`
- `sessions: FocusSession[]`
- `achievements: Record<string, Achievement>`
- `chronicle: ChronicleEvent[]`
- `automationRules: Record<string, AutomationRule>`
- `undoStack: AppStateSnapshot[]`
- `redoStack: AppStateSnapshot[]`
- `ui: UiState`
- `settings: SettingsState`

## TaskEntity Highlights

Each task stores:

- identity + lifecycle timestamps
- workflow status and priority/energy bands
- project/tag linkage
- dependency edges (`blockedByIds`, `blocksIds`)
- recurrence config
- quality/risk/novelty/reward metadata
- checkpoint list for sub-step tracking

## Command Model

Mutations happen only through typed `Command` values consumed by `reduceState()`.

Representative command groups:

- Task lifecycle (`task/create`, `task/complete`, `task/reopen`, etc.)
- Dependency management (`task/link-dependency`, `task/unlink-dependency`)
- Project and tag management
- Session tracking (`session/start`, `session/finish`)
- UI controls (`ui/set-view`, `ui/set-query`, `ui/set-sort`)
- History controls (`undo`, `redo`)
- System actions (`daily-rollover`, `import-state`)

## Analytics Derivation

Metrics are not persisted separately; they are derived from current state:

- completion rate
- blocked/overdue counts
- focus minutes for current day
- average quality and score
- chaos index
- project momentum and critical path

This keeps persisted state simpler and avoids stale aggregate values.
