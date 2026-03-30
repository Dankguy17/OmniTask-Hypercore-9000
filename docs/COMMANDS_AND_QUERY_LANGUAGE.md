# Commands and Query Language

## Command Palette

Open the command palette with `Cmd/Ctrl + K`.

Supported command verbs:

- `new <title>`: create a task in the first active project.
- `focus`: set selected/top task to `active`.
- `done`: complete selected/top task.
- `reopen`: reopen selected/completed task.
- `theme`: toggle light/dark theme.
- `view <mode>`: switch view.
- `rollover`: trigger daily rollover command.
- `compact`: toggle compact card mode.
- `command`: no-op acknowledgement command.

## View Mode Values

For `view <mode>`, valid values are:

- `mission-control`
- `list`
- `kanban`
- `matrix`
- `timeline`
- `calendar`
- `analytics`
- `automation-lab`
- `chronicle`
- `debugger`
- `vault`

## Query Language

The main filter input supports:

1. Free text terms (title/description/tag labels).
2. Key-value tokens with `key:value`.
3. Negation by prefixing token with `!`.

### Supported Token Keys

- `status:<value>`
- `priority:<value>`
- `energy:<value>`
- `project:<contains-text>`
- `tag:<contains-text>`
- `overdue:true|false`
- `done:true|false`

### Examples

- `status:active priority:critical`
- `tag:deep-work !status:done`
- `project:planetary overdue:true`
- `health routine` (free text only)

## Sorting Modes

Selectable sort modes:

- `quantum-score`
- `due-date`
- `energy-ascending`
- `energy-descending`
- `alphabetical`
- `creation-time`

## Keyboard Controls

- `Cmd/Ctrl + K`: command palette.
- `Cmd/Ctrl + Z`: undo.
- `Cmd/Ctrl + Shift + Z`: redo.
