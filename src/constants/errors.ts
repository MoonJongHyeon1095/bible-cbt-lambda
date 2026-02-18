export const COGNITIVE_ERROR_ID = {
  ALL_OR_NOTHING: "ALL_OR_NOTHING",
  OVERGENERALIZATION: "OVERGENERALIZATION",
  MENTAL_FILTER: "MENTAL_FILTER",
  DISCOUNTING_POSITIVE: "DISCOUNTING_POSITIVE",
  JUMPING_TO_CONCLUSIONS: "JUMPING_TO_CONCLUSIONS",
  MAGNIFICATION_MINIMIZATION: "MAGNIFICATION_MINIMIZATION",
  EMOTIONAL_REASONING: "EMOTIONAL_REASONING",
  SHOULD_STATEMENTS: "SHOULD_STATEMENTS",
  LABELING: "LABELING",
  PERSONALIZATION: "PERSONALIZATION",
} as const;

export type CognitiveErrorId =
  (typeof COGNITIVE_ERROR_ID)[keyof typeof COGNITIVE_ERROR_ID];

export const COGNITIVE_ERRORS = [
  { id: COGNITIVE_ERROR_ID.ALL_OR_NOTHING, title: "전부 아니면 전무 사고", description: "흑백논리, 극단적 사고." },
  { id: COGNITIVE_ERROR_ID.OVERGENERALIZATION, title: "과잉일반화", description: "한 번의 경험을 모든 것에 적용." },
  { id: COGNITIVE_ERROR_ID.MENTAL_FILTER, title: "정신적 여과", description: "부정적인 것만 보고 긍정은 무시." },
  { id: COGNITIVE_ERROR_ID.DISCOUNTING_POSITIVE, title: "긍정 무시", description: "긍정적 경험을 평가절하." },
  { id: COGNITIVE_ERROR_ID.JUMPING_TO_CONCLUSIONS, title: "성급한 결론", description: "근거 없이 부정적으로 해석." },
  { id: COGNITIVE_ERROR_ID.MAGNIFICATION_MINIMIZATION, title: "확대와 축소", description: "문제 과장/장점 축소." },
  { id: COGNITIVE_ERROR_ID.EMOTIONAL_REASONING, title: "감정적 추론", description: "감정을 사실로 믿음." },
  { id: COGNITIVE_ERROR_ID.SHOULD_STATEMENTS, title: "당위적 진술", description: "반드시/절대 같은 경직된 기준." },
  { id: COGNITIVE_ERROR_ID.LABELING, title: "이름 붙이기", description: "자기/타인에 부정적 꼬리표." },
  { id: COGNITIVE_ERROR_ID.PERSONALIZATION, title: "개인화", description: "모든 것을 자신 탓으로 돌림." },
] as const;
