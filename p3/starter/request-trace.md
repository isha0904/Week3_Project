# P3 request trace: browser → adapter → validator → display

**Peer trace** (prepared by me, walked through by partner Subrat). One hint request followed through the code, with the real data at each step.
Case: `MODE=validation` at the start state — the most informative path (the model answer is rejected and replaced).
Data captured 2026-12-01 by running the compiled candidate modules (commit 1478e9c) on that request; the
same flow was seen live in my browser as request `hint-45e1aded` (see `browser-checks.md`).

| # | Where (file:line) | What happens | Actual data |
|---|---|---|---|
| 1 | `browser/app.mjs:61` `onHint()` | Player clicks Hint. Saves `stateVersion` and a `structuredClone` snapshot of the state, disables Hint, shows "Loading advice..." | `{"boardId":"reference","state":{"position":{"x":0,"y":0},"movesRemaining":6,"score":0,"collected":[],"status":"playing"},"stateVersion":0}` |
| 2 | `browser/client.mjs:4` `askForHint()` | `POST /api/hint`, same origin, JSON body. No credentials or server config in the browser | (same body) |
| 3 | `src/server.ts:76` | Host creates the request ID and calls `handleHint` (`:81`) | `hint-45e1aded` (live) / `hint-trace01` (captured run) |
| 4 | `src/handler.ts:65` `readRequest()` | Checks the posted body shape (integers, status, collected) — bad bodies get 400 | state accepted unchanged |
| 5 | `src/handler.ts:66` → `src/rules.ts:111` `allowedActions()` | **Server** derives the permitted moves from the rules (tries N, E, S, W with `evaluate`) — never from the browser or the model | `[east, south]` — north and west are off the board |
| 6 | `src/handler.ts:82` → `src/request-hint.ts:7` `requestHint()` | Adapter copies only the documented fields into the model request (score, collected, status, stateVersion, request ID are left out); 2000 ms deadline via `withTimeout` | `{"context":{"boardId":"reference","position":{"x":0,"y":0},"movesRemaining":6},"allowedActions":[east, south]}` |
| 7 | `src/scenarios.ts:51` (validation stub, `illegalChoice` `:20`) | Stub returns a well-shaped hint whose move is **not** in the permitted list | `{"action":{"type":"move","direction":"north"},"explanation":"Head north; it looks promising."}` |
| 8 | `src/handler.ts:83` → `src/validation.ts:21` `validHint()` | Shape OK, but north is not in `[east, south]` | `false` → rejected |
| 9 | `src/handler.ts:87` → `src/validation.ts:32` `fallbackHint()` | Deterministic fallback: first permitted move in N, E, S, W order | `{"hint":{"action":{"type":"move","direction":"east"},"explanation":"A permitted next move."},"source":"fallback","requestId":…}` |
| 10 | `src/handler.ts:98` → `src/instrumentation.ts:19` `recordHint()` → `src/server.ts:103` | One terminal event: request ID, latency, outcome, fallback — nothing else | `{"requestId":"hint-45e1aded","latencyMs":0.52,"outcome":"validation-failure","fallback":true}` (live) |
| 11 | `browser/app.mjs:69` | Stale check: saved version still equals current `stateVersion`, so the answer is used (otherwise "State changed while waiting…") | version 0 = 0 |
| 12 | `browser/app.mjs:76` `showAdvice()` | Advice displayed as text only | "Suggested: east - A permitted next move. (source: fallback, request ID: hint-45e1aded)" |
| 13 | `browser/app.mjs:79` → `src/presentation.ts` `describeMoves()` (my component) | Why line, computed against the request snapshot | "east is permitted: the rules allow east, south from this position." |

**State after advice:** `{"position":{"x":0,"y":0},"movesRemaining":6,"score":0,"collected":[],"status":"playing"}` — identical to step 1.

**Why advice can never move the player:** in `browser/app.mjs` only `move()` (`:36`, the button handler) calls
`evaluate()` and assigns `state`. `onHint()` calls only `askForHint`, `showAdvice`, `showWhy`, `describeMoves` and
`allowedActions` (read-only). The server never returns a state: the envelope has only `hint`, `source`, `requestId`
(test I07).

**Partner confirmation:** Subrat (GitHub `samalsubrat`), 2026-12-01, on PR #3: "Traced one validation request through request-trace.md and it matches the code. Hint never changes game state; tests 53/53. Approved." Nothing disagreed with.

**Limitations:** the trace uses the local stub, not a live model.
