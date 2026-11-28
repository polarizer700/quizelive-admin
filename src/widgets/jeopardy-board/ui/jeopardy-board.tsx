import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import type { Question } from "@entities/question";
import type { Round } from "@entities/round";
import { cn } from "@shared/lib/cn";
import { Button, Input } from "@shared/ui";

// Стандартная лесенка номиналов, как на экране зала.
const DEFAULT_LADDER = [100, 200, 300, 400, 500];

export function JeopardyBoard({
  rounds,
  questions,
  selectedId,
  canEdit,
  onSelectCell,
  onCreateRound,
  onDeleteRound,
}: {
  rounds: Round[];
  questions: Question[];
  selectedId: string | null;
  canEdit: boolean;
  /** Клик по ячейке: вопрос может отсутствовать — тогда создаём новый */
  onSelectCell: (roundId: string, questionId: string | null, points: number) => void;
  onCreateRound: (title: string) => void;
  onDeleteRound: (roundId: string) => void;
}) {
  const [newTitle, setNewTitle] = useState("");

  const ladder = Array.from(new Set([...DEFAULT_LADDER, ...questions.map((question) => question.points)])).sort(
    (a, b) => a - b,
  );

  const cellOf = (roundId: string, points: number) =>
    questions.find((question) => question.round_id === roundId && question.points === points) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1">
          <thead>
            <tr>
              {rounds.map((round) => (
                <th
                  key={round.id}
                  className="min-w-32 rounded-xl border-[3px] border-ink bg-ink px-3 py-2 text-left align-top text-sm font-bold uppercase tracking-wide text-acid"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="break-words">{round.title}</span>
                    {canEdit ? (
                      <button
                        type="button"
                        className="shrink-0 rounded-md p-1 text-stone-400 transition hover:bg-white/10 hover:text-pink"
                        aria-label={`Удалить категорию ${round.title}`}
                        onClick={() => {
                          const count = questions.filter((question) => question.round_id === round.id).length;
                          const message =
                            count > 0
                              ? `Удалить категорию «${round.title}» и ${count} вопросов в ней?`
                              : `Удалить категорию «${round.title}»?`;
                          if (window.confirm(message)) onDeleteRound(round.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : null}
                  </div>
                </th>
              ))}
              {canEdit ? (
                <th className="min-w-40 rounded-xl border-[3px] border-dashed border-stone-300 px-3 py-2 align-top">
                  <form
                    className="flex gap-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const title = newTitle.trim();
                      if (!title) return;
                      onCreateRound(title);
                      setNewTitle("");
                    }}
                  >
                    <Input
                      value={newTitle}
                      onChange={(event) => setNewTitle(event.target.value)}
                      placeholder="Новая категория"
                      maxLength={100}
                    />
                    <Button tone="ghost" type="submit" disabled={!newTitle.trim()} aria-label="Добавить категорию">
                      <Plus size={16} />
                    </Button>
                  </form>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {ladder.map((points) => (
              <tr key={points}>
                {rounds.map((round) => {
                  const cell = cellOf(round.id, points);
                  const selected = cell !== null && cell.id === selectedId;

                  return (
                    <td key={round.id}>
                      <button
                        type="button"
                        disabled={!canEdit && !cell}
                        onClick={() => onSelectCell(round.id, cell?.id ?? null, points)}
                        className={cn(
                          "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl border-[3px] px-2 py-2 transition",
                          selected
                            ? "border-orange-400 bg-orange-50 shadow-sm"
                            : cell
                              ? "border-ink bg-white shadow-[3px_3px_0_#111] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#111]"
                              : "border-dashed border-stone-300 text-stone-400 hover:border-stone-400 hover:bg-white/60",
                        )}
                      >
                        <span className={cn("text-lg font-black", cell ? "text-ink" : "text-stone-400")}>
                          {points}
                        </span>
                        {cell ? (
                          <span className="flex w-full items-center justify-center gap-1 text-xs text-stone-500">
                            <Check size={12} className="shrink-0 text-green-600" />
                            <span className="truncate">{cell.text}</span>
                          </span>
                        ) : canEdit ? (
                          <Plus size={14} />
                        ) : null}
                      </button>
                    </td>
                  );
                })}
                {canEdit ? <td /> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rounds.length === 0 ? (
        <p className="text-sm text-stone-500">
          Добавьте первую категорию — она станет колонкой на доске зала, а вопросы внутри неё — ячейками 100–500.
        </p>
      ) : null}
    </div>
  );
}
