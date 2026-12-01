# P3 advice evaluation record

Automatic checks (shape, legality, unchanged state) and human usefulness judgments are recorded
separately. A local stub validates the application flow; it does not establish real model quality. Label
any previously recorded model example explicitly as **recorded**.

Actual suggestions observed 2026-12-01 from `POST /api/hint` on the supplied host (deterministic local stub;
"source: model" names the accepted adapter path, not a live model call). The Legal column is the automatic
result (server validator + test I01–I08); Helpful and Why are my own human judgement.

| Case | State (position, moves, collected, status) | Mode | Actual suggestion + explanation | Legal? (automatic) | Helpful? (human) | Why (board fact / consequence) |
|---|---|---|---|---|---|---|
| Initial state | (0,0), 6, [], playing | success | east — "Explore the open eastern square." (source: model, hint-48bf550c) | Yes — permitted [east, south]; event model-success | | |
| Beside a wall | (1,0), 5, [], playing | success | east — "Explore the open eastern square." (source: model, hint-d21b4a69) | Yes — permitted [east, west] (north edge, south wall (1,1)) | | |
| Near goal | (2,1), 3, [t1], playing | success | south — "Explore the open southern square." (source: model, hint-f9996a9a) | Yes — permitted [north, south] (east edge, west wall (1,1)) | | |
| Completed game | (2,2), 2, [t1], won | success | No hint — `hint: null` (source: fallback, hint-e21b827a); "No permitted action." | Yes — no permitted actions; no model call; event no-action | | |
| Deliberately irrelevant explanation | (0,0), 6, [], playing | irrelevant | east — "Bananas are yellow." (source: model, hint-8a6bcc73) | Yes — passes shape and legality; event model-success | | |
