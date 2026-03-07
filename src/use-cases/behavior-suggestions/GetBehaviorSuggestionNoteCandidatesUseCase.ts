import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmotionNoteRow } from "../../lib/types.js";

type CandidateRpcParams = {
  p_last_sign_in_since: string;
  p_day_start: string;
  p_day_end: string;
};

export default class GetBehaviorSuggestionNoteCandidatesUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async exec(
    lastSignInSinceIso: string,
    dayStartIso: string,
    dayEndIso: string,
  ): Promise<EmotionNoteRow[]> {
    this.validateIso(lastSignInSinceIso, "lastSignInSinceIso");
    this.validateIso(dayStartIso, "dayStartIso");
    this.validateIso(dayEndIso, "dayEndIso");

    const params = this.buildRpcParams(
      lastSignInSinceIso,
      dayStartIso,
      dayEndIso,
    );

    return this.fetchCandidates(params);
  }

  private validateIso(value: string, label: string) {
    const time = new Date(value).getTime();
    if (Number.isNaN(time)) {
      throw new Error(`Invalid ${label}: ${value}`);
    }
  }

  private buildRpcParams(
    lastSignInSinceIso: string,
    dayStartIso: string,
    dayEndIso: string,
  ): CandidateRpcParams {
    return {
      p_last_sign_in_since: lastSignInSinceIso,
      p_day_start: dayStartIso,
      p_day_end: dayEndIso,
    };
  }

  private async fetchCandidates(
    params: CandidateRpcParams,
  ): Promise<EmotionNoteRow[]> {
    const result = await this.supabase.rpc(
      "get_behavior_suggestion_note_candidates",
      params,
    );

    if (result.error) {
      throw new Error(
        `Failed to load behavior suggestion note candidates: ${result.error.message}`,
      );
    }

    return (result.data ?? []) as EmotionNoteRow[];
  }
}
