import type { SupabaseClient } from "@supabase/supabase-js";

export default class HasTodayAutoSuggestionsUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async execute(userId: string, startIso: string, endIso: string): Promise<boolean> {
    const result = await this.supabase
      .from("emotion_behavior_details")
      .select("id")
      .eq("user_id", userId)
      .eq("is_pinned", false)
      .gte("created_at", startIso)
      .lt("created_at", endIso)
      .limit(1);

    if (result.error) {
      throw new Error(
        `Failed to check existing suggestions for user ${userId}: ${result.error.message}`,
      );
    }

    return (result.data ?? []).length > 0;
  }
}
