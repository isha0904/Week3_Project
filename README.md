# Week 3 Project — P3: Reviewed game with contextual hints

Adds a tested, server-validated hint feature to the treasure-hunt game, with one bounded refactor and
graceful failure (deterministic fallback, stale-response discard, playable when advice is unavailable).

## Features

- **Contextual hint** — "Which permitted move should I make next to get to the treasure?" through the supplied
  server route `/api/hint`; the server derives and validates permitted moves, and advice never changes the game state.
- **Allowed moves + why** — the current permitted/blocked moves, and a line explaining why the shown hint is permitted
  (`describeMoves` in `src/presentation.ts`).
- **Week 2 board** — emoji board migrated from my P2 game; arrows show the permitted squares (`boardCells`).
- **Graceful failure** — deterministic fallback (first permitted move N→E→S→W, or none), loading state, stale responses
  discarded, game stays playable when the server is down.
- **Extras** — 💡 highlight on the hinted square, arrow-key controls, hints-used counter.

![Game UI](image.png)

![Updates](image-1.png)
## Layout

| Path | Contents |
|---|---|
| `p3/README.md` | Project brief |
| `p3/starter/` | P3 evidence: milestones, evaluation, browser checks, request trace, review, assistance |
| `w3-10/` | W3.10 lab: `lab.py`, `Makefile`, design template (`evidence.md`), rubric |
| `w3-10/starter/` | Supplied reference game + hint flow (unchanged baseline) |
| `w3-10/project/game/` | **Working candidate** — all P3 changes go here |

## Run (from `w3-10/`)

```bash
python lab.py test --candidate project/game                   # 29 supplied adapter checks
cd project/game && npx tsc -p tsconfig.json && node --test tests/*.test.mjs   # all 59 tests
python lab.py serve --candidate project/game --mode success   # http://127.0.0.1:4310
```

Modes: `success`, `validation`, `timeout`, `malformed`, `provider-failure`, `irrelevant`.
All modes are deterministic local stubs; no live model or credentials are used.
