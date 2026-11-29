import { api, call } from "@shared/api";

import type { components } from "@shared/api/generated/schema";

export type StopWord = components["schemas"]["StopWord"];
export type StopWordList = components["schemas"]["StopWordList"];
export type ModerationFlag = components["schemas"]["ModerationFlag"];
export type ModerationFlagList = components["schemas"]["ModerationFlagList"];
export type ModerationFlagStatus = components["schemas"]["ModerationFlagStatus"];
export type ModerationField = components["schemas"]["ModerationField"];
export type ModerationScanResult = components["schemas"]["ModerationScanResult"];
export type QuizModerationFlag = components["schemas"]["QuizModerationFlag"];
export type RestoredQuestion = components["schemas"]["RestoredQuestion"];

export const moderationKeys = {
  all: ["moderation"] as const,
  stopWords: (query: { limit: number; offset: number; q: string }) =>
    [...moderationKeys.all, "stop-words", query] as const,
  flags: (query: { limit: number; offset: number; status: string }) =>
    [...moderationKeys.all, "flags", query] as const,
  quizFlags: (quizId: string) => [...moderationKeys.all, "quiz-flags", quizId] as const,
};

export function listStopWords(query: { limit: number; offset: number; q: string }) {
  return call<StopWordList>(() =>
    api.GET("/api/v1/moderation/stop-words", {
      params: { query: { limit: query.limit, offset: query.offset, q: query.q || undefined } },
    }),
  );
}

export function createStopWord(word: string) {
  return call<StopWord>(() => api.POST("/api/v1/moderation/stop-words", { body: { word } }));
}

export function deleteStopWord(stopWordId: string) {
  return call<void>(() =>
    api.DELETE("/api/v1/moderation/stop-words/{stopWordId}", {
      params: { path: { stopWordId } },
    }),
  );
}

export function listModerationFlags(query: { limit: number; offset: number; status: string }) {
  const statuses = query.status ? ([query.status] as ModerationFlagStatus[]) : undefined;
  return call<ModerationFlagList>(() =>
    api.GET("/api/v1/moderation/flags", {
      params: { query: { limit: query.limit, offset: query.offset, status: statuses } },
    }),
  );
}

export function resolveModerationFlag(flagId: string, status: ModerationFlagStatus) {
  return call<ModerationFlag>(() =>
    api.PATCH("/api/v1/moderation/flags/{flagId}", {
      params: { path: { flagId } },
      body: { status },
    }),
  );
}

export function runModerationScan() {
  return call<ModerationScanResult>(() => api.POST("/api/v1/moderation/scan"));
}

export function listQuizModerationFlags(quizId: string) {
  return call<QuizModerationFlag[]>(() =>
    api.GET("/api/v1/quizzes/{quizId}/moderation-flags", {
      params: { path: { quizId } },
    }),
  );
}

export function restoreModerationQuestion(questionId: string) {
  return call<RestoredQuestion>(() =>
    api.POST("/api/v1/moderation/questions/{questionId}/restore", {
      params: { path: { questionId } },
    }),
  );
}
