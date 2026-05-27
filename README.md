# Research Studio

A small desktop app that helps you think through research questions with two different AI models — one writes a draft, the other independently attacks it for flaws. Then it folds the criticism back in and gives you a clean report. All on your computer, no cloud, no account.

## Why does this exist?

When you ask one AI a hard question, it usually sounds confident even when it's wrong. The trick is to make a *second* AI — from a *different company* — read the first one's answer and look for everything that's missing or shaky. The disagreement between them is where the real thinking happens.

This app sets that up for you. You drop in documents (PDFs, spreadsheets, notes), ask a question, and walk through five steps:

1. **Sources** — drag in your reference files. The app converts everything to plain text.
2. **Questions** — break your big question into smaller ones.
3. **Brainstorm** — one AI writes a structured first draft with citations back to your sources.
4. **Critique** — a *different* AI tears the draft apart, looking for unsupported claims and missed angles.
5. **Report** — fold the critique back in, get a cleaner version, export as Markdown or HTML.

You can click any citation to jump back to the exact lines in the source it came from.

## What you'll need

- A Mac (it'll run on Linux too, just not tested)
- [Node.js](https://nodejs.org) version 20 or newer (`node --version` to check)
- A small command-line tool called `poppler` for reading PDFs — install it with `brew install poppler`
- API keys from at least **two** of these AI providers (one for the writer, a different one for the reviewer):
  - [Anthropic](https://console.anthropic.com) (Claude)
  - [Google](https://aistudio.google.com/apikey) (Gemini)
  - [OpenRouter](https://openrouter.ai/keys) (lots of options)

You only pay for what the AI actually uses. A typical full session costs less than a dollar.

## How to install

Open the Terminal app, then copy-paste these one by one:

```bash
# 1. Download the code
git clone https://github.com/lstrycharz/research-studio.git
cd research-studio

# 2. Install the bits it needs
npm install

# 3. Start it up
npm run dev
```

The last command will print something like `Local: http://localhost:5173/`. Open that link in your browser. Leave the Terminal window running while you use the app — closing it stops the app.

## How to use it

1. **First time only — paste your API keys.** Click "Settings" in the top-right. Paste your keys, pick which AI you want for the writer ("Thinker") and a *different* one for the reviewer ("Critic"). The app won't let you pick the same one for both — that's intentional.

2. **Make a project.** Back on the home page, give it a name and your main question. Hit Create.

3. **Drop your documents** in the Sources tab. PDFs, Word docs, CSV spreadsheets, plain text — all fine.

4. **Walk through the tabs left to right** — Questions, Brainstorm, Critique, Report. Each one has a button that does its job. You watch the AI's answer stream onto the screen as it's typed.

5. **Click any blue pill** in the AI's output (they look like `sources/file.md:L10-L20`) to pop open the source it was citing, scrolled to the exact lines.

6. **Export the final report** from the Report tab — either as Markdown (for editing later) or as a self-contained HTML page you can email to someone.

Your projects live in `~/Documents/Claude Research/<name>/`. You can open the folder in Finder any time to see the raw files.

## Where your stuff lives

- Your API keys: `~/.config/claude-research-studio/secrets.json` (only readable by you, never sent anywhere except to the AI providers)
- Your projects: `~/Documents/Claude Research/`
- The app's code: wherever you ran `git clone`

Nothing about this app phones home. There's no analytics, no telemetry, no cloud sync. The only network calls are the AI requests you trigger by clicking buttons.

## Stopping and re-starting

- **To stop:** click in the Terminal window and press `Ctrl+C`.
- **To start again later:** open Terminal, type `cd research-studio` (or wherever you cloned it), then `npm run dev` again.

## If something breaks

- **"Command not found: npm"** — Node isn't installed. Grab it from [nodejs.org](https://nodejs.org).
- **PDFs aren't getting read** — `pdftotext` isn't installed. Run `brew install poppler`.
- **"roles_unconfigured"** — go to Settings and pick a Thinker + Critic.
- **The Critic's diversity badge is red** — go back to Settings and make sure the Thinker and Critic are using different AI providers.

## Under the hood

For the curious: it's a single Node process running Hono (server) and Vite (frontend) on one port. React + TypeScript on the UI side. The "load-bearing" property is that the Critic AI gets *only* the question, the draft, and the source index — never the writer's working notes or any other project state. There's a unit test that plants a poison string in every other file and confirms it never leaks into the Critic's prompt. The full implementation plan is in the commit history.

## License

MIT.
