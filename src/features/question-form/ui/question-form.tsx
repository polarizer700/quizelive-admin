import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import type { Question, QuestionInput } from "@entities/question";
import type { Round } from "@entities/round";
import { questionTypeLabel } from "@entities/session";
import { ApiError } from "@shared/api";
import { Button, FieldError, Input, Label, Notice, Select, Textarea, useConfirm } from "@shared/ui";

import { emptyQuestion, questionSchema, type QuestionValues } from "../model/schema";
import { AudioDropzone } from "./audio-dropzone";
import { ImageDropzone } from "./image-dropzone";

function toValues(question: Question, fixedRoundId?: string): QuestionValues {
  return {
    type: question.type,
    text: question.text,
    time_limit_sec: question.time_limit_sec,
    points: question.points,
    round_id: fixedRoundId ?? question.round_id,
    options:
      question.options.length > 0
        ? question.options.map((option) => ({ text: option.text, is_correct: option.is_correct }))
        : emptyQuestion.options,
    text_answers: question.text_answers.length > 0 ? question.text_answers : [""],
  };
}

function toPayload(values: QuestionValues): QuestionInput {
  const base = {
    type: values.type,
    text: values.text.trim(),
    time_limit_sec: values.time_limit_sec,
    points: values.points,
    round_id: values.round_id,
  };

  if (values.type === "text") {
    return {
      ...base,
      options: [],
      text_answers: values.text_answers.map((item) => item.trim()).filter(Boolean),
    };
  }

  return {
    ...base,
    options: values.options.map((option) => ({ text: option.text.trim(), is_correct: option.is_correct })),
    text_answers: [],
  };
}

function listMessage(error: { message?: string; root?: { message?: string } } | undefined) {
  return error?.message || error?.root?.message;
}

function defaults(
  question: Question | null,
  fixedRoundId?: string,
  defaultPoints?: number,
  defaultType?: QuestionValues["type"],
): QuestionValues {
  if (question) return toValues(question, fixedRoundId);

  return {
    ...emptyQuestion,
    type: defaultType ?? emptyQuestion.type,
    points: defaultPoints ?? emptyQuestion.points,
    round_id: fixedRoundId ?? "",
  };
}

