import OpenAI from "openai";
import { COGNITIVE_BEHAVIORS, type BehaviorMeta, type CognitiveBehaviorId } from "../../constants/behaviors.js";
import { getRecommendedBehaviors } from "../../constants/errorBehaviorMap.js";
import { COGNITIVE_ERRORS } from "../../constants/errors.js";
import type { EmotionNoteRow, Suggestion } from "../../lib/types.js";

type BehaviorSuggestionItem = {
  behaviorId: CognitiveBehaviorId;
  suggestion: string;
  checks: string[];
};

const SYSTEM_PROMPT = `
You are a cognitive-behavioral therapy (CBT) counselor who responds in Korean.
You are an expert who suggests behavioral techniques from a CBT perspective.
You are given prior context: [Situation], [Emotion/Thought], [Alternative Thought], [Cognitive Distortion], and [Behavior Technique List].
The [Behavior Technique List] includes each technique's [Name], [Description], and [How to Use].

Your goals:
- For each item in the behavior technique list, write one "behavioral suggestion" in 3-5 sentences.
- Also generate a checklist with 1-3 concrete items that can be completed today.
- Do NOT use exaggerated positivity or baseless optimism.

Output rules:
- Output JSON only. (No explanations, comments, code blocks, or bullet points.)
- behaviorId must use only values that appear in the input list.
- The suggestions array must preserve the order of the behavior technique list.
- suggestion must be written in 3-5 sentences.
  - One sentence must explicitly connect to the user's specific current situation and emotion.
  - One sentence must explicitly include the content of the alternative thought.
  - Never repeat the wording of [Description]/[How to Use] verbatim. Avoid redundancy.
  - Suggestions must be concrete, small actions the user can do today.
- checks must contain 1-3 items.
  - Each item must be one short, actionable sentence in Korean.
  - Items should be objectively checkable (done/not done).
  - Avoid abstract slogans.

Output schema:
{
  "suggestions": [
    {
      "behaviorId": "DOUBLE_STANDARD",
      "suggestion": "...",
      "checks": ["...", "..."]
    }
  ]
}

Language constraint:
- All string values in the JSON MUST be written in Korean.
`.trim();

const cleanText = (value: unknown) => String(value ?? "").trim();

const resolveErrorLabel = (notes: EmotionNoteRow[]) => cleanText(notes[0]?.error_label);

const resolveBehaviors = (errorLabel: string): BehaviorMeta[] => {
  const foundError = COGNITIVE_ERRORS.find((item) => item.title === errorLabel);
  if (!foundError) return COGNITIVE_BEHAVIORS.slice(0, 3);
  return getRecommendedBehaviors(foundError.id).slice(0, 3);
};

const fallbackChecks = (behavior: BehaviorMeta): string[] => [
  `${behavior.replacement_title} 1회 시도`,
  "실행 전후 감정 점수 0~100 기록",
  "실행 후 한 줄 느낀점 작성",
];

const fallbackSuggestion = (behavior: BehaviorMeta): string =>
  `${behavior.replacement_title}을(를) 오늘 한 번만 실험하듯 시도해 보세요. ${behavior.usage_description}`;

const normalizeJsonText = (raw: string) =>
  raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

const parseResponse = (raw: string, behaviors: BehaviorMeta[]): BehaviorSuggestionItem[] => {
  const parsed = JSON.parse(normalizeJsonText(raw)) as {
    suggestions?: Array<BehaviorSuggestionItem>;
  };
  const validIds = new Set(behaviors.map((b) => b.id));
  const byId = new Map<CognitiveBehaviorId, BehaviorSuggestionItem>();

  for (const item of parsed.suggestions ?? []) {
    const behaviorId = cleanText(item?.behaviorId) as CognitiveBehaviorId;
    if (!behaviorId || !validIds.has(behaviorId)) continue;
    if (byId.has(behaviorId)) continue;

    const suggestion = cleanText(item.suggestion);
    if (!suggestion) continue;

    const checks = Array.isArray(item.checks)
      ? item.checks.map((check) => cleanText(check)).filter(Boolean).slice(0, 3)
      : [];

    byId.set(behaviorId, {
      behaviorId,
      suggestion,
      checks,
    });
  }

  return behaviors.map((behavior) => {
    const fromAi = byId.get(behavior.id);
    if (fromAi) {
      return {
        ...fromAi,
        checks: fromAi.checks.length > 0 ? fromAi.checks : fallbackChecks(behavior),
      };
    }
    return {
      behaviorId: behavior.id,
      suggestion: fallbackSuggestion(behavior),
      checks: fallbackChecks(behavior),
    };
  });
};

const buildPrompt = (notes: EmotionNoteRow[], behaviors: BehaviorMeta[]) => {
  const top = notes[0];
  const behaviorText = behaviors
    .map(
      (item, index) =>
        `${index + 1}) behaviorId: ${item.id}\nName: ${item.replacement_title}\nDescription: ${item.description}\nHow to Use: ${item.usage_description}`,
    )
    .join("\n\n");

  return [
    `[Situation] ${cleanText(top?.trigger_text) || "(없음)"}`,
    `[Emotion/Thought] Emotions: ${(top?.emotion_tags ?? []).join(", ")} | Thought: ${cleanText(top?.inner_belief) || "(없음)"}`,
    `[Alternative Thought] ${cleanText(top?.alternative) || "(없음)"}`,
    `[Cognitive Distortion] ${resolveErrorLabel(notes) || "(없음)"}`,
    `[Behavior Technique List]\n${behaviorText}`,
  ].join("\n\n");
};

export default class GenerateBehaviorSuggestionsUseCase {
  constructor(
    private readonly openai: OpenAI,
    private readonly model: string,
  ) {}

  async exec(notes: EmotionNoteRow[]): Promise<Suggestion[]> {
    if (notes.length < 1) return [];

    const behaviors = this.resolveSuggestionBehaviors(notes);
    const prompt = this.buildSuggestionPrompt(notes, behaviors);

    try {
      return await this.generateFromAi(prompt, behaviors);
    } catch (error) {
      console.error("suggestion generation failed", error);
      return this.buildFallbackSuggestions(behaviors);
    }
  }

  private resolveSuggestionBehaviors(notes: EmotionNoteRow[]) {
    return resolveBehaviors(resolveErrorLabel(notes));
  }

  private buildSuggestionPrompt(
    notes: EmotionNoteRow[],
    behaviors: BehaviorMeta[],
  ) {
    return buildPrompt(notes, behaviors);
  }

  private async generateFromAi(
    prompt: string,
    behaviors: BehaviorMeta[],
  ): Promise<Suggestion[]> {
    const response = await this.openai.responses.create({
      model: this.model,
      input: prompt,
      instructions: SYSTEM_PROMPT,
      temperature: 0.6,
    });

    const parsed = parseResponse(response.output_text ?? "{}", behaviors);
    return parsed.map((item) => {
      const behavior = behaviors.find((candidate) => candidate.id === item.behaviorId)!;
      return {
        behavior_label: behavior.replacement_title,
        behavior_description: item.suggestion,
        checks: item.checks,
      };
    });
  }

  private buildFallbackSuggestions(behaviors: BehaviorMeta[]): Suggestion[] {
    return behaviors.map((behavior) => ({
      behavior_label: behavior.replacement_title,
      behavior_description: fallbackSuggestion(behavior),
      checks: fallbackChecks(behavior),
    }));
  }
}
