import type { ModerationField, ModerationFlagStatus } from "../api/moderation";

export const moderationFieldLabel: Record<ModerationField, string> = {
  quiz_title: "Название игры",
  quiz_description: "Описание игры",
  question_text: "Текст вопроса",
  question_category: "Категория вопроса",
  round_title: "Название раунда",
  option_text: "Вариант ответа",
  text_answer: "Текстовый ответ",
};

export const moderationStatusLabel: Record<ModerationFlagStatus, string> = {
  open: "Новый",
  reviewed: "Проверен",
  dismissed: "Ложное",
};
