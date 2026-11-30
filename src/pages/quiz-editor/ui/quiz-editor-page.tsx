import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { HelpCircle, Timer } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";

import { canEditQuizzes, statusLabel, useSessionStore } from "@entities/session";
import { getQuiz, issueHostToken, quizKeys, updateQuiz } from "@entities/quiz";
import {
  formatDeadlineLeft,
  listQuizModerationFlags,
  moderationFieldLabel,
  moderationKeys,
  type QuizModerationFlag,
} from "@entities/moderation";
import {
  createQuestion,
  deleteQuestion,
  deleteQuestionAudio,
  deleteQuestionImage,
  listQuestions,
  questionKeys,
  reorderQuestions,
  updateQuestion,
  uploadQuestionAudio,
  uploadQuestionImage,
  type Question,
  type QuestionInput,
} from "@entities/question";
import {
  createRound,
  defaultMechanic,
  deleteRound,
  listRounds,
  reorderRounds,
  roundKeys,
  updateRound,
  type Round,
  type RoundInput,
} from "@entities/round";
import { QuestionForm } from "@features/question-form";
import { QuizForm, type QuizValues } from "@features/quiz-form";
import { JeopardyBoard } from "@widgets/jeopardy-board";
import { QuestionList } from "@widgets/question-list";
import { RoundsPanel } from "@widgets/rounds-panel";
import { ApiError, errorMessage } from "@shared/api";
import { tvDeepLink } from "@shared/config/play";
import { Badge, Button, Notice, Panel, StatCard, Tabs, TrendArea } from "@shared/ui";

export function QuizEditorPage() {
  const { quizId } = useParams({ strict: false });
  if (!quizId) return null;
  return <QuizEditor quizId={quizId} />;
}

function ForbiddenScreen() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-2">
      <div className="flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm md:p-12">
        <p className="text-xs font-medium uppercase tracking-wider text-red-600">Ошибка доступа</p>
        <p className="text-7xl font-bold leading-none tracking-tight text-stone-200 md:text-8xl">403</p>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Нет доступа</h1>
        <p className="max-w-md text-sm text-stone-500">
          Редактировать можно только свои игры. Чужую опубликованную игру можно открыть на витрине и взять ссылку.
        </p>
        <Link
          to="/quizzes"
          className="mt-2 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-orange-700"
        >
          ← К витрине
        </Link>
      </div>
    </div>
  );
}

/** Контекст нового вопроса: в каком раунде и с каким номиналом создаём */
type DraftContext = { roundId: string; points?: number };

type Tab = "info" | "settings" | "content";

