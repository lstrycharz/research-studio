# PROGRESS

## Completed

All 8 implementation chunks of the original plan (`~/.claude/plans/here-is-a-plan-sharded-river.md`) landed in master:

1. `8721429` — Single-process Hono + Vite + React scaffold
2. `286f81d` — LLM clients (Anthropic / Google / OpenRouter) + NDJSON streaming
3. `a55b9e7` — Settings route, secrets + role assignments
4. `bdc4424` — Project scaffolder, app-state schema, migration runner
5. `b70edbb` — Source ingestion → markdown (pdftotext / mammoth / csv) + Sources tab
6. `c74beb2` — Skill stack (intake / brainstorm / critique / synthesize) + Critic isolation lockdown
7. `9e18b32` — Citation chips + SourceViewer with scroll-to-line highlight
8. (this commit) — Synthesize + pushbacks + HTML/MD export + Report tab

74 tests pass, typecheck clean.

## What still needs human-driven work

The plan listed "dogfood on a real research project" as the final hour of chunk 8 — that's a manual task, not automation. To do it:

1. Start the app: `npm run dev` → http://localhost:5173
2. Open `/settings`, paste API keys for at least two of (Anthropic / Google / OpenRouter), and assign Thinker + Critic to **different** providers (the diversity guard rejects same-provider+same-model at save).
3. From `/`, create a project (e.g. "Acme Skincare", "Should we acquire?").
4. Sources tab: drop in a few real source files (.pdf / .docx / .csv / .md). Confirm they convert and the token-budget banner is green.
5. Questions tab: click "Run intake" to summarize sources into `sources/index.md`. Type a sub-question or two.
6. Brainstorm tab: pick a sub-question, run brainstorm. Confirm citations stream as clickable chips that open `SourceViewer` at the right line range.
7. Critique tab: pick the brainstorm output as the draft, type the question, click "Have an independent reviewer attack this." Confirm the diversity badge is green/amber, never red. Inspect a real `notes/critique-*` row in `notes/llm-log.jsonl` and confirm it contains only question + draft + source index (no working notes leakage).
8. Run synthesize from the Critique tab.
9. Report tab: confirm findings.md renders, diff against the original brainstorm draft, download the HTML and open it in a browser disconnected from the internet — it must be fully self-contained.
10. Cost meter in the workspace header should match the sum of `costs.runs[]` in `.claude/app-state.json`.

If any step breaks, fix the offending module — all the wiring is in place.

## Optional v2 work mentioned in the plan but explicitly cut

- Vendoring the actual `claude-project-setup` SKILL.md files at `resources/` (currently uses the built-in defaults in `server/harness/skills/defaults.ts`)
- PDF / DOCX export
- Auto-update / packaging as a real `.app`
- Smart per-sub-question source-picker for context overflow
- Hover-tooltip citations in HTML export
