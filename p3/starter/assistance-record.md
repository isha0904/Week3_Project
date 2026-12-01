# Assistance record (complete only if assistance was used)

No specific AI tool is required; manual completion is equally valid.

| Field | Record |
|---|---|
| Tool category (chat assistant / agent / none) | Chat assistant — Claude |
| Prompt or request summary (no personal data, no credentials) | Some code corrections in case of errors and guidance. |
| Context supplied and context excluded | Week 3 – Project 3 files. Excluded: no personal data, credentials or BP systems; no live model (all modes are local stubs). |
| Files the assistance changed (from the diff) | p3 records (evidence.md, browser-checks.md, evaluation-record.md); w3-10/evidence.md; game code: src/presentation.ts, browser/board-view.mjs, browser/app.mjs, browser/index.html, browser/styles.css; tests presentation.test.mjs, p3-integration.test.mjs. Server, adapter, validator and rules unchanged. Added these functionalities: hinted-square highlight (💡 on the square the hint points to), arrow-key controls, hints-used counter — in src/presentation.ts, browser/app.mjs, browser/board-view.mjs, browser/index.html, browser/styles.css, tests/presentation.test.mjs. |
| What I inspected and the independent checks I ran myself | Ran the game myself in timeout and validation modes; matched the displayed request ID to the terminal event (hint-45e1aded → validation-failure, hint-3d615dab → timeout); reviewed the diff before the PR; partner review by Subrat on PR #3. |
| What I rejected or corrected, and why | Some extra additions in code, rejected hallucinated code. Advice question changed from "Which win move…" to "Which permitted move…" because the flow can only guarantee legality, not a win. Assistant's claim that "going south first loses" was wrong (south, north, east, east, south, south still wins on move 6) — corrected in the design. |
