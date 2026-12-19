import { echoHandlers } from "./handlers/echo";
import type { StepHandler } from "./types";

// job type -> step name -> handler function
const registry: Record<string, Record<string, StepHandler>> = {
  echo: echoHandlers,
};

export function getHandler(jobType: string, stepName: string): StepHandler {
  const handler = registry[jobType]?.[stepName];
  if (!handler) {
    throw new Error(`No handler registered for ${jobType}/${stepName}`);
  }
  return handler;
}