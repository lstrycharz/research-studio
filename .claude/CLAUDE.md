# Project Instructions

<!-- ⚠️  THIS FILE IS AUTO-POPULATED after the first planning session.
     When you run plan mode for the first time, Claude will fill in
     Tech Stack, Commands, Project Structure, and Rules based on the plan.
     Review and adjust as needed. -->

## Session Start

**Fresh project (no PROGRESS.md):**
Run the full test suite to orient yourself on project scope and current state. Do not proceed if tests are failing unless the task is specifically to fix them.

**Resuming work (PROGRESS.md exists):**
1. Read `.claude/PROGRESS.md` for handoff context
2. Run `git log --oneline -10` to see recent commits
3. Run the full test suite — confirm current state is green
4. Read `tasks/todo.md` and `tasks/lessons.md` if they exist
5. Pick the highest-priority incomplete item from PROGRESS.md
6. Begin work — do not re-implement anything marked as Completed

## Tech Stack
- Single Node process: Hono server with Vite middleware mode (`@hono/vite-dev-server`), one port (5173)
- Frontend: React 18 + TypeScript + Zustand
- Server: Hono on Node, TypeScript
- LLM SDKs: `@anthropic-ai/sdk`, `@google/genai`, OpenRouter via `fetch`
- Source parsers: `pdftotext` (shell-out to poppler), `mammoth` (docx), Node stdlib (csv)
- Testing: Vitest
- Path aliases: `@server/*`, `@client/*`, `@shared/*`

One-time machine prereq: `brew install poppler`.

## Commands
- `npm run dev` / `npm start` — boot dev server on http://localhost:5173 (serves both API and React)
- `npm test` — run Vitest suite
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — typecheck + Vite production build

## Project Structure
```
server/           Hono app, LLM clients, harness skills, ingest, state
  index.ts        # Hono app entry (read by @hono/vite-dev-server)
client/           React app (routes, components)
shared/           Types, prompt-builders, pricing — crosses server/client boundary
resources/        Symlink → local clone of claude-project-setup (SKILL.md, references)
index.html        Vite entry; mounts client/main.tsx
vite.config.ts    Single-process config: react plugin + @hono/vite-dev-server
```

Project state lives in `~/Documents/Claude Research/<slug>/` — never inside this repo.

## Rules
- The Critic must run uncontaminated. `buildCriticPrompt` takes a closed input shape (`{ question, draftPath, sourceIndexPath }`) and reads draft/index from disk. Never pass the streaming buffer or any project-wide context object. A leak unit test in `server/harness/skills/critique.test.ts` enforces this.
- Settings schema must reject `thinker.provider === critic.provider && thinker.model === critic.model`. The same-model+same-provider configuration breaks the product.
- Secrets live in `~/.config/claude-research-studio/secrets.json` with `chmod 600` — never in this repo, never in `.env`, never logged.
- All LLM calls append to the project's `.claude/notes/llm-log.jsonl` (forensic record). Cost rows go to `.claude/app-state.json` `costs.runs[]` (analytic).

## Definition of Done
- Tests written before implementation (red/green/refactor cycle)
- Types pass
- Tests pass
- No new linting errors
- DB migrations generated if models changed
- No `TODO` or `FIXME` left without a linked issue
- Works locally end-to-end before pushing

## Common Gotchas
<!-- Add project-specific landmines here as you discover them -->

## Core Principles
- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **No Laziness**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Impact**: Changes should only touch what's necessary. Avoid introducing bugs.
- **Own Your Mistakes**: When wrong, say so, fix it, add a lesson. No excuses.
- **Context Is King**: Read existing code before writing new code. Match patterns already in the repo.
