import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { Question } from "@entities/question";
import type { Round, RoundConfig, RoundInput } from "@entities/round";
import { roundLadder } from "@entities/round";
import { cn } from "@shared/lib/cn";
import { Button, Input, useConfirm } from "@shared/ui";

export function JeopardyBoard({
  rounds,
  questions,
  selectedId,
  canEdit,
  onSelectCell,
  onCreateRound,
  onUpdateRound,
  onDeleteRound,
}: {
  rounds: Round[];
  questions: Question[];
  selectedId: string | null;
  canEdit: boolean;
  /** Клик по ячейке: вопрос может отсутствовать — тогда создаём новый */
  onSelectCell: (roundId: string, questionId: string | null, points: number) => void;
  onCreateRound: (title: string) => void;
  onUpdateRound: (roundId: string, input: RoundInput) => void;
  onDeleteRound: (roundId: string) => void;
}) {
  const [newTitle, setNewTitle] = useState("");
  const [editingLadder, setEditingLadder] = useState(false);
  const { confirm, ConfirmModal } = useConfirm();

  const baseLadder = useMemo(() => {
    const first = rounds[0];
    return roundLadder(first?.config as RoundConfig | undefined);
  }, [rounds]);

  const ladder = useMemo(
    () => Array.from(new Set([...baseLadder, ...questions.map((question) => question.points)])).sort((a, b) => a - b),
    [baseLadder, questions],
  );

  const cellOf = (roundId: string, points: number) =>
    questions.find((question) => question.round_id === roundId && question.points === points) ?? null;

  function applyLadder(values: number[]) {
    const sorted = Array.from(new Set(values.filter((value) => value > 0))).sort((a, b) => a - b);
    const config: RoundConfig = { ladder: sorted };
    for (const round of rounds) {
      onUpdateRound(round.id, { title: round.title, mechanic: round.mechanic as RoundInput["mechanic"], config });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {canEdit ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2">
          <div className="text-sm">
            <span className="font-medium text-ink">Сетка: </span>
            <span className="text-stone-600">{ladder.join(" · ")}</span>
          </div>
          <Button tone="ghost" onClick={() => setEditingLadder((value) => !value)}>
            <Pencil size={14} />
            {editingLadder ? "Закрыть" : "Изменить"}
          </Button>
        </div>
      ) : null}

      {editingLadder ? (
        <LadderEditor values={ladder} onSave={applyLadder} onCancel={() => setEditingLadder(false)} />
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1">
          <thead>
            <tr>
              {rounds.map((round) => (
                <th
                  key={round.id}
                  className="min-w-32 rounded-lg bg-stone-900 px-3 py-2 text-left align-top text-sm font-semibold text-stone-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="break-words">{round.title}</span>
                    {canEdit ? (
                      <button
                        type="button"
                        className="shrink-0 rounded-md p-1 text-stone-400 transition hover:bg-white/10 hover:text-red-400"
                        aria-label={`Удалить категорию ${round.title}`}
                        onClick={() => {
                          const count = questions.filter((question) => question.round_id === round.id).length;
                          confirm({
                            title: `Удалить категорию «${round.title}»?`,
                            description:
                              count > 0
                                ? `Категория и ${count} вопросов в ней будут удалены безвозвратно.`
                                : "Категория будет удалена безвозвратно.",
                            onConfirm: () => onDeleteRound(round.id),
                          });
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : null}
                  </div>
                </th>
              ))}
              {canEdit ? (
                <th className="min-w-40 rounded-lg border border-dashed border-stone-300 px-3 py-2 align-top">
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
                          "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-lg border px-2 py-2 transition",
                          selected
                            ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500/30"
                            : cell
                              ? "border-stone-200 bg-white shadow-sm hover:border-stone-300 hover:shadow"
                              : "border-dashed border-stone-300 text-stone-400 hover:border-stone-400 hover:bg-stone-50",
                        )}
                      >
                        <span className={cn("text-lg font-semibold", cell ? "text-ink" : "text-stone-400")}>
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
          Добавьте первую категорию — она станет колонкой на доске зала, а вопросы внутри неё — ячейками сетки.
        </p>
      ) : null}
      <ConfirmModal />
    </div>
  );
}

function LadderEditor({
  values,
  onSave,
  onCancel,
}: {
  values: number[];
  onSave: (values: number[]) => void;
  onCancel: () => void;
}) {
  const [items, setItems] = useState<number[]>(values);

  function update(index: number, raw: string) {
    const value = Number(raw);
    setItems((current) => current.map((item, itemIndex) => (itemIndex === index ? (Number.isNaN(value) ? 0 : value) : item)));
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <p className="mb-3 text-sm font-medium text-ink">Номиналы ячеек</p>
      <div className="flex flex-wrap items-center gap-2">
        {items.map((value, index) => (
          <div key={index} className="flex items-center gap-1">
            <Input
              type="number"
              min={1}
              value={value || ""}
              onChange={(event) => update(index, event.target.value)}
              className="w-24"
            />
            <Button
              tone="ghost"
              aria-label="Удалить номинал"
              disabled={items.length <= 1}
              onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
            >
              <X size={14} />
            </Button>
          </div>
        ))}
        <Button tone="ghost" onClick={() => setItems((current) => [...current, 0])}>
          <Plus size={14} />
          Номинал
        </Button>
      </div>
      <div className="mt-4 flex gap-2">
        <Button onClick={() => onSave(items)}>Сохранить сетку</Button>
        <Button tone="ghost" onClick={onCancel}>
          Отмена
        </Button>
      </div>
    </div>
  );
}
