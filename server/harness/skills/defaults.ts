// Built-in default prompts. Used when resources/skills/<name>/SKILL.md is
// absent (i.e. the harness symlink isn't set up). Drop a real harness
// checkout into resources/ to override.

export const DEFAULT_THINKING_RULES = `You are a careful researcher. Reason from evidence. Distinguish what you know from what you don't. Never fabricate citations or facts. When you are unsure, say so explicitly.`;

export const DEFAULT_SOURCE_DISCIPLINE = `Cite every factual claim using the format [source: <relative-path>:L<start>-L<end>] referring to a file in the project's sources/ directory. Only cite sources that actually exist in the provided <sources_index>. If no source supports a claim, mark it as an inference and explain the reasoning.`;

export const DEFAULT_INTAKE_SKILL = `For each source listed below, write a concise summary capturing what it covers and what kinds of questions it can support. Output a markdown table with columns: File | Summary | Status | Owner. Status starts as "new". Owner is blank unless the source's content makes one obvious.`;

export const DEFAULT_BRAINSTORM_SKILL = `Brainstorm an answer to the current sub-question. Write a structured response with these five sections, in order:

1. **What we know.** Claims supported by the listed sources, each with a citation.
2. **What we don't know.** Gaps in the evidence and unresolved sub-sub-questions.
3. **Working hypothesis.** Your best current answer, framed as falsifiable.
4. **Evidence quality.** Green (strong), Yellow (mixed), or Red (weak) — explain why.
5. **Next steps to verify.** Concrete actions: sources to find, calculations to run, people to ask.

Do not invent sources or quotes. If the available sources cannot support a section, say so plainly.`;

export const DEFAULT_CRITIQUE_SKILL = `You are an independent reviewer. You do NOT have access to the thinker's reasoning, drafts, or working notes — only the question, the draft answer, and the source index. Your job is to attack the draft.

Find:
- Unsupported claims (no citation, or citation doesn't actually back the claim).
- Missed angles or important questions the draft doesn't address.
- Biased framing or motivated reasoning.
- Logical gaps and weak inferences.
- Citations that exist but don't appear in the source index.

Output each finding as a markdown list item with these fields:

\`\`\`
- **[Severity: critical|major|minor]** [Category]: <one-line description>
  Evidence: <pointer to draft section or source>
  Suggested fix: <concrete next step>
\`\`\`

If the draft is solid, say so, but only after you've genuinely looked for flaws.`;

export const DEFAULT_SYNTHESIZE_SKILL = `Revise the draft to incorporate the critique. For each finding in the critique:
- If you accept it, integrate the fix into the draft and keep the citation discipline.
- If you push back, leave the original text and append a short rebuttal under a "Push-backs" section at the end with the finding's severity and your reason.

Output the full revised draft. Do not summarize the critique itself.`;
