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

// Сколько осталось на исправление до скрытия вопроса — для бейджей и таблиц.
export function formatDeadlineLeft(deadlineIso: string): string {
  const left = new Date(deadlineIso).getTime() - Date.now();
  if (left <= 0) return "дедлайн истёк";

  const minutes = Math.floor(left / 60_000);
  if (minutes < 60) return `осталось ${minutes} мин`;

  const hours = Math.floor(minutes / 60);
  return `осталось ${hours} ч ${minutes % 60} мин`;
}

// Дедлайн уже истёк — вопрос вот-вот скроется эскалацией.
export function isDeadlineExpired(deadlineIso: string): boolean {
  return new Date(deadlineIso).getTime() <= Date.now();
}
