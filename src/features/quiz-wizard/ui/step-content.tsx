import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import {
  createQuestion,
  deleteQuestion,
  deleteQuestionAudio,
  deleteQuestionImage,
  listQuestions,
  questionKeys,
  updateQuestion,
  uploadQuestionAudio,
  uploadQuestionImage,
  type QuestionInput,
} from "@entities/question";
import { createRound, defaultMechanic, deleteRound, listRounds, roundKeys, type RoundInput } from "@entities/round";
import { QuestionForm } from "@features/question-form";
import { errorMessage } from "@shared/api";
import { Button, Input, Label, Notice } from "@shared/ui";
import { QuestionList } from "@widgets/question-list";
import { RoundsPanel } from "@widgets/rounds-panel";

import type { GameType } from "./step-type";

type DraftContext = { roundId: string; points?: number };

export function StepContent({
  quizId,
  gameType,
  onItemsChange,
}: {
  quizId: string;
  gameType: GameType;
  onItemsChange: (count: number) => void;
}) {
  if (gameType === "quiz") {
    return <QuestionsStep quizId={quizId} onItemsChange={onItemsChange} />;
  }

  return <RoundsStep quizId={quizId} gameType={gameType} onItemsChange={onItemsChange} />;
}

function QuestionsStep({
  quizId,
  onItemsChange,
}: {
  quizId: string;
  onItemsChange: (count: number) => void;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftContext | null>(null);

  const rounds = useQuery({ queryKey: roundKeys.list(quizId), queryFn: () => listRounds(quizId) });
  const questions = useQuery({ queryKey: questionKeys.list(quizId), queryFn: () => listQuestions(quizId) });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: questionKeys.list(quizId) });
    await queryClient.invalidateQueries({ queryKey: roundKeys.list(quizId) });
  };

  const saveQuestion = useMutation({
    mutationFn: (body: QuestionInput) =>
      selectedId && selectedId !== "new" ? updateQuestion(quizId, selectedId, body) : createQuestion(quizId, body),
    onSuccess: async (question) => {
      setError("");
      setSelectedId(question.id);
      await invalidate();
      onItemsChange((questions.data?.length ?? 0) + (selectedId && selectedId !== "new" ? 0 : 1));
    },
    onError: (err) => setError(errorMessage(err, "Не удалось сохранить вопрос")),
  });

  const removeQuestion = useMutation({
    mutationFn: (questionId: string) => deleteQuestion(quizId, questionId),
    onSuccess: async () => {
      setSelectedId(null);
      setError("");
      await invalidate();
      onItemsChange(Math.max(0, (questions.data?.length ?? 0) - 1));
    },
    onError: (err) => setError(errorMessage(err, "Не удалось удалить вопрос")),
  });

  const saveRound = useMutation({
    mutationFn: (input: RoundInput) => createRound(quizId, input),
    onSuccess: async () => {
      setError("");
      await invalidate();
    },
    onError: (err) => setError(errorMessage(err, "Не удалось создать раунд")),
  });

  const startNewQuestion = async () => {
    let target = rounds.data?.[0]?.id ?? "";
    if (!target) {
      try {
        const round = await saveRound.mutateAsync({ title: "Раунд 1", mechanic: defaultMechanic("quiz") });
        target = round.id;
      } catch {
        return;
      }
    }
    setDraft({ roundId: target });
    setSelectedId("new");
  };

  const selected = selectedId ?? (questions.data?.length === 0 ? "new" : null);
  const current = questions.data?.find((question) => question.id === selected) ?? null;
  const formRoundId = selected === "new" ? (draft?.roundId ?? rounds.data?.[0]?.id ?? "") : (current?.round_id ?? "");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-ink">Добавьте вопросы</h2>
        <p className="mt-1 text-sm text-stone-500">
          Сразу настройте тип, варианты или ответ, баллы и время. Картинки и аудио можно добавить позже в редакторе.
        </p>
      </div>

      {error ? <Notice>{error}</Notice> : null}

      {selected ? (
        <QuestionForm
          key={selected === "new" ? `new-${formRoundId}` : current?.id}
          question={selected === "new" ? null : current}
          rounds={rounds.data ?? []}
          fixedRoundId={formRoundId || undefined}
          onSubmit={async (body, image, audio) => {
            const saved = await saveQuestion.mutateAsync(body);
            if (image) {
              await uploadQuestionImage(quizId, saved.id, image);
              await invalidate();
            }
            if (audio) {
              await uploadQuestionAudio(quizId, saved.id, audio);
              await invalidate();
            }
          }}
          onDelete={selected !== "new" && current ? () => removeQuestion.mutateAsync(current.id) : undefined}
          onUploadImage={
            selected !== "new" && current
              ? async (file) => {
                  await uploadQuestionImage(quizId, current.id, file);
                  await invalidate();
                }
              : undefined
          }
          onDeleteImage={
            selected !== "new" && current
              ? async () => {
                  await deleteQuestionImage(quizId, current.id);
                  await invalidate();
                }
              : undefined
          }
          onUploadAudio={
            selected !== "new" && current
              ? async (file) => {
                  await uploadQuestionAudio(quizId, current.id, file);
                  await invalidate();
                }
              : undefined
          }
          onDeleteAudio={
            selected !== "new" && current
              ? async () => {
                  await deleteQuestionAudio(quizId, current.id);
                  await invalidate();
                }
              : undefined
          }
        />
      ) : (
        <Button onClick={() => void startNewQuestion()}>
          <Plus size={16} />
          Новый вопрос
        </Button>
      )}

      {questions.data && questions.data.length > 0 ? (
        <QuestionList
          questions={questions.data}
          rounds={rounds.data ?? []}
          selectedId={selected}
          canEdit
          onSelect={setSelectedId}
          onReorderRound={() => {
            // порядок в мастере не критичен, но оставляем возможность
            setError("");
          }}
        />
      ) : null}
    </div>
  );
}

