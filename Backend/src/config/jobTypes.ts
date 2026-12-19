export interface JobTypeConfig {
  steps: string[];
  requiresFile: boolean;
  concurrency: number;
  maxAttempts: number;
}

// Adding a new job type starts here: list its steps and settings.
export const JOB_TYPES: Record<string, JobTypeConfig> = {
  echo: {
    steps: ["step_one", "step_two", "step_three"],
    requiresFile: false,
    concurrency: 5,
    maxAttempts: 3,
  },
};

export function isJobType(value: string): boolean {
  return Object.hasOwn(JOB_TYPES, value);
}