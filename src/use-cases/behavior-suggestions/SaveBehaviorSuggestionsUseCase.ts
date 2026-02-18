import type { SupabaseClient } from "@supabase/supabase-js";
import type { Suggestion } from "../../lib/types.js";

export default class SaveBehaviorSuggestionsUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async execute(
    userId: string,
    suggestions: Suggestion[],
  ): Promise<{
    detailIds: number[];
    checksInserted: number;
  }> {
    const detailIds: number[] = [];
    let checksInserted = 0;

    for (const suggestion of suggestions) {
      const detailInsert = await this.supabase
        .from("emotion_behavior_details")
        .insert({
          user_id: userId,
          device_id: null,
          behavior_label: suggestion.behavior_label,
          behavior_description: suggestion.behavior_description,
          is_pinned: false,
        })
        .select("id")
        .maybeSingle();

      if (detailInsert.error || !detailInsert.data) {
        throw new Error(
          `Failed to insert detail for user ${userId}: ${detailInsert.error?.message ?? "no data"}`,
        );
      }

      const detailId = detailInsert.data.id;
      detailIds.push(detailId);
      if (suggestion.checks.length < 1) continue;
      const checksPayload = suggestion.checks.map((check, index) => ({
        behavior_detail_id: detailId,
        user_id: userId,
        device_id: null,
        check_label: check,
        sort_order: index,
      }));

      const checksInsert = await this.supabase
        .from("emotion_behavior_checks")
        .insert(checksPayload);

      if (checksInsert.error) {
        throw new Error(
          `Failed to insert checks for user ${userId}: ${checksInsert.error.message}`,
        );
      }
      checksInserted += checksPayload.length;
    }

    return { detailIds, checksInserted };
  }
}
