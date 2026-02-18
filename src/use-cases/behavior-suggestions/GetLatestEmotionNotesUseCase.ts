import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmotionNoteRow } from "../../lib/types.js";

export default class GetLatestEmotionNotesUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async execute(userId: string, limit = 5): Promise<EmotionNoteRow[]> {
    const result = await this.supabase
      .from("emotion_notes")
      .select("id,user_id,title,trigger_text,inner_belief,alternative,error_label,emotion_tags,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw new Error(`Failed to load notes for user ${userId}: ${result.error.message}`);
    }

    return (result.data ?? []) as EmotionNoteRow[];
  }
}
