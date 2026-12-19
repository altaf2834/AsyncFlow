import type { StepHandler } from "../types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function makeStep(name: string): StepHandler {
  return async ({ run, log }) => {
    await log("info", `Working on ${name}...`);
    await sleep(1500);

    // Lets you test retries and failure: input {"failAtStep": "step_two"}
    if (run.input.failAtStep === name) {
      throw new Error(`Simulated failure in ${name}`);
    }

    await log("info", `Finished ${name}`);
  };
}

export const echoHandlers: Record<string, StepHandler> = {
  step_one: makeStep("step_one"),
  step_two: makeStep("step_two"),
  step_three: makeStep("step_three"),
};