import { startRun, WorkflowsApiError } from "@lovable.dev/workflows-sdk";
import { matchSimulator } from "./workflows/match-simulator";

/** Starts the background run for one admin start or resume. Returns a message when it could not start. */
export async function startSimulatorRun(generation: number): Promise<string | null> {
  try {
    await startRun(
      matchSimulator,
      { matchId: "demo", generation },
      { idempotencyKey: `match-simulator:demo:${generation}` },
    );
    return null;
  } catch (error) {
    console.error("Simulator run could not start", error);
    const type = error instanceof WorkflowsApiError ? error.constructor.name : "";
    if (type === "WorkflowNotPublishedError")
      return "The simulator runs on the published app only after it has been published. Publish the app, then start it again.";
    if (type === "PreviewBuildingError" || type === "WorkflowNotInBuildError" || type === "DraftNotReadyError")
      return "The preview is still preparing the simulator. Try again in a moment.";
    if (type === "RunLimitReachedError")
      return "This workspace has used its background runs for the period, so the simulator cannot start.";
    return "The simulator could not be started. Nothing was changed; please try again.";
  }
}
