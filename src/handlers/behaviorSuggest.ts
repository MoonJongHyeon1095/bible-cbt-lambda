import type { ScheduledEvent } from "aws-lambda";
import { createOpenAiClient, createSupabaseAdmin } from "../lib/clients.js";
import { getEnv } from "../lib/env.js";
import { kstDayRangeUtc } from "../lib/time.js";
import GenerateBehaviorSuggestionsUseCase from "../use-cases/behavior-suggestions/GenerateBehaviorSuggestionsUseCase.js";
import GetLatestEmotionNotesUseCase from "../use-cases/behavior-suggestions/GetLatestEmotionNotesUseCase.js";
import GetRecentlySignedInUsersUseCase from "../use-cases/behavior-suggestions/GetRecentlySignedInUsersUseCase.js";
import HasTodayAutoSuggestionsUseCase from "../use-cases/behavior-suggestions/HasTodayAutoSuggestionsUseCase.js";
import SaveBehaviorSuggestionsUseCase from "../use-cases/behavior-suggestions/SaveBehaviorSuggestionsUseCase.js";

export const handler = async (_event: ScheduledEvent) => {
  const env = getEnv();
  const supabase = createSupabaseAdmin(env);
  const openai = createOpenAiClient(env);

  const getUsersUseCase = new GetRecentlySignedInUsersUseCase(supabase);
  const getNotesUseCase = new GetLatestEmotionNotesUseCase(supabase);
  const hasTodaySuggestionsUseCase = new HasTodayAutoSuggestionsUseCase(supabase);
  const generateSuggestionsUseCase = new GenerateBehaviorSuggestionsUseCase(
    openai,
    env.OPENAI_MODEL,
  );
  const saveSuggestionsUseCase = new SaveBehaviorSuggestionsUseCase(supabase);

  const sevenDaysAgoIso = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const { startIso, endIso } = kstDayRangeUtc();
  const users = await getUsersUseCase.execute(sevenDaysAgoIso);

  let processed = 0;
  let skipped = 0;

  for (const user of users) {
    try {
      const notes = await getNotesUseCase.execute(user.id, 5);
      if (notes.length < 1) {
        skipped += 1;
        continue;
      }

      const exists = await hasTodaySuggestionsUseCase.execute(
        user.id,
        startIso,
        endIso,
      );
      if (exists) {
        skipped += 1;
        continue;
      }

      const suggestions = await generateSuggestionsUseCase.execute(notes);
      if (suggestions.length < 1) {
        skipped += 1;
        continue;
      }

      const saved = await saveSuggestionsUseCase.execute(user.id, suggestions);
      console.log(
        JSON.stringify({
          tag: "behavior_suggestions_saved",
          user_id: user.id,
          note_count: notes.length,
          suggestion_count: suggestions.length,
          detail_ids: saved.detailIds,
          checks_inserted: saved.checksInserted,
        }),
      );
      processed += 1;
    } catch (error) {
      console.error("user batch failed", user.id, error);
      skipped += 1;
    }
  }

  console.log(
    JSON.stringify({
      users_scanned: users.length,
      users_processed: processed,
      users_skipped: skipped,
      window_start: sevenDaysAgoIso,
      day_start_kst_utc: startIso,
      day_end_kst_utc: endIso,
    }),
  );
};
