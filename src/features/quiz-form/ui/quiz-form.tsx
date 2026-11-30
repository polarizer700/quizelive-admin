import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { gameTypeLabel, statusLabel } from "@entities/session";
import { ApiError } from "@shared/api";
import { cn } from "@shared/lib/cn";
import { Button, FieldError, Input, Label, Notice, Select, Textarea } from "@shared/ui";

import { quizSchema, type QuizValues } from "../model/schema";

const gameTypeHint = {
  quiz: "Вопросы идут друг за другом, игроки отвечают на каждый сразу.",
  pub_quiz:
    "Вопросы собраны в раунды («Разминка», «Блиц»…). Ответы можно менять до конца раунда, правильные показываются после.",
  jeopardy: "Доска из категорий и номиналов 100–500: игроки выбирают ячейки, как в «Своей игре».",
} as const;

export function QuizForm({
  initial,
  includeStatus = false,
  gameTypeReadOnly = false,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<QuizValues>;
  includeStatus?: boolean;
  gameTypeReadOnly?: boolean;
  submitLabel: string;
  onSubmit: (values: QuizValues) => Promise<void>;
}) {
  const [formError, setFormError] = useState("");
  const form = useForm<QuizValues>({
    resolver: zodResolver(quizSchema),
    defaultValues: {
      title: initial?.title ?? "",
      description: initial?.description ?? "",
      status: initial?.status ?? "draft",
      game_type: initial?.game_type ?? "quiz",
      break_after_round: initial?.break_after_round ?? 0,
    },
  });
  const gameType = useWatch({ control: form.control, name: "game_type" });
  const status = useWatch({ control: form.control, name: "status" });

  async function submit(values: QuizValues) {
    setFormError("");
    try {
      await onSubmit(values);
      if (!includeStatus) {
        form.reset({ title: "", description: "", status: "draft", game_type: "quiz", break_after_round: 0 });
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        for (const [field, message] of Object.entries(error.fields)) {
          if (field === "title" || field === "description" || field === "status") {
            form.setError(field, { message });
          } else if (field === "game_type" || field === "break_after_round") {
            form.setError(field, { message });
          }
        }
        return;
      }
      setFormError("Не удалось сохранить викторину");
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(submit)}>
      {formError ? <Notice>{formError}</Notice> : null}
      <div>
        <Label htmlFor="quiz-title">Название</Label>
        <Input id="quiz-title" {...form.register("title")} />
        <FieldError>{form.formState.errors.title?.message}</FieldError>
      </div>
      <div>
        <Label htmlFor="quiz-description">Описание</Label>
        <Textarea id="quiz-description" {...form.register("description")} />
        <FieldError>{form.formState.errors.description?.message}</FieldError>
      </div>
      <div>
        <Label>Тип игры</Label>
        {gameTypeReadOnly ? (
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5">
            <span className="block text-sm font-medium text-ink">{gameTypeLabel[gameType]}</span>
            <span className="block text-xs text-stone-500">{gameTypeHint[gameType]}</span>
            <p className="mt-1 text-xs text-stone-400">Тип нельзя изменить, пока в игре есть вопросы.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {(["quiz", "pub_quiz", "jeopardy"] as const).map((value) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition",
                    gameType === value
                      ? "border-orange-600 bg-orange-50/60 ring-1 ring-orange-600/20"
                      : "border-stone-200 bg-white hover:border-stone-300",
                  )}
                >
                  <input type="radio" value={value} className="mt-1 accent-orange-600" {...form.register("game_type")} />
                  <span>
                    <span className="block text-sm font-medium text-ink">{gameTypeLabel[value]}</span>
                    <span className="block text-xs text-stone-500">{gameTypeHint[value]}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldError>{form.formState.errors.game_type?.message}</FieldError>
          </>
        )}
      </div>
      {gameType === "pub_quiz" ? (
        <div>
          <Label htmlFor="quiz-break">Перерыв после раунда</Label>
          <Input
            id="quiz-break"
            min={0}
            max={10}
            type="number"
            {...form.register("break_after_round", { valueAsNumber: true })}
          />
          <FieldError>{form.formState.errors.break_after_round?.message}</FieldError>
          <p className="mt-1 text-xs text-stone-400">
            0 — без перерыва. Обычно делают паузу между 3 и 6 раундом.
          </p>
        </div>
      ) : null}
      {includeStatus ? (
        <div>
          <Label htmlFor="quiz-status">Статус</Label>
          <Select
            id="quiz-status"
            value={status}
            onChange={(value) => form.setValue("status", value as QuizValues["status"], { shouldDirty: true })}
          >
            <option value="draft">{statusLabel.draft}</option>
            <option value="published">{statusLabel.published}</option>
          </Select>
        </div>
      ) : null}
      <div>
        <Button disabled={form.formState.isSubmitting} type="submit">
          {form.formState.isSubmitting ? "Сохраняем…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
