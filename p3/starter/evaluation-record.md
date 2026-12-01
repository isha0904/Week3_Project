# P3 advice evaluation record

Automatic checks (shape, legality, unchanged state) and human usefulness judgments are recorded
separately. A local stub validates the application flow; it does not establish real model quality. Label
any previously recorded model example explicitly as **recorded**.

Actual suggestions observed 2026-12-01 from `POST /api/hint` on the supplied host (deterministic local stub;
"source: model" names the accepted adapter path, not a live model call). The Legal column is the automatic
result (server validator + test I01–I08).

| Case | State (position, moves, collected, status) | Mode | Actual suggestion + explanation | Legal? (automatic) | Helpful? | Why (board fact / consequence) |
|---|---|---|---|---|---|---|
| Initial state | (0,0), 6, [], playing | success | east — "Explore the open eastern square." (source: model, hint-48bf550c) | Yes — permitted [east, south]; event model-success | Yes | Heads for t1 at (2,0): east, east collects it in 2 moves, then south, south reaches the exit — a win in 4 of 6 moves, 2 spare. South is also winnable but only with no moves spare. The explanation is generic ("open eastern square") and does not mention the treasure, so the *move* helps more than the *text*. |
| Beside a wall | (1,0), 5, [], playing | success | east — "Explore the open eastern square." (source: model, hint-d21b4a69) | Yes — permitted [east, west] (north edge, south wall (1,1)) | Yes | The next move lands on t1 (+10); then south, south wins with 2 moves spare. West goes backwards and only wins on the very last move. Explanation again says nothing about the treasure. |
| Near goal | (2,1), 3, [t1], playing | success | south — "Explore the open southern square." (source: model, hint-f9996a9a) | Yes — permitted [north, south] (east edge, west wall (1,1)) | Yes — best case | South lands on the exit holding t1, so the player **wins on this move**. North goes back to (2,0) and wastes a move. Explanation still generic ("open southern square") rather than "this wins". |
| Completed game | (2,2), 2, [t1], won | success | No hint — `hint: null` (source: fallback, hint-e21b827a); "No permitted action." | Yes — no permitted actions; no model call; event no-action | Yes — correct to give none | The game is won, so no move is permitted; showing any move would mislead. "No permitted action." is the right answer, and the model is not called. |
| Deliberately irrelevant explanation | (0,0), 6, [], playing | irrelevant | east — "Bananas are yellow." (source: model, hint-8a6bcc73) | Yes — passes shape and legality; event model-success | No | East is a good move here, but only by chance: "Bananas are yellow." gives no board reason, so the player cannot learn from it or judge whether to trust it. It passes every automatic check — legality alone is not enough. |
| Extra: legal but harmful | (0,1), 5, [], playing | success | south — "Explore the open southern square." (source: model, hint-d00446ef) | Yes — permitted [north, south] (east is the wall (1,1)); event model-success | **No — harmful** | After south the game **can no longer be won** (exhaustive check): the treasure and the exit are too far for the 4 moves left. North keeps a win (north, east, east, south, south on the final move). The stub picks by fixed preference (east, south, west, north), not by reasoning about the map — this hint is legal, accepted as model-success, and loses the game. |

**Summary:** 4 of 5 required cases were helpful, but only because the stub's fixed east-then-south preference happens to suit this board; every explanation is generic. The irrelevant case and the (0,1) case show that the automatic checks (shape, legality, unchanged state) cannot tell useful advice from useless or harmful advice — that needs human review, or a model that is given `collected` and the goal.