export function QuestionForm({
  question,
  rounds,
  fixedRoundId,
  defaultPoints,
  defaultType,
  onSubmit,
  onDelete,
  onUploadImage,
  onDeleteImage,
  onUploadAudio,
  onDeleteAudio,
}: {
  question: Question | null;
  rounds: Round[];
  /** Раунд задан контекстом (доска своей игры, секция раунда) — выбор скрыт */
  fixedRoundId?: string;
  /** Баллы по умолчанию для нового вопроса — например, номинал ячейки доски */
  defaultPoints?: number;
  /** Тип по умолчанию для нового вопроса */
  defaultType?: QuestionValues["type"];
  onSubmit: (body: QuestionInput, image: File | null, audio: File | null) => Promise<void>;
  onDelete?: () => Promise<void>;
  onUploadImage?: (file: File) => Promise<void>;
  onDeleteImage?: () => Promise<void>;
  onUploadAudio?: (file: File) => Promise<void>;
  onDeleteAudio?: () => Promise<void>;
}) {
  const [formError, setFormError] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [pendingAudio, setPendingAudio] = useState<File | null>(null);
  const [pendingAudioUrl, setPendingAudioUrl] = useState<string | null>(null);
  const { confirm, ConfirmModal } = useConfirm();
  const form = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: defaults(question, fixedRoundId, defaultPoints, defaultType),
  });
  const options = useFieldArray({ control: form.control, name: "options" });
  const answers = useWatch({ control: form.control, name: "text_answers" });
  const type = useWatch({ control: form.control, name: "type" });
  const optionValues = useWatch({ control: form.control, name: "options" });
  const roundId = useWatch({ control: form.control, name: "round_id" });

  useEffect(() => {
    form.reset(defaults(question, fixedRoundId, defaultPoints, defaultType));
  }, [form, question, fixedRoundId, defaultPoints, defaultType]);

  useEffect(
    () => () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    },
    [pendingPreview],
  );

  useEffect(
    () => () => {
      if (pendingAudioUrl) URL.revokeObjectURL(pendingAudioUrl);
    },
    [pendingAudioUrl],
  );

  async function submit(values: QuestionValues) {
    setFormError("");
    try {
      await onSubmit(toPayload(values), pendingImage, pendingAudio);
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        for (const [field, message] of Object.entries(error.fields)) {
          if (field === "text" || field === "type" || field === "time_limit_sec" || field === "points" || field === "round_id" || field === "options" || field === "text_answers") {
            form.setError(field, { message });
          }
        }
        return;
      }
      setFormError("Не удалось сохранить вопрос");
    }
  }

  function setCorrect(index: number, checked: boolean) {
    if (type === "single") {
      options.fields.forEach((_, optionIndex) => {
        form.setValue(`options.${optionIndex}.is_correct`, optionIndex === index);
      });
      return;
    }
    form.setValue(`options.${index}.is_correct`, checked);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(submit)}>
      {formError ? <Notice>{formError}</Notice> : null}
      <div>
        <Label htmlFor="question-type">Тип</Label>
        <Select
          id="question-type"
          value={type}
          onChange={(value) => {
            const next = value as QuestionValues["type"];
            form.setValue("type", next, { shouldDirty: true });
            if (next === "single") {
              let marked = false;
              options.fields.forEach((_, index) => {
                const correct = form.getValues(`options.${index}.is_correct`) && !marked;
                if (correct) marked = true;
                form.setValue(`options.${index}.is_correct`, correct);
              });
            }
          }}
        >
          <option value="single">{questionTypeLabel.single}</option>
          <option value="multiple">{questionTypeLabel.multiple}</option>
          <option value="text">{questionTypeLabel.text}</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="question-text">Вопрос</Label>
        <Textarea id="question-text" {...form.register("text")} />
        <FieldError>{form.formState.errors.text?.message}</FieldError>
      </div>
      <div className="flex flex-col gap-2">
        <Label>Картинка <span className="font-normal text-stone-400">(необязательно)</span></Label>
        {question ? (
          onUploadImage ? (
            <ImageDropzone
              previewUrl={question.image_url ?? null}
              busy={imageBusy}
              onFile={(file) => {
                setImageBusy(true);
                void onUploadImage(file)
                  .catch((error) => setFormError(error instanceof Error ? error.message : "Не удалось загрузить картинку"))
                  .finally(() => setImageBusy(false));
              }}
              onClear={
                question.image_url && onDeleteImage
                  ? () => {
                      setImageBusy(true);
                      void onDeleteImage()
                        .catch((error) => setFormError(error instanceof Error ? error.message : "Не удалось удалить картинку"))
                        .finally(() => setImageBusy(false));
                    }
                  : undefined
              }
            />
          ) : question.image_url ? (
            <img src={question.image_url} alt="" className="max-h-48 w-fit rounded-2xl object-contain" />
          ) : null
        ) : (
          <ImageDropzone
            previewUrl={pendingPreview}
            busy={form.formState.isSubmitting}
            onFile={(file) => {
              setPendingImage(file);
              setPendingPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return URL.createObjectURL(file);
              });
            }}
            onClear={() => {
              setPendingImage(null);
              setPendingPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return null;
              });
            }}
          />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label>Музыка <span className="font-normal text-stone-400">(необязательно)</span></Label>
        {question ? (
          onUploadAudio ? (
            <AudioDropzone
              previewUrl={question.audio_url ?? null}
              busy={audioBusy}
              onFile={(file) => {
                setAudioBusy(true);
                void onUploadAudio(file)
                  .catch((error) => setFormError(error instanceof Error ? error.message : "Не удалось загрузить аудио"))
                  .finally(() => setAudioBusy(false));
              }}
              onClear={
                question.audio_url && onDeleteAudio
                  ? () => {
                      setAudioBusy(true);
                      void onDeleteAudio()
                        .catch((error) => setFormError(error instanceof Error ? error.message : "Не удалось удалить аудио"))
                        .finally(() => setAudioBusy(false));
                    }
                  : undefined
              }
            />
          ) : question.audio_url ? (
            <audio controls preload="metadata" src={question.audio_url} className="w-full" />
          ) : null
        ) : (
          <AudioDropzone
            previewUrl={pendingAudioUrl}
            busy={form.formState.isSubmitting}
            onFile={(file) => {
              setPendingAudio(file);
              setPendingAudioUrl((current) => {
                if (current) URL.revokeObjectURL(current);
                return URL.createObjectURL(file);
              });
            }}
            onClear={() => {
              setPendingAudio(null);
              setPendingAudioUrl((current) => {
                if (current) URL.revokeObjectURL(current);
                return null;
              });
            }}
          />
        )}
      </div>
      {fixedRoundId ? null : (
        <div>
          <Label htmlFor="question-round">Раунд</Label>
          <Select
            id="question-round"
            value={roundId}
            onChange={(value) => form.setValue("round_id", value, { shouldDirty: true })}
          >
            <option value="" disabled>
              Выберите раунд
            </option>
            {rounds.map((round) => (
              <option key={round.id} value={round.id}>
                {round.title}
              </option>
            ))}
          </Select>
          <FieldError>{form.formState.errors.round_id?.message}</FieldError>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="question-time">Секунды</Label>
          <Input id="question-time" min={5} max={300} type="number" {...form.register("time_limit_sec", { valueAsNumber: true })} />
          <FieldError>{form.formState.errors.time_limit_sec?.message}</FieldError>
        </div>
        <div>
          <Label htmlFor="question-points">Баллы</Label>
          <Input id="question-points" min={1} max={10000} type="number" {...form.register("points", { valueAsNumber: true })} />
          <FieldError>{form.formState.errors.points?.message}</FieldError>
        </div>
      </div>

      {type === "text" ? (
        <div className="flex flex-col gap-2">
          <Label>Правильные ответы</Label>
          {answers.map((answer, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={answer}
                placeholder="Ответ"
                onChange={(event) => {
                  const next = [...form.getValues("text_answers")];
                  next[index] = event.target.value;
                  form.setValue("text_answers", next);
                }}
              />
              <Button
                tone="ghost"
                disabled={answers.length === 1}
                onClick={() => {
                  const next = form.getValues("text_answers").filter((_, itemIndex) => itemIndex !== index);
                  form.setValue("text_answers", next.length > 0 ? next : [""]);
                }}
              >
                Убрать
              </Button>
            </div>
          ))}
          <FieldError>{listMessage(form.formState.errors.text_answers)}</FieldError>
          <div>
            <Button
              tone="ghost"
              disabled={answers.length >= 20}
              onClick={() => form.setValue("text_answers", [...form.getValues("text_answers"), ""])}
            >
              Ещё ответ
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Label>Варианты</Label>
          {options.fields.map((field, index) => (
            <div key={field.id} className="flex items-start gap-2">
              <input
                type={type === "single" ? "radio" : "checkbox"}
                className="mt-3 accent-orange-600"
                name="correct-option"
                checked={Boolean(optionValues?.[index]?.is_correct)}
                onChange={(event) => setCorrect(index, event.target.checked)}
                aria-label="Правильный вариант"
              />
              <div className="flex-1">
                <Input {...form.register(`options.${index}.text`)} placeholder={`Вариант ${index + 1}`} />
                <FieldError>{form.formState.errors.options?.[index]?.text?.message}</FieldError>
              </div>
              <Button tone="ghost" disabled={options.fields.length <= 2} onClick={() => options.remove(index)}>
                Убрать
              </Button>
            </div>
          ))}
          <FieldError>{listMessage(form.formState.errors.options)}</FieldError>
          <div>
            <Button
              tone="ghost"
              disabled={options.fields.length >= 8}
              onClick={() => options.append({ text: "", is_correct: false })}
            >
              Ещё вариант
            </Button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button disabled={form.formState.isSubmitting} type="submit">
          {form.formState.isSubmitting ? "Сохраняем…" : question ? "Сохранить вопрос" : "Добавить вопрос"}
        </Button>
        {onDelete ? (
          <Button
            tone="danger"
            onClick={() =>
              confirm({
                title: "Удалить вопрос?",
                description: "Вопрос исчезнет из игры безвозвратно.",
                onConfirm: onDelete,
              })
            }
          >
            Удалить
          </Button>
        ) : null}
      </div>
      <ConfirmModal />
    </form>
  );
}
