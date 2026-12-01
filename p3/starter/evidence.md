# P3 evidence record (keep it short)

Pair / personal branch: p3-isha  (synthetic identifiers only, e.g. p3-team-a) · Partner: ______

| Milestone | Commit | Command(s) run | Actual result | Observed / unverified |
|---|---|---|---|---|
| Baseline (`make test CANDIDATE=project/game`) | 1468c10 (game code unchanged since) | `python lab.py test --candidate project/game` (Windows, from `w3-10/`) | 29 tests, 29 pass, 0 fail — "PASS supplied adapter checks" | Observed 2026-11-26 |
| Refactor: interface + normal/boundary tests | 9a32c6d | `python lab.py test --candidate project/game`; in `project/game`: `npx tsc -p tsconfig.json` and `node --test tests/*.test.mjs` | Supplied 29/29 pass; all 38/38 pass (29 supplied + 9 new P01–P09). Headless Chromium (Playwright): start shows "Allowed moves: east, south (blocked: north, west)"; after Hint "east is permitted: the rules allow east, south from this position.", moves remaining still 6 | Observed 2026-11-27 (automated browser run; manual browser check still to do) |
| Week 2 board migrated into P3 host (one browser component) | 3e6de15 | same as above | Supplied 29/29; all 44/44 (+6 new P10–P15). Headless Chromium: start board "🙂 → 💰 / ↓ ▓ · / · · 🚪"; after East "← 🙂 💰→"; after E, E, S, S "🏆" on the exit, treasure gone; no page errors | Observed 2026-11-30 (automated browser run) |
| Hint integrated (state unchanged after advice) | 9a32c6d (hint flow supplied; display added) | Headless Chromium, `MODE=success`; test I07 | Advice "Suggested: east - Explore the open eastern square." shown; complete state identical before/after Hint, moves remaining 6. I07: deep-frozen posted state unchanged in all 6 modes; envelope has only hint/source/requestId | Observed 2026-12-01 (automated) |
| Peer trace browser → adapter → validator → display | | Partner walks through `request-trace.md` (prepared) | | Pending — partner |
| Rejection, fallback, UI failure states, stale discard | 1478e9c (behaviour supplied; verified) | Headless Chromium, `MODE=timeout` / `validation` / server stopped; see `browser-checks.md` | Loading (Hint disabled, moves enabled); timeout → fallback east; validation → fallback east; server down → "Advice unavailable; keep playing." and East still moves; stale after move and after Reset discarded | Observed 2026-12-01 (automated; manual check pending) |
| Own unit/integration checks (`node --test tests/*.test.mjs`) | 1478e9c | in `project/game`: `npx tsc -p tsconfig.json` and `node --test tests/*.test.mjs`; `python lab.py test --candidate project/game` | 53/53 pass = 29 supplied + 15 presentation (P01–P15) + 9 integration (I01–I09) via the real host. Mutation check: fallback forced to last permitted move → I02–I05 fail (restored after) | Observed 2026-12-01 |
| Seeded failure diagnosed (request ID → event) | 1478e9c | Headless Chromium against `--mode validation` and `--mode timeout`; matched the displayed ID to the terminal line | See "Failure linked to its event" below | Observed 2026-12-01 (automated) |
| PR / local review decision | | | | |
| Release candidate in local host (URL, restart command) | c996ea1 | From `w3-10/`: `python lab.py serve --candidate project/game --mode <mode>` for all 6 modes (port 4370 for the run; default 4310); then `python lab.py test --candidate project/game`, `node --test tests/*.test.mjs`, `node scripts/verify-fixtures.mjs` | Every mode: page 200, `/healthz` "Healthy", one hint + one event — success east/model (model-success); validation east/fallback (validation-failure); timeout east/fallback after 2003.6 ms (timeout); malformed east/fallback (validation-failure); provider-failure east/fallback (provider-failure); irrelevant east "Bananas are yellow."/model (model-success). Tests 29/29 supplied, 53/53 all, fixtures F01–F11 pass | Observed 2026-12-01 — local deployment only; BP/external hosting not performed |

## Release candidate

