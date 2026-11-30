import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import type { Question } from "@entities/question";
import {
  mechanicsForGameType,
  roundMechanicLabel,
  type Round,
  type RoundInput,
  type RoundMechanic,
} from "@entities/round";
import { cn } from "@shared/lib/cn";
import { Button, Input, Select, useConfirm } from "@shared/ui";
import { QuestionList } from "@widgets/question-list";

export function RoundsPanel({
  rounds,
  questions,
  gameType,
  selectedId,
  canEdit,
  onSelectQuestion,
  onNewQuestion,
  onReorderQuestions,
  onCreateRound,
  onUpdateRound,
  onDeleteRound,
  onReorderRounds,
}: {
  rounds: Round[];
  questions: Question[];
  gameType: string;
  selectedId: string | null;
  canEdit: boolean;
  onSelectQuestion: (id: string) => void;
  onNewQuestion: (roundId: string) => void;
  onReorderQuestions: (roundId: string, ids: string[]) => void;
  onCreateRound: (input: RoundInput) => void;
  onUpdateRound: (roundId: string, input: RoundInput) => void;
  onDeleteRound: (roundId: string) => void;
  onReorderRounds: (ids: string[]) => void;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const { confirm, ConfirmModal } = useConfirm();

  const mechanics = mechanicsForGameType(gameType);

  const moveRound = (roundId: string, direction: -1 | 1) => {
    const ids = rounds.map((round) => round.id);
    const index = ids.indexOf(roundId);
    const target = index + direction;
    const current = ids[index];
    const other = ids[target];
    if (current === undefined || other === undefined) return;
    ids[index] = other;
    ids[target] = current;
    onReorderRounds(ids);
  };

  return (
    <div className="flex flex-col gap-3">
      {rounds.map((round, index) => {
        const roundQuestions = questions.filter((question) => question.round_id === round.id);
        const isCollapsed = collapsed[round.id] ?? false;

        return (
          <section key={round.id} className="rounded-xl border border-stone-200 bg-white">
            <header className="flex flex-wrap items-center gap-2 px-3 py-2">
              <button
                type="button"
                className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                aria-label={isCollapsed ? "Развернуть раунд" : "Свернуть раунд"}
                onClick={() => setCollapsed((current) => ({ ...current, [round.id]: !isCollapsed }))}
              >
                {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              </button>
              <button
                type="button"
                className="min-w-0 text-left text-sm font-semibold text-ink"
                onClick={() => setCollapsed((current) => ({ ...current, [round.id]: !isCollapsed }))}
              >
                {index + 1}. {round.title}
              </button>
              <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                {roundMechanicLabel[round.mechanic as RoundMechanic] ?? round.mechanic}
              </span>
              <span className="shrink-0 text-xs text-stone-500">
                {round.questions_count} вопр.
              </span>
              {canEdit ? (
                <div className="ml-auto flex items-center gap-1">
                  <Button tone="ghost" aria-label="Раунд выше" disabled={index === 0} onClick={() => moveRound(round.id, -1)}>
                    <ChevronUp size={14} />
                  </Button>
                  <Button
                    tone="ghost"
                    aria-label="Раунд ниже"
                    disabled={index === rounds.length - 1}
                    onClick={() => moveRound(round.id, 1)}
                  >
                    <ChevronDown size={14} />
                  </Button>
                  <Button tone="ghost" aria-label="Переименовать раунд" onClick={() => setEditingId(round.id)}>
                    <Pencil size={14} />
                  </Button>
                  <Button
                    tone="ghost"
                    aria-label="Удалить раунд"
                    onClick={() =>
                      confirm({
                        title: `Удалить раунд «${round.title}»?`,
                        description:
                          round.questions_count > 0
                            ? `Раунд и ${round.questions_count} вопросов в нём будут удалены безвозвратно.`
                            : "Раунд будет удалён безвозвратно.",
                        onConfirm: () => onDeleteRound(round.id),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ) : null}
            </header>

            {editingId === round.id ? (
              <RoundEditForm
                round={round}
                mechanics={mechanics}
                onSubmit={(input) => {
                  onUpdateRound(round.id, input);
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : null}

            {!isCollapsed ? (
              <div className="flex flex-col gap-2 border-t border-stone-100 px-3 py-3">
                <QuestionList
                  questions={roundQuestions}
                  selectedId={selectedId}
                  canEdit={canEdit}
                  onSelect={onSelectQuestion}
                  onReorder={(ids) => onReorderQuestions(round.id, ids)}
                />
                {canEdit ? (
                  <div>
                    <Button tone="ghost" onClick={() => onNewQuestion(round.id)}>
                      <Plus size={14} className="mr-1 inline" />
                      Вопрос в раунд
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        );
      })}

      {canEdit ? (
        <RoundCreateForm mechanics={mechanics} gameType={gameType} onSubmit={onCreateRound} />
      ) : null}

      {rounds.length === 0 && !canEdit ? <p className="text-sm text-stone-500">В игре ещё нет раундов.</p> : null}
      <ConfirmModal />
    </div>
  );
}

function RoundCreateForm({
  mechanics,
  gameType,
  onSubmit,
}: {
  mechanics: RoundMechanic[];
  gameType: string;
  onSubmit: (input: RoundInput) => void;
}) {
  const [title, setTitle] = useState("");
  const [mechanic, setMechanic] = useState<RoundMechanic>(mechanics[0] ?? "standard");

  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-stone-300 px-3 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = title.trim();
        if (!value) return;
        onSubmit({ title: value, mechanic });
        setTitle("");
      }}
    >
      <Input
        className="min-w-40 flex-1"
        value={title}
        maxLength={100}
        placeholder={gameType === "pub_quiz" ? "Новый раунд (например: Разминка)" : "Новый раунд"}
        onChange={(event) => setTitle(event.target.value)}
      />
      {mechanics.length > 1 ? (
        <Select value={mechanic} onChange={(value) => setMechanic(value as RoundMechanic)}>
          {mechanics.map((item) => (
            <option key={item} value={item}>
              {roundMechanicLabel[item]}
            </option>
          ))}
        </Select>
      ) : null}
      <Button tone="ghost" type="submit" disabled={!title.trim()}>
        <Plus size={14} className="mr-1 inline" />
        Раунд
      </Button>
    </form>
  );
}

function RoundEditForm({
  round,
  mechanics,
  onSubmit,
  onCancel,
}: {
  round: Round;
  mechanics: RoundMechanic[];
  onSubmit: (input: RoundInput) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(round.title);
  const [mechanic, setMechanic] = useState<RoundMechanic>(round.mechanic as RoundMechanic);

  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-3 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = title.trim();
        if (!value) return;
        onSubmit({ title: value, mechanic });
      }}
    >
      <Input
        className={cn("min-w-40 flex-1")}
        value={title}
        maxLength={100}
        onChange={(event) => setTitle(event.target.value)}
      />
      {mechanics.length > 1 ? (
        <Select value={mechanic} onChange={(value) => setMechanic(value as RoundMechanic)}>
          {mechanics.map((item) => (
            <option key={item} value={item}>
              {roundMechanicLabel[item]}
            </option>
          ))}
        </Select>
      ) : null}
      <Button tone="ghost" type="submit" disabled={!title.trim()}>
        Сохранить
      </Button>
      <Button tone="ghost" onClick={onCancel}>
        Отмена
      </Button>
    </form>
  );
}
