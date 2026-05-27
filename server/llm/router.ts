import type { DiversityLevel, Role, RoleAssignments } from '@shared/types';
import type { LLMClient, LLMRegistry } from './types';

export function isDegenerate(a: RoleAssignments): boolean {
  return a.thinker.provider === a.critic.provider && a.thinker.model === a.critic.model;
}

export function diversityOf(a: RoleAssignments): DiversityLevel {
  if (a.thinker.provider !== a.critic.provider) return 'green';
  return 'amber';
}

/**
 * Owns role -> client mapping. Hard-rejects degenerate assignments
 * (same provider AND same model) at construction time — the Critic
 * is uncontaminated *only* when it's a meaningfully different model
 * from the Thinker. See plan: "Critic isolation — load-bearing wall".
 */
export class RoleRouter {
  constructor(
    private readonly assignments: RoleAssignments,
    private readonly registry: LLMRegistry,
  ) {
    if (isDegenerate(assignments)) {
      throw new Error(
        'Thinker and Critic cannot use the same provider and model — diversity is load-bearing for Critic isolation.',
      );
    }
  }

  clientFor(role: Role): LLMClient {
    return this.registry[this.assignments[role].provider];
  }

  modelFor(role: Role): string {
    return this.assignments[role].model;
  }

  diversity(): DiversityLevel {
    return diversityOf(this.assignments);
  }
}
