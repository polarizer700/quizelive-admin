import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookX, CheckCheck, Plus, RotateCcw, ScanSearch, ShieldAlert, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";

import {
  createStopWord,
  deleteStopWord,
  formatDeadlineLeft,
  isDeadlineExpired,
  listModerationFlags,
  listStopWords,
  moderationFieldLabel,
  moderationKeys,
  moderationStatusLabel,
  resolveModerationFlag,
  restoreModerationQuestion,
  runModerationScan,
  type ModerationFlagStatus,
} from "@entities/moderation";
import { errorMessage } from "@shared/api";
import { formatDateTime } from "@shared/lib/format";
import { Badge, Button, Input, Label, Modal, Notice, PageHeader, Panel, Select, useConfirm } from "@shared/ui";

const limit = 20;

const statusTone: Record<ModerationFlagStatus, "editor" | "published" | "draft"> = {
  open: "editor",
  reviewed: "published",
  dismissed: "draft",
};

const statusOptions: Array<{ value: string; label: string }> = [
  { value: "open", label: "Новые" },
  { value: "reviewed", label: "Проверенные" },
  { value: "dismissed", label: "Ложные" },
  { value: "", label: "Все" },
];

export function ModerationPage() {
  const queryClient = useQueryClient();

  const [wordInput, setWordInput] = useState("");
  const [wordOpen, setWordOpen] = useState(false);
  const [wordSearch, setWordSearch] = useState("");
  const [wordsOffset, setWordsOffset] = useState(0);
  const [flagsOffset, setFlagsOffset] = useState(0);
  const [flagStatus, setFlagStatus] = useState("open");
  const [tab, setTab] = useState<"words" | "flags">("words");
  const [actionError, setActionError] = useState("");
  const [scanInfo, setScanInfo] = useState("");
  const { confirm, ConfirmModal } = useConfirm();

  const wordsQuery = { limit, offset: wordsOffset, q: wordSearch };
  const words = useQuery({
    queryKey: moderationKeys.stopWords(wordsQuery),
    queryFn: () => listStopWords(wordsQuery),
  });

  const flagsQuery = { limit, offset: flagsOffset, status: flagStatus };
  const flags = useQuery({
    queryKey: moderationKeys.flags(flagsQuery),
    queryFn: () => listModerationFlags(flagsQuery),
  });

  // Есть ли совпадения вообще — решает, показывать ли вкладку «Совпадения».
  const flagsAny = useQuery({
    queryKey: moderationKeys.flags({ limit: 1, offset: 0, status: "" }),
    queryFn: () => listModerationFlags({ limit: 1, offset: 0, status: "" }),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: moderationKeys.all });
  };

  const addWord = useMutation({
    mutationFn: (word: string) => createStopWord(word),
    onSuccess: async () => {
      setWordInput("");
      setWordOpen(false);
      setActionError("");
      await refresh();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось добавить слово")),
  });

  const removeWord = useMutation({
    mutationFn: (stopWordId: string) => deleteStopWord(stopWordId),
    onSuccess: async () => {
      setActionError("");
      await refresh();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось удалить слово")),
  });

  const resolve = useMutation({
    mutationFn: ({ flagId, status }: { flagId: string; status: ModerationFlagStatus }) =>
      resolveModerationFlag(flagId, status),
    onSuccess: async () => {
      setActionError("");
      await refresh();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось обновить статус")),
  });

  const scan = useMutation({
    mutationFn: () => runModerationScan(),
    onSuccess: async (result) => {
      setActionError("");
      setScanInfo(
        `Проверено текстов: ${result.texts_scanned}, новых совпадений: ${result.flags_new}, открытых: ${result.flags_open}.`,
      );
      await refresh();
    },
    onError: (error) => {
      setScanInfo("");
      setActionError(errorMessage(error, "Не удалось запустить проверку"));
    },
  });

  const restore = useMutation({
    mutationFn: (questionId: string) => restoreModerationQuestion(questionId),
    onSuccess: async () => {
      setActionError("");
      await refresh();
    },
    onError: (error) => setActionError(errorMessage(error, "Не удалось вернуть вопрос")),
  });

  const wordsTotal = words.data?.total ?? 0;
  const flagsTotal = flagsAny.data?.total ?? 0;
  const flagsPageTotal = flags.data?.total ?? 0;
  const hasFlags = flagsTotal > 0;

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        eyebrow="Безопасность"
        title="Модерация"
        description="Стоп-слова для публикаций в РФ: сканер проверяет названия и описания игр, тексты вопросов, категории и ответы — при каждом сохранении и каждую ночь."
        action={
          <Button tone="signal" onClick={() => scan.mutate()} disabled={scan.isPending}>
            <ScanSearch size={16} />
            {scan.isPending ? "Проверяем…" : "Проверить сейчас"}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-600 shadow-sm">
          <BookX size={14} className="text-stone-400" />
          Слов в словаре
          <span className="font-semibold text-ink">{wordsTotal}</span>
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-600 shadow-sm">
          <ShieldAlert size={14} className="text-stone-400" />
          Совпадений
          <span className="font-semibold text-ink">{flagsTotal}</span>
        </span>
      </div>

      {hasFlags ? (
        <nav className="flex w-fit gap-1 rounded-lg bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setTab("words")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
              tab === "words" ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Словарь
          </button>
          <button
            type="button"
            onClick={() => setTab("flags")}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition ${
              tab === "flags" ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Совпадения
            <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-xs font-medium text-orange-700">
              {flagsTotal}
            </span>
          </button>
        </nav>
      ) : null}

      {actionError ? <Notice>{actionError}</Notice> : null}
      {scanInfo ? <Notice tone="info">{scanInfo}</Notice> : null}

      {!hasFlags || tab === "words" ? (
      <Panel
        title="Словарь стоп-слов"
        delay={140}
        action={
          <Button onClick={() => setWordOpen(true)}>
            <Plus size={16} />
            Добавить слово
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-64"
            value={wordSearch}
            onChange={(event) => {
              setWordSearch(event.target.value);
              setWordsOffset(0);
            }}
            placeholder="Найти слово…"
            aria-label="Поиск по словарю"
          />
        </div>

        {words.isLoading ? <p className="mt-4 text-sm text-stone-500">Загрузка…</p> : null}
        {words.isError ? <div className="mt-4"><Notice>{errorMessage(words.error, "Не удалось загрузить словарь")}</Notice></div> : null}

        {words.data && words.data.items.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                  <th className="py-2 pr-3">Слово</th>
                  <th className="py-2 pr-3">Добавлено</th>
                  <th className="py-2 text-right"><span className="sr-only">Действия</span></th>
                </tr>
              </thead>
              <tbody>
                {words.data.items.map((word) => (
                  <tr key={word.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="py-2.5 pr-3 font-medium text-ink">{word.word}</td>
                    <td className="py-2.5 pr-3 text-stone-500">{formatDateTime(word.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Удалить «${word.word}»`}
                        title={`Удалить «${word.word}»`}
                        className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                        onClick={() =>
                          confirm({
                            title: `Удалить слово «${word.word}»?`,
                            description: "Связанные флаги тоже удалятся.",
                            onConfirm: () => removeWord.mutate(word.id),
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {words.data && words.data.items.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">Словарь пуст — добавьте первое стоп-слово.</p>
        ) : null}

        {wordsTotal > limit ? (
          <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
            <span>
              {wordsOffset + 1}–{Math.min(wordsOffset + limit, wordsTotal)} из {wordsTotal}
            </span>
            <div className="flex gap-2">
              <Button tone="ghost" disabled={wordsOffset === 0} onClick={() => setWordsOffset((value) => Math.max(0, value - limit))}>
                Назад
              </Button>
              <Button tone="ghost" disabled={wordsOffset + limit >= wordsTotal} onClick={() => setWordsOffset((value) => value + limit)}>
                Дальше
              </Button>
            </div>
          </div>
        ) : null}
      </Panel>
      ) : null}

      {hasFlags && tab === "flags" ? (
      <Panel
        title="Найденные совпадения"
        delay={180}
        action={
          <div className="w-44">
            <Select
              value={flagStatus}
              onChange={(value) => {
                setFlagStatus(value);
                setFlagsOffset(0);
              }}
              aria-label="Фильтр по статусу"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        }
      >
        {flags.isLoading ? <p className="text-sm text-stone-500">Загрузка…</p> : null}
        {flags.isError ? <Notice>{errorMessage(flags.error, "Не удалось загрузить совпадения")}</Notice> : null}

        {flags.data && flags.data.items.length === 0 ? (
          <p className="text-sm text-stone-500">Совпадений нет — всё чисто.</p>
        ) : null}

        {flags.data && flags.data.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                  <th className="py-2 pr-3">Слово</th>
                  <th className="py-2 pr-3">Где нашлось</th>
                  <th className="py-2 pr-3">Игра</th>
                  <th className="py-2 pr-3">Фрагмент</th>
                  <th className="py-2 pr-3">Статус</th>
                  <th className="py-2 pr-3">Исправить до</th>
                  <th className="py-2 pr-3">Действия</th>
                </tr>
              </thead>
              <tbody>
                {flags.data.items.map((flag) => (
                  <tr key={flag.id} className="border-b border-stone-200 align-top">
                    <td className="py-2.5 pr-3 font-medium text-ink">{flag.stop_word}</td>
                    <td className="py-2.5 pr-3 text-stone-600">{moderationFieldLabel[flag.field]}</td>
                    <td className="py-2.5 pr-3 text-stone-600">{flag.quiz_title}</td>
                    <td className="max-w-56 py-2.5 pr-3 text-stone-600">
                      <span className="line-clamp-2">{flag.excerpt}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={statusTone[flag.status]}>{moderationStatusLabel[flag.status]}</Badge>
                        {flag.question_hidden ? <Badge tone="danger">Вопрос скрыт</Badge> : null}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-stone-600">
                      {flag.status === "open" ? (
                        <span className={isDeadlineExpired(flag.fix_deadline) ? "font-medium text-red-600" : undefined}>
                          {formatDeadlineLeft(flag.fix_deadline)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1.5">
                        {flag.question_hidden && flag.question_id ? (
                          <Button
                            tone="ghost"
                            className="px-2.5 py-1 text-xs"
                            title="Вернуть вопрос пользователю (обращение в поддержку); дедлайн начнётся заново"
                            onClick={() => restore.mutate(flag.question_id!)}
                            disabled={restore.isPending}
                          >
                            <Undo2 size={13} />
                            Вернуть вопрос
                          </Button>
                        ) : null}
                        {flag.status !== "reviewed" ? (
                          <Button
                            tone="ghost"
                            className="px-2.5 py-1 text-xs"
                            title="Текст допустим, совпадение разобрано"
                            onClick={() => resolve.mutate({ flagId: flag.id, status: "reviewed" })}
                          >
                            <CheckCheck size={13} />
                            Проверено
                          </Button>
                        ) : null}
                        {flag.status !== "dismissed" ? (
                          <Button
                            tone="ghost"
                            className="px-2.5 py-1 text-xs"
                            title="Ложное срабатывание — больше не показывать для этого текста"
                            onClick={() => resolve.mutate({ flagId: flag.id, status: "dismissed" })}
                          >
                            Ложное
                          </Button>
                        ) : null}
                        {flag.status !== "open" ? (
                          <Button
                            tone="ghost"
                            className="px-2.5 py-1 text-xs"
                            title="Вернуть в очередь на разбор"
                            onClick={() => resolve.mutate({ flagId: flag.id, status: "open" })}
                          >
                            <RotateCcw size={13} />
                            Открыть
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {flagsPageTotal > limit ? (
          <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
            <span>
              {flagsOffset + 1}–{Math.min(flagsOffset + limit, flagsPageTotal)} из {flagsPageTotal}
            </span>
            <div className="flex gap-2">
              <Button tone="ghost" disabled={flagsOffset === 0} onClick={() => setFlagsOffset((value) => Math.max(0, value - limit))}>
                Назад
              </Button>
              <Button tone="ghost" disabled={flagsOffset + limit >= flagsPageTotal} onClick={() => setFlagsOffset((value) => value + limit)}>
                Дальше
              </Button>
            </div>
          </div>
        ) : null}
      </Panel>
      ) : null}

      <Modal
        open={wordOpen}
        title="Новое стоп-слово"
        description="Сканер проверяет названия и описания игр, тексты вопросов, категории и ответы."
        onClose={() => setWordOpen(false)}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const word = wordInput.trim();
            if (word.length >= 2) addWord.mutate(word);
          }}
        >
          <div>
            <Label htmlFor="stop-word">Слово или фраза</Label>
            <Input
              id="stop-word"
              value={wordInput}
              onChange={(event) => setWordInput(event.target.value)}
              placeholder="например: наркотики"
              minLength={2}
              maxLength={100}
            />
          </div>
          <div>
            <Button type="submit" disabled={addWord.isPending || wordInput.trim().length < 2}>
              {addWord.isPending ? "Добавляем…" : "Добавить"}
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal />
    </div>
  );
}
