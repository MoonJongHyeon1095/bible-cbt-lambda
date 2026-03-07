export type AuthUserRow = {
  id: string;
  last_sign_in_at: string | null;
};

export type EmotionNoteRow = {
  id: number;
  user_id: string;
  title: string | null;
  trigger_text: string | null;
  inner_belief: string | null;
  alternative: string | null;
  error_label: string | null;
  emotion_tags: string[] | null;
  emotion_type: "positive" | "negative" | null;
  created_at: string;
};

export type Suggestion = {
  behavior_label: string;
  behavior_description: string;
  checks: string[];
};