- **URL:** http://127.0.0.1:4310 (default port)
- **Start / restart:** `cd Week3_Project/w3-10` then `python lab.py serve --candidate project/game --mode success` (any of the 6 modes). Ctrl+C stops it; run the same command again to restart. `lab.py` recompiles TypeScript on each start.
- **Port 4310 busy:** stop the earlier server, or add `--port 4311` and open that port.
- **Failure observations:** with the server stopped, the page shows "Advice unavailable; keep playing." and moves still work (see `browser-checks.md`).

## Bounded refactor

- Component and interface (signature, inputs, outputs, no mutation): `describeMoves(allowed: readonly MoveAction[], hint: Pick<Hint, 'action'> | null): MovesView` in `src/presentation.ts`, where `MovesView = { allowed: Direction[]; blocked: Direction[]; hintPermitted: boolean | null; reason: string }`. Pure: no DOM, no clock, no rule calls; inputs not mutated (test P06). It only describes the permitted list it is given — legality is still decided by `allowedActions` and the server validator.
- Exactly what changed from supplied code (files/functions): **New** `src/presentation.ts`, `tests/presentation.test.mjs`. **Changed** `browser/app.mjs`: import `allowedActions` and `describeMoves`; `render()` writes the allowed/blocked line; new `showWhy()`; `onHint()` shows the why line computed against the request snapshot (after the stale check); `move()` (accepted only) and `reset()` clear the why line. `browser/index.html`: added `#allowed` and `#why` elements. `browser/styles.css`: one rule for them. **Unchanged:** server, handler, adapter, validator, rules, fixed tests (`presentation.js` was already on the server's browser-module allowlist).
- Tests (normal, boundary) and their independent expectations: Expectations are board facts worked out by hand (3×3, wall (1,1)). Normal P01: allowed [east, south], hint east → blocked [north, west], permitted true. Boundary P02: allowed [], hint null → all four blocked, permitted null, "No permitted moves for this state." Also P03 illegal north → false; P05 N/E/S/W ordering; P06 no mutation; P07–P09 with the real rules: (1,0) beside the wall → [east, west]; won game → []; start → [east, south].
- **Week 2 migration (3e6de15):** my P2 `drawBoard()` (emoji board with reachable arrows) moved into the P3 host as one component. Split into pure `boardCells(board, state, allowed: Direction[]) → BoardCell[]` in `src/presentation.ts` (tested in Node) and a thin painter `browser/board-view.mjs` `paintBoard()`. Change from P2: reachable arrows now come only from the rules-derived permitted list (the same list as the "Allowed moves" line and the hint explanation), not from P2's own wall check. `app.mjs` `render()` now calls `boardCells` + `paintBoard` instead of the supplied `cellLabel` table; the `#board` element is kept. Tests P10–P15 (hand-written expected cells): start board, beside the wall (wall not reachable, treasure "💰→" reachable), empty permitted list → no arrows, won (🏆 on exit, treasure gone), lost (😞), no mutation.

## Failure linked to its event

| Mode | Browser request ID | Displayed result | Terminal event line | Cause |
|---|---|---|---|---|
| validation | hint-45afe7af | "Suggested: east - A permitted next move. (source: fallback, request ID: hint-45afe7af)" + "east is permitted: the rules allow east, south from this position." | `{"requestId":"hint-45afe7af","latencyMs":0.73,"outcome":"validation-failure","fallback":true}` | Stub answered well-shaped **north**, off the board at (0,0) → not in the permitted list → validator rejected it; fallback = first permitted in N/E/S/W = east. Answer arrived fast (0.7 ms), so it is not a timeout |
| timeout | hint-72ac69d7 | "Loading advice..." for ≈2 s, then "Suggested: east - A permitted next move. (source: fallback, request ID: hint-72ac69d7)" | `{"requestId":"hint-72ac69d7","latencyMs":2016.0,"outcome":"timeout","fallback":true}` | Stub never answered; the 2000 ms deadline aborted it → same fallback east. Distinguished from validation by `outcome: timeout` and latency ≈ deadline |

Unfinished criteria (honest list):

- Peer trace and PR review by partner: pending.