function QuizEditor({ quizId }: { quizId: string }) {
  const user = useSessionStore((state) => state.user);
  const role = user?.role;
  const canEdit = canEditQuizzes(role);
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftContext | null>(null);
  const [actionError, setActionError] = useState("");
  const [tab, setTab] = useState<Tab>("info");

  const quiz = useQuery({ queryKey: quizKeys.detail(quizId), queryFn: () => getQuiz(quizId) });
  const rounds = useQuery({ queryKey: roundKeys.list(quizId), queryFn: () => listRounds(quizId) });
  const questions = useQuery({ queryKey: questionKeys.list(quizId), queryFn: () => listQuestions(quizId) });
  const modFlags = useQuery({
    queryKey: moderationKeys.quizFlags(quizId),
    queryFn: () => listQuizModerationFlags(quizId),
  });

  const invalidateContent = async () => {
    await queryClient.invalidateQueries({ queryKey: questionKeys.list(quizId) });
    await queryClient.invalidateQueries({ queryKey: roundKeys.list(quizId) });
    await queryClient.invalidateQueries({ queryKey: moderationKeys.quizFlags(quizId) });
  };

  const hasQuestions = (questions.data?.length ?? 0) > 0;

  const saveQuiz = useMutation({
    mutationFn: (values: QuizValues) =>
      updateQuiz(quizId, {
        title: values.title.trim(),
        description: values.description.trim(),
        status: values.status,
        ...(hasQuestions ? {} : { game_type: values.game_type }),
        break_after_round: values.break_after_round,
      }),
    onSuccess: async () => {
      setActionError("");
      await queryClient.invalidateQueries({ queryKey: quizKeys.all });
    },
  });

  const [screen, setScreen] = useState<{ quizId: string; url: string; qr: string } | null>(null);
  const screenURL = screen?.quizId === quizId ? screen.url : "";
  const screenQR = screen?.quizId === quizId ? screen.qr : "";

  const openScreen = useMutation({
    mutationFn: () => issueHostToken(quizId),
    onSuccess: async (host) => {
      const url = tvDeepLink(host.token);
      const qr = await QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: "#0c0a09", light: "#fafaf9" } });
      setScreen({ quizId, url, qr });
      window.open(url, "_blank", "noopener,noreferrer");
    },
  });

  const saveQuestion = useMutation({
    mutationFn: (body: QuestionInput) =>
      chosen && chosen !== "new" ? updateQuestion(quizId, chosen, body) : createQuestion(quizId, body),
    onSuccess: async (question) => {
      setActionError("");
      setChosen(question.id);
      await invalidateContent();
    },
  });

  const removeQuestion = useMutation({
    mutationFn: (questionId: string) => deleteQuestion(quizId, questionId),
    onSuccess: async () => {
      setChosen(null);
      setActionError("");
      await invalidateContent();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось удалить вопрос")),
  });

  const reorder = useMutation({
    mutationFn: ({ roundId, ids }: { roundId: string; ids: string[] }) => reorderQuestions(quizId, roundId, ids),
    onMutate: async ({ roundId, ids }) => {
      await queryClient.cancelQueries({ queryKey: questionKeys.list(quizId) });
      const previous = queryClient.getQueryData<Question[]>(questionKeys.list(quizId));
      queryClient.setQueryData<Question[]>(questionKeys.list(quizId), (current) => {
        if (!current) return current;
        const byId = new Map(current.map((item) => [item.id, item]));
        const ordered = ids.flatMap((id, index) => {
          const item = byId.get(id);
          return item ? [{ ...item, position: index + 1 }] : [];
        });
        return current.map((item) => (item.round_id === roundId ? (ordered.shift() ?? item) : item));
      });
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(questionKeys.list(quizId), context.previous);
      setActionError(errorMessage(error, "Не удалось изменить порядок"));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: questionKeys.list(quizId) });
    },
  });

  const saveRound = useMutation({
    mutationFn: ({ roundId, input }: { roundId: string | null; input: RoundInput }) =>
      roundId ? updateRound(quizId, roundId, input) : createRound(quizId, input),
    onSuccess: async () => {
      setActionError("");
      await invalidateContent();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось сохранить раунд")),
  });

  const removeRound = useMutation({
    mutationFn: (roundId: string) => deleteRound(quizId, roundId),
    onSuccess: async () => {
      setChosen(null);
      setActionError("");
      await invalidateContent();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось удалить раунд")),
  });

  const reorderRoundsM = useMutation({
    mutationFn: (ids: string[]) => reorderRounds(quizId, ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: roundKeys.list(quizId) });
      const previous = queryClient.getQueryData<Round[]>(roundKeys.list(quizId));
      queryClient.setQueryData<Round[]>(roundKeys.list(quizId), (current) => {
        if (!current) return current;
        const byId = new Map(current.map((item) => [item.id, item]));
        return ids.flatMap((id, index) => {
          const item = byId.get(id);
          return item ? [{ ...item, position: index + 1 }] : [];
        });
      });
      return { previous };
    },
    onError: (error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(roundKeys.list(quizId), context.previous);
      setActionError(errorMessage(error, "Не удалось изменить порядок раундов"));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: roundKeys.list(quizId) });
    },
  });

  const gameType = quiz.data?.game_type ?? "quiz";

  const selected = chosen ?? (canEdit && gameType === "quiz" && questions.data?.length === 0 ? "new" : null);
  const current = questions.data?.find((question) => question.id === selected) ?? null;
  const reduceMotion = useReducedMotion();

  const questionStats = useMemo(() => {
    const list = questions.data ?? [];
    const points = list.reduce((sum, question) => sum + (question.points ?? 0), 0);
    const avgTime =
      list.length === 0
        ? 0
        : Math.round(list.reduce((sum, question) => sum + (question.time_limit_sec ?? 0), 0) / list.length);
    const trend = list.map((question, index) => ({
      label: String(index + 1),
      value: question.points ?? 0,
      secondary: Math.round((question.time_limit_sec ?? 0) / 5),
    }));
    return { count: list.length, points, avgTime, trend };
  }, [questions.data]);

  const startNewQuestion = async (roundId?: string, points?: number) => {
    let target = roundId ?? rounds.data?.[0]?.id ?? "";
    if (!target && quiz.data) {
      try {
        const round = await saveRound.mutateAsync({
          roundId: null,
          input: { title: "Раунд 1", mechanic: defaultMechanic(gameType) },
        });
        target = round.id;
      } catch {
        return;
      }
    }
    setDraft({ roundId: target, points });
    setChosen("new");
    setTab("content");
  };

  const own = Boolean(quiz.data && user && (role === "admin" || quiz.data.owner_id === user.id));

  const flaggedDeadlines = useMemo(() => {
    const map: Record<string, string> = {};
    for (const flag of modFlags.data ?? []) {
      if (!flag.question_id) continue;
      const existing = map[flag.question_id];
      if (!existing || new Date(flag.fix_deadline) < new Date(existing)) {
        map[flag.question_id] = flag.fix_deadline;
      }
    }
    return map;
  }, [modFlags.data]);

  const forbidden =
    (quiz.error instanceof ApiError && quiz.error.status === 403) || Boolean(quiz.data && user && !own);
  if (forbidden) {
    return <ForbiddenScreen />;
  }

  const formRoundId = selected === "new" ? (draft?.roundId ?? "") : (current?.round_id ?? "");
  const formRound = rounds.data?.find((round) => round.id === formRoundId) ?? null;

  const tabOptions = [
    { value: "info", label: "Инфо" },
    { value: "settings", label: "Карточка" },
    { value: "content", label: gameType === "jeopardy" ? "Доска" : gameType === "pub_quiz" ? "Раунды" : "Вопросы" },
  ];

  return (
    <div className="flex w-full flex-col gap-6">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <Link to="/quizzes" className="text-xs font-medium text-stone-500 transition hover:text-ink">
          ← К играм
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{quiz.data?.title ?? "Игра"}</h1>
          {quiz.data ? <Badge tone={quiz.data.status}>{statusLabel[quiz.data.status]}</Badge> : null}
        </div>
        <p className="mt-2 max-w-2xl text-sm text-stone-500">Карточка, вопросы и запуск экрана для зала.</p>
      </motion.div>

      <Tabs value={tab} onChange={(value) => setTab(value as Tab)} options={tabOptions} />

      {actionError ? <Notice>{actionError}</Notice> : null}
      {quiz.isError ? <Notice>{errorMessage(quiz.error, "Игра не найдена")}</Notice> : null}

      {tab === "info" ? (
        <InfoTab
          quiz={quiz.data}
          questionStats={questionStats}
          modFlags={modFlags.data ?? []}
          screenURL={screenURL}
          screenQR={screenQR}
          openScreen={openScreen}
        />
      ) : null}

      {tab === "settings" && quiz.data && canEdit ? (
        <SettingsTab
          quiz={quiz.data}
          hasQuestions={hasQuestions}
          onSubmit={async (values) => {
            await saveQuiz.mutateAsync(values);
          }}
        />
      ) : null}

      {tab === "settings" && quiz.data && !canEdit ? (
        <Panel title="Карточка">
          <p className="whitespace-pre-wrap text-sm text-stone-700">{quiz.data.description || "Без описания"}</p>
        </Panel>
      ) : null}

      {tab === "content" && quiz.data ? (
        <ContentTab
          gameType={gameType}
          rounds={rounds.data ?? []}
          questions={questions.data ?? []}
          selectedId={selected}
          canEdit={canEdit}
          flaggedDeadlines={flaggedDeadlines}
          formRound={formRound}
          draft={draft}
          current={current}
          onSelect={setChosen}
          onStartNewQuestion={startNewQuestion}
          onReorderQuestions={(roundId, ids) => reorder.mutate({ roundId, ids })}
          onCreateRound={(input) => saveRound.mutate({ roundId: null, input })}
          onUpdateRound={(roundId, input) => saveRound.mutate({ roundId, input })}
          onDeleteRound={(roundId) => removeRound.mutate(roundId)}
          onReorderRounds={(ids) => reorderRoundsM.mutate(ids)}
          onSaveQuestion={async (body, image, audio) => {
            const saved = await saveQuestion.mutateAsync(body);
            if (image) {
              await uploadQuestionImage(quizId, saved.id, image);
            }
            if (audio) {
              await uploadQuestionAudio(quizId, saved.id, audio);
            }
            if (image || audio) {
              await invalidateContent();
            }
          }}
          onDeleteQuestion={(questionId) => removeQuestion.mutateAsync(questionId)}
          onUploadImage={async (questionId, file) => {
            await uploadQuestionImage(quizId, questionId, file);
            await invalidateContent();
          }}
          onDeleteImage={async (questionId) => {
            await deleteQuestionImage(quizId, questionId);
            await invalidateContent();
          }}
          onUploadAudio={async (questionId, file) => {
            await uploadQuestionAudio(quizId, questionId, file);
            await invalidateContent();
          }}
          onDeleteAudio={async (questionId) => {
            await deleteQuestionAudio(quizId, questionId);
            await invalidateContent();
          }}
        />
      ) : null}
    </div>
  );
}