function RoundsStep({
  quizId,
  gameType,
  onItemsChange,
}: {
  quizId: string;
  gameType: Exclude<GameType, "quiz">;
  onItemsChange: (count: number) => void;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftContext | null>(null);

  const rounds = useQuery({ queryKey: roundKeys.list(quizId), queryFn: () => listRounds(quizId) });
  const questions = useQuery({ queryKey: questionKeys.list(quizId), queryFn: () => listQuestions(quizId) });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: questionKeys.list(quizId) });
    await queryClient.invalidateQueries({ queryKey: roundKeys.list(quizId) });
  };

  const saveRound = useMutation({
    mutationFn: (input: RoundInput) => createRound(quizId, input),
    onSuccess: async (round) => {
      setError("");
      await invalidate();
      onItemsChange(rounds.data?.length ?? 0 + 1);
      if (gameType === "jeopardy") {
        setDraft({ roundId: round.id });
        setSelectedId("new");
      }
    },
    onError: (err) => setError(errorMessage(err, "Не удалось создать раунд")),
  });

  const removeRound = useMutation({
    mutationFn: (roundId: string) => deleteRound(quizId, roundId),
    onSuccess: async () => {
      setSelectedId(null);
      setError("");
      await invalidate();
      onItemsChange(Math.max(0, (rounds.data?.length ?? 0) - 1));
    },
    onError: (err) => setError(errorMessage(err, "Не удалось удалить раунд")),
  });

  const saveQuestion = useMutation({
    mutationFn: (body: QuestionInput) =>
      selectedId && selectedId !== "new" ? updateQuestion(quizId, selectedId, body) : createQuestion(quizId, body),
    onSuccess: async (question) => {
      setError("");
      setSelectedId(question.id);
      await invalidate();
    },
    onError: (err) => setError(errorMessage(err, "Не удалось сохранить вопрос")),
  });

  const removeQuestion = useMutation({
    mutationFn: (questionId: string) => deleteQuestion(quizId, questionId),
    onSuccess: async () => {
      setSelectedId(null);
      setError("");
      await invalidate();
    },
    onError: (err) => setError(errorMessage(err, "Не удалось удалить вопрос")),
  });

  const startNewQuestion = (roundId: string, points?: number) => {
    setDraft({ roundId, points });
    setSelectedId("new");
  };

  const selected = selectedId;
  const current = questions.data?.find((question) => question.id === selected) ?? null;
  const formRoundId = selected === "new" ? (draft?.roundId ?? "") : (current?.round_id ?? "");
  const formRound = rounds.data?.find((round) => round.id === formRoundId) ?? null;

  const noun = gameType === "pub_quiz" ? "раунды" : "категории";
  const nounSingular = gameType === "pub_quiz" ? "раунд" : "категорию";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-ink">Добавьте {noun}</h2>
        <p className="mt-1 text-sm text-stone-500">
          {gameType === "pub_quiz"
            ? "Раунды — это части вечера. Вопросы можно добавлять сразу, не выходя из мастера."
            : "Категории — колонки на доске. Вопросы можно добавлять сразу, не выходя из мастера."}
        </p>
      </div>

      {error ? <Notice>{error}</Notice> : null}

      <RoundCreateForm
        gameType={gameType}
        onSubmit={(input) => saveRound.mutate(input)}
        label={nounSingular}
      />

      {rounds.data && questions.data ? (
        <RoundsPanel
          rounds={rounds.data}
          questions={questions.data}
          gameType={gameType}
          selectedId={selected}
          canEdit
          onSelectQuestion={setSelectedId}
          onNewQuestion={(roundId) => startNewQuestion(roundId)}
          onReorderQuestions={() => {}}
          onCreateRound={(input) => saveRound.mutate(input)}
          onUpdateRound={() => {}}
          onDeleteRound={(roundId) => removeRound.mutate(roundId)}
          onReorderRounds={() => {}}
        />
      ) : null}

      {selected ? (
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-ink">
            {selected === "new"
              ? `Новый вопрос${formRound ? ` · ${formRound.title}` : ""}${draft?.points ? ` · ${draft.points}` : ""}`
              : "Редактор вопроса"}
          </h3>
          <QuestionForm
            key={selected === "new" ? `new-${formRoundId}-${draft?.points ?? ""}` : current?.id}
            question={selected === "new" ? null : current}
            rounds={rounds.data ?? []}
            fixedRoundId={formRoundId || undefined}
            defaultPoints={selected === "new" ? draft?.points : undefined}
            defaultType={gameType === "jeopardy" ? "text" : undefined}
            onSubmit={async (body, image, audio) => {
              const saved = await saveQuestion.mutateAsync(body);
              if (image) {
                await uploadQuestionImage(quizId, saved.id, image);
                await invalidate();
              }
              if (audio) {
                await uploadQuestionAudio(quizId, saved.id, audio);
                await invalidate();
              }
            }}
            onDelete={selected !== "new" && current ? () => removeQuestion.mutateAsync(current.id) : undefined}
            onUploadImage={
              selected !== "new" && current
                ? async (file) => {
                    await uploadQuestionImage(quizId, current.id, file);
                    await invalidate();
                  }
                : undefined
            }
            onDeleteImage={
              selected !== "new" && current
                ? async () => {
                    await deleteQuestionImage(quizId, current.id);
                    await invalidate();
                  }
                : undefined
            }
            onUploadAudio={
              selected !== "new" && current
                ? async (file) => {
                    await uploadQuestionAudio(quizId, current.id, file);
                    await invalidate();
                  }
                : undefined
            }
            onDeleteAudio={
              selected !== "new" && current
                ? async () => {
                    await deleteQuestionAudio(quizId, current.id);
                    await invalidate();
                  }
                : undefined
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function RoundCreateForm({
  gameType,
  onSubmit,
  label,
}: {
  gameType: Exclude<GameType, "quiz">;
  onSubmit: (input: RoundInput) => void;
  label: string;
}) {
  const [title, setTitle] = useState("");

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = title.trim();
        if (!value) return;
        onSubmit({ title: value, mechanic: defaultMechanic(gameType) });
        setTitle("");
      }}
    >
      <div className="min-w-0 flex-1">
        <Label htmlFor="wizard-round">Название {label === "категорию" ? "категории" : "раунда"}</Label>
        <Input
          id="wizard-round"
          value={title}
          maxLength={100}
          placeholder={gameType === "pub_quiz" ? "Например: Разминка" : "Например: История"}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={!title.trim()}>
        <Plus size={16} />
        Добавить
      </Button>
    </form>
  );
}
