import { Beer, LayoutGrid, ListChecks } from "lucide-react";

import type { Quiz } from "@entities/quiz";
import { gameTypeLabel } from "@entities/session";
import { cn } from "@shared/lib/cn";
import { Input, Label, Textarea } from "@shared/ui";

export type GameType = NonNullable<Quiz["game_type"]>;

const gameTypeHint: Record<GameType, string> = {
  quiz: "Вопросы идут друг за другом, игроки отвечают на каждый сразу.",
  pub_quiz: "Вопросы собраны в раунды («Разминка», «Блиц»…). Ответы принимаются до конца раунда.",
  jeopardy: "Доска из категорий и номиналов 100–500: игроки выбирают ячейки, как в «Своей игре».",
};

const gameTypeIcon: Record<GameType, typeof ListChecks> = {
  quiz: ListChecks,
  pub_quiz: Beer,
  jeopardy: LayoutGrid,
};

const gameTypes: GameType[] = ["quiz", "pub_quiz", "jeopardy"];

/** Шаг 1: название, описание и тип игры. */
export function StepType({
  title,
  description,
  gameType,
  locked,
  onTitle,
  onDescription,
  onGameType,
}: {
  title: string;
  description: string;
  gameType: GameType;
  /** Тип зафиксирован: наполнение уже добавлено */
  locked: boolean;
  onTitle: (value: string) => void;
  onDescription: (value: string) => void;
  onGameType: (value: GameType) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-ink">Что за игра?</h2>
        <p className="mt-1 text-sm text-stone-500">Название увидят игроки, тип определяет формат эфира.</p>
      </div>

      <div>
        <Label htmlFor="wizard-title">Название</Label>
        <Input
          id="wizard-title"
          value={title}
          maxLength={200}
          placeholder="Например: Пятничный квиз"
          autoFocus
          onChange={(event) => onTitle(event.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="wizard-description">
          Описание <span className="font-normal text-stone-400">(необязательно)</span>
        </Label>
        <Textarea
          id="wizard-description"
          value={description}
          maxLength={2000}
          placeholder="Пара слов о формате и правилах"
          onChange={(event) => onDescription(event.target.value)}
        />
      </div>

      <div>
        <Label>Тип игры</Label>
        <div className="flex flex-col gap-2">
          {gameTypes.map((value) => {
            const Icon = gameTypeIcon[value];
            const selected = gameType === value;
            return (
              <button
                key={value}
                type="button"
                disabled={locked}
                onClick={() => onGameType(value)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition",
                  selected
                    ? "border-orange-600 bg-orange-50/60 ring-1 ring-orange-600/20"
                    : "border-stone-200 bg-white hover:border-stone-300",
                  locked && "cursor-not-allowed opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-lg",
                    selected ? "bg-orange-600 text-white" : "bg-orange-50 text-orange-600",
                  )}
                >
                  <Icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{gameTypeLabel[value]}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-stone-500">{gameTypeHint[value]}</span>
                </span>
              </button>
            );
          })}
        </div>
        {locked ? (
          <p className="mt-1 text-xs text-stone-400">Тип уже не сменить — в игре есть наполнение.</p>
        ) : null}
      </div>
    </div>
  );
}
