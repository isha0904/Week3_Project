# P3 real-browser checks (not covered by the fixed suite)

Automated observations: 2026-12-01, headless Chromium (Playwright 1.x from my Week 2 project), against the
supplied host `node dist/server.js --mode <mode>` (same server `python lab.py serve` starts), candidate at
commit 1478e9c. Script kept outside the repo.

| Check | Steps | Expected | Observed (date, browser) |
|---|---|---|---|
| Loading | `MODE=timeout`; click Hint | "Loading advice..." and Hint disabled; move buttons still work | 2026-12-01, headless Chromium: "Loading advice...", Hint disabled = true, East disabled = false. After ≈2 s: "Suggested: east - A permitted next move. (source: fallback, request ID: hint-72ac69d7)", Hint re-enabled. Terminal: `{"requestId":"hint-72ac69d7","latencyMs":2016.0,"outcome":"timeout","fallback":true}` |
| Unavailable server | Load page, stop the server (Ctrl+C), click Hint, then East | "Advice unavailable; keep playing."; East still moves | 2026-12-01, headless Chromium: server process stopped after page load → "Advice unavailable; keep playing."; East → "Moved east.", moves remaining 5; Hint re-enabled |
| Stale state | `MODE=timeout`; click Hint, then move or Reset before it returns | "State changed while waiting; request fresh advice."; old advice not shown | 2026-12-01, headless Chromium: **move** — Hint, then East → "State changed while waiting; request fresh advice.", why line empty, moves remaining 5. **Reset** — Hint, then Reset → same stale message, moves remaining 6. Old fallback advice never shown |
| Advice does not move | Note moves remaining; click Hint | Same moves remaining, position, score, collected | 2026-12-01, headless Chromium, `MODE=success`: complete state text identical before and after Hint; "moves remaining: 6 \| score: 0"; advice "Suggested: east - Explore the open eastern square. (source: model, request ID: hint-64384850)" |
| Your visible change | Allowed moves + why the hint is permitted; Week 2 board picture | Allowed/blocked line for the current state; why line for the shown hint; P2 emoji board with arrows only on permitted squares | 2026-12-01, headless Chromium: start "Allowed moves: east, south (blocked: north, west)", board arrows → and ↓; after Hint "east is permitted: the rules allow east, south from this position."; `MODE=validation` fallback east also explained (hint-45afe7af); after East arrows ← and 💰→; won → 🏆 on exit, "Allowed moves: none." |
| Extras (9355d6c) | Hint at start; ↑; →; Hint; ↓; Reset; then `MODE=timeout` Hint + → | 💡 on the hinted square; keys move like buttons; counter counts requests and resets | 2026-12-01, headless Chromium: →💡 at (1,0), moves remaining 6; ↑ "Rejected (EDGE)", highlight kept; → "Moved east.", highlight cleared; second hint 💰→💡, "Hints used: 2"; ↓ "Rejected (WALL)"; Reset → "Hints used: 0"; stale response discarded with no highlight; no page errors |

## Manual check by learner (own browser, 2026-12-01)

Run from `w3-10/` with `python lab.py serve --candidate project/game --mode <mode>`, page http://127.0.0.1:4310.

| Mode | What I did | What I saw on the page | Terminal event |
|---|---|---|---|
| timeout | Clicked Hint, then East before it returned | "Moved east.", allowed moves east, west, then **"State changed while waiting; request fresh advice."** — old advice not shown ([screenshot](manual-timeout-stale.png)) | `{"requestId":"hint-3d615dab","latencyMs":2004.9,"outcome":"timeout","fallback":true}` — the server still finished the discarded request at the 2 s deadline; the page ignored it |
| validation | Clicked Hint at the start | "Suggested: east - A permitted next move. (source: fallback, request ID: **hint-45e1aded**)" ([screenshot](manual-validation-request-id.png)) | `{"requestId":"hint-45e1aded","latencyMs":0.52,"outcome":"validation-failure","fallback":true}` — same ID as the page |

![Stale response discarded after moving east (timeout mode)](manual-timeout-stale.png)

![Validation fallback with request ID hint-45e1aded](manual-validation-request-id.png)

Optional automation: an example Playwright 1.61.0 spec is provided to facilitators; it is not required.
