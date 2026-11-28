import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { createQuiz, quizKeys, updateQuiz } from "@entities/quiz";
import { canEditQuizzes, useSessionStore } from "@entities/session";
import { errorMessage } from "@shared/api";
import { cn } from "@shared/lib/cn";
import { Button, Notice } from "@shared/ui";

import { useQuizWizardStore } from "../model/store";
import { StepContent } from "./step-content";
import { StepType, type GameType } from "./step-type";

/**
 * Мастер создания игры во весь экран: шаг 1 — тип и карточка,
 * шаг 2 — наполнение (раунды/категории или вопросы). Игра создаётся
 * черновиком при переходе ко второму шагу, поэтому закрыть мастер
 * можно в любой момент — наполнение не потеряется.
 */
export function QuizWizard() {
  const open = useQuizWizardStore((state) => state.open);
  const setOpen = useQuizWizardStore((state) => state.setOpen);
  const canEdit = canEditQuizzes(useSessionStore((state) => state.user?.role));
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState<"type" | "content">("type");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [gameType, setGameType] = useState<GameType>("quiz");
  const [quizId, setQuizId] = useState("");
  const [hasContent, setHasContent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function reset() {
    setStep("type");
    setTitle("");
    setDescription("");
    setGameType("quiz");
    setQuizId("");
    setHasContent(false);
    setBusy(false);
    setError("");
  }

  function close() {
    setOpen(false);
    void queryClient.invalidateQueries({ queryKey: quizKeys.all });
    reset();
  }

  async function next() {
    setBusy(true);
    setError("");
    try {
      if (quizId) {
        await updateQuiz(quizId, { title: title.trim(), description: description.trim(), game_type: gameType });
      } else {
        const quiz = await createQuiz({
          title: title.trim(),
          description: description.trim(),
          game_type: gameType,
          break_after_round: 0,
        });
        setQuizId(quiz.id);
      }
      setStep("content");
    } catch (err) {
      setError(errorMessage(err, "Не удалось сохранить игру"));
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    await queryClient.invalidateQueries({ queryKey: quizKeys.all });
    const id = quizId;
    close();
    await navigate({ to: "/quizzes/$quizId", params: { quizId: id } });
  }

  if (!canEdit) return null;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-stone-100"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
        >
          <header className="flex items-center justify-between gap-4 border-b border-stone-200 bg-white px-4 py-3 md:px-8">
            <div className="flex items-center gap-3">
              <StepBadge number={1} label="Тип игры" active={step === "type"} done={step === "content"} />
              <span className="h-px w-6 bg-stone-300" />
              <StepBadge number={2} label="Наполнение" active={step === "content"} done={false} />
            </div>
            <button
              type="button"
              aria-label="Закрыть"
              onClick={close}
              className="grid size-9 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            >
              <X size={18} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8">
              {error ? <Notice>{error}</Notice> : null}

              {step === "type" ? (
                <StepType
                  title={title}
                  description={description}
                  gameType={gameType}
                  locked={hasContent}
                  onTitle={setTitle}
                  onDescription={setDescription}
                  onGameType={setGameType}
                />
              ) : (
                <>
                  <StepContent quizId={quizId} gameType={gameType} onItemsChange={(count) => setHasContent(count > 0)} />
                  <p className="text-xs text-stone-400">
                    Черновик уже сохранён — можно закрыть мастер и продолжить позже в редакторе.
                  </p>
                </>
              )}

              <div className="flex items-center gap-2">
                {step === "content" ? (
                  <Button tone="ghost" onClick={() => setStep("type")}>
                    Назад
                  </Button>
                ) : null}
                <div className="ml-auto flex items-center gap-2">
                  {step === "content" ? (
                    <Button tone="ghost" onClick={() => void finish()}>
                      Пропустить
                    </Button>
                  ) : null}
                  {step === "type" ? (
                    <Button disabled={busy || !title.trim()} onClick={() => void next()}>
                      {busy ? "Сохраняем…" : "Дальше"}
                    </Button>
                  ) : (
                    <Button onClick={() => void finish()}>Готово</Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function StepBadge({ number, label, active, done }: { number: number; label: string; active: boolean; done: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={cn(
          "grid size-6 place-items-center rounded-full text-xs font-semibold",
          active || done ? "bg-orange-600 text-white" : "bg-stone-200 text-stone-500",
        )}
      >
        {number}
      </span>
      <span className={cn("text-sm font-medium", active ? "text-ink" : "text-stone-400")}>{label}</span>
    </span>
  );
}
