import type { ScheduledEvent } from "aws-lambda";
import { createOpenAiClient, createSupabaseAdmin } from "./lib/clients.js";
import { getEnv } from "./lib/env.js";
import { kstDayRangeUtc } from "./lib/time.js";
import GenerateBehaviorSuggestionsUseCase from "./use-cases/behavior-suggestions/GenerateBehaviorSuggestionsUseCase.js";
import GetBehaviorSuggestionNoteCandidatesUseCase from "./use-cases/behavior-suggestions/GetBehaviorSuggestionNoteCandidatesUseCase.js";
import SaveBehaviorSuggestionsUseCase from "./use-cases/behavior-suggestions/SaveBehaviorSuggestionsUseCase.js";

export const handler = async (_event: ScheduledEvent) => {
  const env = getEnv();
  const supabase = createSupabaseAdmin(env);
  const openai = createOpenAiClient(env);

  const getCandidateNotesUseCase =
    new GetBehaviorSuggestionNoteCandidatesUseCase(supabase);
  const generateSuggestionsUseCase = new GenerateBehaviorSuggestionsUseCase(
    openai,
    env.OPENAI_MODEL,
  );
  const saveSuggestionsUseCase = new SaveBehaviorSuggestionsUseCase(supabase);

  const sevenDaysAgoIso = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const { startIso, endIso } = kstDayRangeUtc();

  // 1. 최근 로그인 + 오늘 자동 제안 없음 + 최신 부정 감정 노트 존재 조건을 만족하는 후보 노트를 한 번에 조회한다.
  const candidateNotes = await getCandidateNotesUseCase.exec(
    sevenDaysAgoIso,
    startIso,
    endIso,
  );

  let processed = 0;
  let skipped = 0;

  for (const note of candidateNotes) {
    try {
      // 2. 후보 노트는 RPC 단계에서 이미 최신 부정 감정 노트 1건으로 정리되어 있다.
      const suggestions = await generateSuggestionsUseCase.exec([note]);
      if (suggestions.length < 1) {
        skipped += 1;
        continue;
      }

      // 3. 생성한 행동 제안과 체크리스트를 저장한다.
      const saved = await saveSuggestionsUseCase.exec(
        note.user_id,
        suggestions,
      );
      console.log(
        JSON.stringify({
          tag: "behavior_suggestions_saved",
          user_id: note.user_id,
          note_count: 1,
          suggestion_count: suggestions.length,
          detail_ids: saved.detailIds,
          checks_inserted: saved.checksInserted,
        }),
      );
      processed += 1;
    } catch (error) {
      console.error("user batch failed", note.user_id, error);
      skipped += 1;
    }
  }

  // 4. 배치 실행 결과를 요약 로그로 남긴다.
  console.log(
    JSON.stringify({
      candidate_notes: candidateNotes.length,
      users_processed: processed,
      users_skipped: skipped,
      window_start: sevenDaysAgoIso,
      day_start_kst_utc: startIso,
      day_end_kst_utc: endIso,
    }),
  );
};
