import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { createQuestion, deleteQuestion } from "@entities/question";
import { createRound, defaultMechanic, deleteRound } from "@entities/round";
import { errorMessage } from "@shared/api";
import { Button, Input, Label, Notice } from "@shared/ui";

import type { GameType } from "./step-type";

type Item = { id: string; label: string };

/**
 * Шаг 2: наполнение игры. Квиз и своя игра собираются из раундов/категорий,
 * викторина — сразу из вопросов (вопрос + правильный ответ, детали позже
 * в редакторе). Всё сохраняется по клику на «Добавить» — игра уже создана.
 */
export function StepContent({
  quizId,
  gameType,
  onItemsChange,
}: {
  quizId: string;
  gameType: GameType;
  /** Сообщаем каркасу, есть ли наполнение — оно фиксирует тип игры на шаге 1 */
  onItemsChange: (count: number) => void;
}) {
  const [error, setError] = useState("");

  if (gameType === "quiz") {
    return <QuestionsStep quizId={quizId} onError={setError} onItemsChange={onItemsChange} error={error} />;
  }

  return <RoundsStep quizId={quizId} gameType={gameType} onError={setError} onItemsChange={onItemsChange} error={error} />;
}

function RoundsStep({
  quizId,
  gameType,
  error,
  onError,
  onItemsChange,
}: {
  quizId: string;
  gameType: GameType;
  error: string;
  onError: (message: string) => void;
  onItemsChange: (count: number) => void;
}) {
  const noun = gameType === "pub_quiz" ? "раунды" : "категории";
  const nounSingular = gameType === "pub_quiz" ? "раунд" : "категорию";
  const placeholder = gameType === "pub_quiz" ? "Например: Разминка" : "Например: История";

  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    const value = title.trim();
    if (!value) return;
    setBusy(true);
    onError("");
    try {
      const round = await createRound(quizId, { title: value, mechanic: defaultMechanic(gameType) });
      const next = [...items, { id: round.id, label: round.title }];
      setItems(next);
      onItemsChange(next.length);
      setTitle("");
    } catch (err) {
      onError(errorMessage(err, `Не удалось добавить ${nounSingular}`));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    onError("");
    try {
      await deleteRound(quizId, id);
      const next = items.filter((item) => item.id !== id);
      setItems(next);
      onItemsChange(next.length);
    } catch (err) {
      onError(errorMessage(err, "Не удалось удалить"));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-ink">Добавьте {noun}</h2>
        <p className="mt-1 text-sm text-stone-500">
          {gameType === "pub_quiz"
            ? "Раунды — это части вечера: разминка, основная, блиц. Вопросы добавите в редакторе."
            : "Категории — колонки на доске зала. Номиналы и вопросы добавите в редакторе."}
        </p>
      </div>

      {error ? <Notice>{error}</Notice> : null}

      {items.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-stone-100 text-xs font-medium text-stone-500">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{item.label}</span>
              <button
                type="button"
                aria-label={`Удалить «${item.label}»`}
                className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                onClick={() => void remove(item.id)}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <div className="min-w-0 flex-1">
          <Label htmlFor="wizard-round">{gameType === "pub_quiz" ? "Название раунда" : "Название категории"}</Label>
          <Input
            id="wizard-round"
            value={title}
            maxLength={100}
            placeholder={placeholder}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy || !title.trim()}>
          <Plus size={16} />
          Добавить
        </Button>
      </form>
    </div>
  );
}

function QuestionsStep({
  quizId,
  error,
  onError,
  onItemsChange,
}: {
  quizId: string;
  error: string;
  onError: (message: string) => void;
  onItemsChange: (count: number) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  // Вопросы викторины живут в раунде — создаём «Раунд 1» при первом вопросе.
  const [roundId, setRoundId] = useState("");

  async function add() {
    const question = text.trim();
    const correct = answer.trim();
    if (!question || !correct) return;
    setBusy(true);
    onError("");
    try {
      let target = roundId;
      if (!target) {
        const round = await createRound(quizId, { title: "Раунд 1", mechanic: defaultMechanic("quiz") });
        target = round.id;
        setRoundId(target);
      }
      const created = await createQuestion(quizId, {
        type: "text",
        text: question,
        time_limit_sec: 20,
        points: 100,
        round_id: target,
        options: [],
        text_answers: [correct],
      });
      const next = [...items, { id: created.id, label: created.text }];
      setItems(next);
      onItemsChange(next.length);
      setText("");
      setAnswer("");
    } catch (err) {
      onError(errorMessage(err, "Не удалось добавить вопрос"));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    onError("");
    try {
      await deleteQuestion(quizId, id);
      const next = items.filter((item) => item.id !== id);
      setItems(next);
      onItemsChange(next.length);
    } catch (err) {
      onError(errorMessage(err, "Не удалось удалить вопрос"));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-ink">Добавьте вопросы</h2>
        <p className="mt-1 text-sm text-stone-500">
          Вопрос и правильный ответ — этого хватит для начала. Варианты ответов, баллы и картинки настраиваются в
          редакторе.
        </p>
      </div>

      {error ? <Notice>{error}</Notice> : null}

      {items.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-stone-100 text-xs font-medium text-stone-500">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{item.label}</span>
              <button
                type="button"
                aria-label="Удалить вопрос"
                className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                onClick={() => void remove(item.id)}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <div>
          <Label htmlFor="wizard-question">Вопрос</Label>
          <Input
            id="wizard-question"
            value={text}
            placeholder="Например: Столица Австралии?"
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="wizard-answer">Правильный ответ</Label>
          <Input
            id="wizard-answer"
            value={answer}
            placeholder="Канберра"
            onChange={(event) => setAnswer(event.target.value)}
          />
        </div>
        <div>
          <Button type="submit" disabled={busy || !text.trim() || !answer.trim()}>
            <Plus size={16} />
            Добавить вопрос
          </Button>
        </div>
      </form>
    </div>
  );
}
