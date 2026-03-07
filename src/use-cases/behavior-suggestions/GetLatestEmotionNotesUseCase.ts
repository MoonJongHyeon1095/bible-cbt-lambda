import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmotionNoteRow } from "../../lib/types.js";

export default class GetLatestEmotionNotesUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async exec(userId: string, limit = 5): Promise<EmotionNoteRow[]> {
    this.validateLimit(limit);
    return this.fetchNotes(userId, limit);
  }

  private validateLimit(limit: number) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error(`Invalid limit: ${limit}`);
    }
  }

  private async fetchNotes(
    userId: string,
    limit: number,
  ): Promise<EmotionNoteRow[]> {
    const result = await this.supabase
      .from("emotion_notes")
      .select("id,user_id,title,trigger_text,inner_belief,alternative,error_label,emotion_tags,created_at,emotion_type")
      .eq("user_id", userId)
      .neq("emotion_type", "positive")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw new Error(`Failed to load notes for user ${userId}: ${result.error.message}`);
    }

    return (result.data ?? []) as EmotionNoteRow[];
  }
}