function InfoTab({
  quiz,
  questionStats,
  modFlags,
  screenURL,
  screenQR,
  openScreen,
}: {
  quiz?: { title: string; description: string; status: string; game_type: string };
  questionStats: { count: number; points: number; avgTime: number; trend: { label: string; value: number; secondary: number }[] };
  modFlags: QuizModerationFlag[];
  screenURL: string;
  screenQR: string;
  openScreen: { isPending: boolean; isError: boolean; error: Error | null; mutate: () => void };
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard
          label="Вопросы"
          value={questionStats.count}
          hint="в пакете"
          icon={<HelpCircle size={18} />}
          delay={40}
          sparkline={questionStats.trend.map((point) => point.value).concat([0, 1])}
        />
        <StatCard
          label="Среднее время"
          value={`${questionStats.avgTime} с`}
          hint={`${questionStats.points} баллов суммарно`}
          icon={<Timer size={18} />}
          delay={100}
        />
      </div>

      {questionStats.trend.length > 0 ? (
        <Panel title="Баллы по вопросам" delay={140}>
          <TrendArea data={questionStats.trend} primaryLabel="Баллы" secondaryLabel="Время ÷ 5" />
        </Panel>
      ) : null}

      <ModerationBanner flags={modFlags} />

      {quiz ? (
        <Panel title="Описание" delay={180}>
          <p className="whitespace-pre-wrap text-sm text-stone-700">{quiz.description || "Без описания"}</p>
        </Panel>
      ) : null}

      {quiz?.status === "published" ? (
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Panel title="Эфир">
            <p className="mb-3 text-sm text-stone-600">
              Откроет экран зала в новой вкладке. Для Smart TV отсканируйте QR той же ссылкой — вводить токен не нужно.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button tone="signal" disabled={openScreen.isPending} onClick={() => openScreen.mutate()}>
                {openScreen.isPending ? "Открываем…" : "Открыть экран"}
              </Button>
              {screenURL ? (
                <Button tone="ghost" onClick={() => void navigator.clipboard.writeText(screenURL)}>
                  Копировать ссылку
                </Button>
              ) : null}
            </div>
            {openScreen.isError ? (
              <div className="mt-3">
                <Notice>{errorMessage(openScreen.error)}</Notice>
              </div>
            ) : null}
            {screenQR ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start">
                <img
                  alt="QR для открытия экрана на телевизоре"
                  className="h-40 w-40 rounded-xl border border-stone-200 bg-white p-2"
                  src={screenQR}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-orange-600">Для телевизора</p>
                  <p className="mt-1 break-all text-sm text-stone-600">{screenURL}</p>
                </div>
              </div>
            ) : null}
          </Panel>
        </motion.div>
      ) : null}
    </div>
  );
}

