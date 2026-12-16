import type { AssistantSession, PlanRef } from "@/lib/ai/assistant";
import { getSupabaseAdmin } from "./server";

type AssistantSessionRow = {
  messages: AssistantSession["messages"];
  summary: string;
  compacted_count: number;
};

const PLAN_COLUMN: Record<PlanRef["type"], "report_id" | "online_plan_id"> = {
  offline: "report_id",
  online: "online_plan_id",
};

export const EMPTY_SESSION: AssistantSession = { messages: [], summary: "", compactedCount: 0 };

export async function loadAssistantSession(
  userId: string,
  plan: PlanRef,
): Promise<AssistantSession> {
  const { data, error } = await getSupabaseAdmin()
    .from("assistant_sessions")
    .select("messages, summary, compacted_count")
    .eq("user_id", userId)
    .eq(PLAN_COLUMN[plan.type], plan.id)
    .maybeSingle<AssistantSessionRow>();

  if (error) {
    throw new Error(`Failed to load assistant session: ${error.message}`);
  }
  if (!data) return EMPTY_SESSION;
  return {
    messages: data.messages,
    summary: data.summary,
    compactedCount: data.compacted_count,
  };
}

export async function saveAssistantSession(
  userId: string,
  plan: PlanRef,
  session: AssistantSession,
): Promise<void> {
  const column = PLAN_COLUMN[plan.type];
  const { error } = await getSupabaseAdmin()
    .from("assistant_sessions")
    .upsert(
      {
        user_id: userId,
        [column]: plan.id,
        messages: session.messages,
        summary: session.summary,
        compacted_count: session.compactedCount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: `user_id,${column}` },
    );

  if (error) {
    throw new Error(`Failed to save assistant session: ${error.message}`);
  }
}

export async function deleteAssistantSession(userId: string, plan: PlanRef): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("assistant_sessions")
    .delete()
    .eq("user_id", userId)
    .eq(PLAN_COLUMN[plan.type], plan.id);

  if (error) {
    throw new Error(`Failed to delete assistant session: ${error.message}`);
  }
}
