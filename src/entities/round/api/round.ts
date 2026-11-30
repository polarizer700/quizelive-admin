import { api, call } from "@shared/api";

import type { components } from "@shared/api/generated/schema";

export type Round = components["schemas"]["Round"];
export type RoundInput = components["schemas"]["RoundInput"];
export type RoundMechanic = components["schemas"]["RoundMechanic"];

export const roundKeys = {
  list: (quizId: string) => ["rounds", quizId] as const,
};

export const roundMechanicLabel: Record<RoundMechanic, string> = {
  standard: "Стандартный",
  matching: "Сопоставление",
  blitz: "Блиц",
  board_column: "Колонка доски",
};

// Механики, доступные для типа игры — зеркало entity.MechanicAllowed на бэкенде.
export function mechanicsForGameType(gameType: string): RoundMechanic[] {
  switch (gameType) {
    case "pub_quiz":
      return ["standard", "matching", "blitz"];
    case "jeopardy":
      return ["board_column"];
    default:
      return ["standard"];
  }
}

export function defaultMechanic(gameType: string): RoundMechanic {
  return gameType === "jeopardy" ? "board_column" : "standard";
}

export type RoundConfig = { ladder?: number[] };

const DEFAULT_LADDER = [100, 200, 300, 400, 500];

export function roundLadder(config?: RoundConfig | null): number[] {
  const ladder = config?.ladder;
  if (Array.isArray(ladder) && ladder.length > 0 && ladder.every((value) => typeof value === "number" && value > 0)) {
    return [...ladder].sort((a, b) => a - b);
  }
  return [...DEFAULT_LADDER];
}

export function listRounds(quizId: string) {
  return call<Round[]>(() =>
    api.GET("/api/v1/quizzes/{quizId}/rounds", {
      params: { path: { quizId } },
    }),
  );
}

export function createRound(quizId: string, body: RoundInput) {
  return call<Round>(() =>
    api.POST("/api/v1/quizzes/{quizId}/rounds", {
      params: { path: { quizId } },
      body,
    }),
  );
}

export function updateRound(quizId: string, roundId: string, body: RoundInput) {
  return call<Round>(() =>
    api.PATCH("/api/v1/quizzes/{quizId}/rounds/{roundId}", {
      params: { path: { quizId, roundId } },
      body,
    }),
  );
}

export function deleteRound(quizId: string, roundId: string) {
  return call<void>(() =>
    api.DELETE("/api/v1/quizzes/{quizId}/rounds/{roundId}", {
      params: { path: { quizId, roundId } },
    }),
  );
}

export function reorderRounds(quizId: string, roundIds: string[]) {
  return call<Round[]>(() =>
    api.POST("/api/v1/quizzes/{quizId}/rounds/reorder", {
      params: { path: { quizId } },
      body: { round_ids: roundIds },
    }),
  );
}
