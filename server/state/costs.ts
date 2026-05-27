import fs from 'node:fs/promises';
import path from 'node:path';
import { AppStateSchema, type CostRunSchema } from './schema';
import type { z } from 'zod';

export type CostRun = z.infer<typeof CostRunSchema>;

const STATE_FILE = path.join('.claude', 'app-state.json');

export async function recordCost(projectDir: string, run: CostRun): Promise<void> {
  const file = path.join(projectDir, STATE_FILE);
  const raw = await fs.readFile(file, 'utf-8');
  const state = AppStateSchema.parse(JSON.parse(raw));
  state.costs.runs.push(run);
  await fs.writeFile(file, JSON.stringify(state, null, 2));
}

export interface CostSummary {
  totalUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  runs: CostRun[];
}

export async function readCostSummary(projectDir: string): Promise<CostSummary> {
  const file = path.join(projectDir, STATE_FILE);
  const raw = await fs.readFile(file, 'utf-8');
  const state = AppStateSchema.parse(JSON.parse(raw));
  const runs = state.costs.runs;
  return {
    totalUsd: runs.reduce((sum, r) => sum + r.costUsd, 0),
    totalInputTokens: runs.reduce((sum, r) => sum + r.inputTokens, 0),
    totalOutputTokens: runs.reduce((sum, r) => sum + r.outputTokens, 0),
    runs,
  };
}
