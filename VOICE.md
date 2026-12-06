# Voice and copy rules

How Ashwake's text is checked so it doesn't read as AI-written. Most of it is
drafted with Claude; players notice the tells ("X, never Y", "seamless",
"au cœur de") within a sentence. The house rules for text (the catalogue in
`packages/core/src/text/`, French first, Québec typography) are in CLAUDE.md;
this file is the lint.

## Two checks

- `packages/core/src/text/text.test.ts` (in `pnpm test`): no em dash and no
  en dash in either language, the narrow no-break space before `:` and `%` in
  French, one name per concept.
- `pnpm lint:copy` runs [Vale](https://vale.sh) over every string in
  `STRINGS_EN` and `STRINGS_FR` and reports file, line and key. CI runs it in
  `ci.yml` and fails on any error or warning.

The shared clauses above the catalogue objects (`LUCK_CORE`, `MAGIC_RULE`…)
and the playtest sheet are not read by Vale: keep them to the same rules.

## Setup

- **Vale 3.28.1** (same as CI): `winget install --id errata-ai.Vale --version
3.28.1 --exact`, then `winget pin add --id errata-ai.Vale --version 3.28.1`.
  Or point `VALE_BIN` at a Vale binary.
- The script uses the repo's own `typescript` for parsing.
- `node scripts/copy-lint.mjs --only STRINGS_EN.claim` checks some keys;
  `--json` for tooling. Suggestions print but never fail.
- `scripts/copy-lint.mjs` and `.vale/styles` come from marc-portal and are
  shared by Marc's apps: change only `DIRS`, `SKIP` and `VERBATIM` at the top
  of the script. « unlock » is allowed here (shrines unlock systems,
  literally).

## The rules in one table

| Rule               | Level           | Example                                 | Instead                                     |
| ------------------ | --------------- | --------------------------------------- | ------------------------------------------- |
| `AiTells.NeverTag` | warning         | `23 tiles left standing, never popped.` | `23 tiles left standing that never popped.` |
| `PortalEN.*`       | error / warning | `seamless`, `when it comes to`          | Say the plain thing                         |
| `PortalFR.Tics`    | warning         | `au cœur de`, `sans effort`             | Dis la chose simplement                     |
| `PortalFR.OQLF`    | warning         | `checklist`, `bug`, `meeting`           | `liste`, `bogue`, `réunion`                 |
| `Portal.Dash`      | error           | (already held by `text.test.ts`)        |                                             |

## Conventions

- A wording change updates the prose pins (`prose.pin.test.ts`) in the same
  commit, and the commit says so: English snapshots are never re-recorded
  silently.
- **Every English revision gets a French one** that follows the same rules.

## Status

- 2026-12-06: every catalogue string passes with 0 errors and 0 warnings; the
  CI gate is on.
