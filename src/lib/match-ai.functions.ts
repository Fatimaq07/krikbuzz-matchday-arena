import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Signed-in fans only: an answer grounded in the stored match records. Nothing is saved. */
export const askMatchAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      matchId: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
      mode: z.enum(["question", "summary", "last_ball", "stats", "commentary", "insight"]),
      question: z.string().trim().max(500).default(""),
    }),
  )
  .handler(async ({ data }) => {
    if (data.mode === "question" && !data.question)
      return { ok: false as const, error: "Type a question first." };
    const { answerMatchQuestion } = await import("./match-ai.server");
    return answerMatchQuestion(data.matchId, data.mode, data.question);
  });