function SettingsTab({
  quiz,
  hasQuestions,
  onSubmit,
}: {
  quiz: { id: string; updated_at: string } & Partial<QuizValues>;
  hasQuestions: boolean;
  onSubmit: (values: QuizValues) => Promise<void>;
}) {
  return (
    <Panel title="Карточка игры">
      <QuizForm
        key={`${quiz.id}-${quiz.updated_at}`}
        includeStatus
        gameTypeReadOnly={hasQuestions}
        submitLabel="Сохранить"
        initial={quiz}
        onSubmit={onSubmit}
      />
    </Panel>
  );
}

function ContentTab({
  gameType,
  rounds,
  questions,
  selectedId,
  canEdit,
  flaggedDeadlines,
  formRound,
  draft,
  current,
  onSelect,
  onStartNewQuestion,
  onReorderQuestions,
  onCreateRound,
  onUpdateRound,
  onDeleteRound,
  onReorderRounds,
  onSaveQuestion,
  onDeleteQuestion,
  onUploadImage,
  onDeleteImage,
  onUploadAudio,
  onDeleteAudio,
}: {
  gameType: string;
  rounds: Round[];
  questions: Question[];
  selectedId: string | null;
  canEdit: boolean;
  flaggedDeadlines: Record<string, string>;
  formRound: Round | null;
  draft: DraftContext | null;
  current: Question | null;
  onSelect: (id: string) => void;
  onStartNewQuestion: (roundId?: string, points?: number) => Promise<void>;
  onReorderQuestions: (roundId: string, ids: string[]) => void;
  onCreateRound: (input: RoundInput) => void;
  onUpdateRound: (roundId: string, input: RoundInput) => void;
  onDeleteRound: (roundId: string) => void;
  onReorderRounds: (ids: string[]) => void;
  onSaveQuestion: (body: QuestionInput, image: File | null, audio: File | null) => Promise<void>;
  onDeleteQuestion: (questionId: string) => Promise<void>;
  onUploadImage: (questionId: string, file: File) => Promise<void>;
  onDeleteImage: (questionId: string) => Promise<void>;
  onUploadAudio: (questionId: string, file: File) => Promise<void>;
  onDeleteAudio: (questionId: string) => Promise<void>;
}) {
  const reduceMotion = useReducedMotion();
  const formRoundId = selectedId === "new" ? (draft?.roundId ?? "") : (current?.round_id ?? "");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <motion.div
        className="lg:sticky lg:top-6"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <Panel
          title={gameType === "jeopardy" ? "Доска" : gameType === "pub_quiz" ? "Раунды" : "Вопросы"}
          action={
            canEdit && gameType === "quiz" ? (
              <Button tone="ghost" onClick={() => void onStartNewQuestion()}>
                Новый вопрос
              </Button>
            ) : null
          }
        >
          {rounds.length === 0 && questions.length === 0 ? (
            <p className="text-sm text-stone-500">В игре ещё нет вопросов.</p>
          ) : null}

          {gameType === "jeopardy" ? (
            <JeopardyBoard
              rounds={rounds}
              questions={questions}
              selectedId={selectedId}
              canEdit={canEdit}
              onSelectCell={(roundId, questionId, points) => {
                if (questionId) {
                  onSelect(questionId);
                } else if (canEdit) {
                  void onStartNewQuestion(roundId, points);
                }
              }}
              onCreateRound={(title) => onCreateRound({ title, mechanic: "board_column" })}
              onUpdateRound={onUpdateRound}
              onDeleteRound={onDeleteRound}
            />
          ) : null}

          {gameType === "pub_quiz" ? (
            <RoundsPanel
              rounds={rounds}
              questions={questions}
              gameType={gameType}
              selectedId={selectedId}
              canEdit={canEdit}
              onSelectQuestion={onSelect}
              onNewQuestion={(roundId) => void onStartNewQuestion(roundId)}
              onReorderQuestions={onReorderQuestions}
              onCreateRound={onCreateRound}
              onUpdateRound={onUpdateRound}
              onDeleteRound={onDeleteRound}
              onReorderRounds={onReorderRounds}
            />
          ) : null}

          {gameType === "quiz" ? (
            <>
              <QuestionList
                questions={questions}
                rounds={rounds}
                selectedId={selectedId}
                canEdit={canEdit}
                flaggedDeadlines={flaggedDeadlines}
                onSelect={onSelect}
                onReorderRound={onReorderQuestions}
              />
              {rounds.length > 1 ? (
                <p className="mt-3 text-xs text-stone-500">
                  В игре несколько раундов — порядок меняется внутри каждого раунда отдельно.
                </p>
              ) : null}
            </>
          ) : null}
        </Panel>
      </motion.div>

      {canEdit && selectedId ? (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <Panel
            title={
              selectedId === "new"
                ? `Новый вопрос${formRound ? ` · ${formRound.title}` : ""}${draft?.points ? ` · ${draft.points}` : ""}`
                : "Редактор вопроса"
            }
          >
            <QuestionForm
              key={selectedId === "new" ? `new-${draft?.roundId ?? ""}-${draft?.points ?? ""}` : (current?.id ?? selectedId)}
              question={selectedId === "new" ? null : current}
              rounds={rounds}
              fixedRoundId={formRoundId || undefined}
              defaultPoints={selectedId === "new" ? draft?.points : undefined}
              defaultType={gameType === "jeopardy" ? "text" : undefined}
              onSubmit={onSaveQuestion}
              onDelete={selectedId !== "new" && current ? () => onDeleteQuestion(current.id) : undefined}
              onUploadImage={
                selectedId !== "new" && current
                  ? async (file) => {
                      await onUploadImage(current.id, file);
                    }
                  : undefined
              }
              onDeleteImage={
                selectedId !== "new" && current
                  ? async () => {
                      await onDeleteImage(current.id);
                    }
                  : undefined
              }
              onUploadAudio={
                selectedId !== "new" && current
                  ? async (file) => {
                      await onUploadAudio(current.id, file);
                    }
                  : undefined
              }
              onDeleteAudio={
                selectedId !== "new" && current
                  ? async () => {
                      await onDeleteAudio(current.id);
                    }
                  : undefined
              }
            />
          </Panel>
        </motion.div>
      ) : null}
    </div>
  );
}

function ModerationBanner({ flags }: { flags: QuizModerationFlag[] }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (flags.length === 0) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [flags.length]);

  if (flags.length === 0) return null;

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-semibold text-red-700">Модерация нашла стоп-слова — исправьте до дедлайна</p>
      <ul className="mt-2 flex flex-col gap-1 text-sm text-red-700">
        {flags.map((flag) => (
          <li key={flag.id}>
            «{flag.stop_word}» — {moderationFieldLabel[flag.field]} · {formatDeadlineLeft(flag.fix_deadline)}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-red-600">
        По истечении дедлайна вопросы со стоп-словами будут скрыты без права правки.
      </p>
    </div>
  );
}
