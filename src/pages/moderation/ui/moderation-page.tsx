import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookX, CheckCheck, RotateCcw, ScanSearch, ShieldAlert, Trash2 } from "lucide-react";
import { useState } from "react";

import {
  createStopWord,
  deleteStopWord,
  listModerationFlags,
  listStopWords,
  moderationFieldLabel,
  moderationKeys,
  moderationStatusLabel,
  resolveModerationFlag,
  runModerationScan,
  type ModerationFlagStatus,
} from "@entities/moderation";
import { errorMessage } from "@shared/api";
import { Badge, Button, Input, Label, Notice, PageHeader, Panel, Select, StatCard } from "@shared/ui";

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
  const [wordSearch, setWordSearch] = useState("");
  const [wordsOffset, setWordsOffset] = useState(0);
  const [flagsOffset, setFlagsOffset] = useState(0);
  const [flagStatus, setFlagStatus] = useState("open");
  const [actionError, setActionError] = useState("");
  const [scanInfo, setScanInfo] = useState("");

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

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: moderationKeys.all });
  };

  const addWord = useMutation({
    mutationFn: (word: string) => createStopWord(word),
    onSuccess: async () => {
      setWordInput("");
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

  const wordsTotal = words.data?.total ?? 0;
  const flagsTotal = flags.data?.total ?? 0;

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

      <div className="grid gap-4 md:grid-cols-2">
        <StatCard
          label="Слов в словаре"
          value={wordsTotal}
          hint="стоп-слова и фразы"
          icon={<BookX size={18} />}
          delay={40}
        />
        <StatCard
          label="Совпадений"
          value={flagsTotal}
          hint={flagStatus ? moderationStatusLabel[flagStatus as ModerationFlagStatus]?.toLowerCase() : "всего"}
          icon={<ShieldAlert size={18} />}
          delay={100}
        />
      </div>

      {actionError ? <Notice>{actionError}</Notice> : null}
      {scanInfo ? <Notice>{scanInfo}</Notice> : null}

      <Panel title="Словарь стоп-слов" delay={140}>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const word = wordInput.trim();
            if (word.length >= 2) addWord.mutate(word);
          }}
        >
          <div className="min-w-56 flex-1">
            <Label htmlFor="stop-word">Новое слово или фраза</Label>
            <Input
              id="stop-word"
              value={wordInput}
              onChange={(event) => setWordInput(event.target.value)}
              placeholder="например: наркотики"
              minLength={2}
              maxLength={100}
            />
          </div>
          <Button type="submit" disabled={addWord.isPending || wordInput.trim().length < 2}>
            Добавить
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-3">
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
          <ul className="mt-4 flex flex-wrap gap-2">
            {words.data.items.map((word) => (
              <li
                key={word.id}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-paper px-3 py-1.5 font-mono text-sm font-bold text-ink"
              >
                {word.word}
                <button
                  type="button"
                  aria-label={`Удалить «${word.word}»`}
                  title={`Удалить «${word.word}»`}
                  className="text-stone-400 transition hover:text-pink"
                  onClick={() => {
                    if (window.confirm(`Удалить слово «${word.word}»? Связанные флаги тоже удалятся.`)) {
                      removeWord.mutate(word.id);
                    }
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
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

      <Panel
        title="Найденные совпадения"
        delay={180}
        action={
          <div className="w-44">
            <Select
              value={flagStatus}
              onChange={(event) => {
                setFlagStatus(event.target.value);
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
                <tr className="border-b-2 border-ink text-left font-mono text-xs font-bold uppercase tracking-wide text-stone-500">
                  <th className="py-2 pr-3">Слово</th>
                  <th className="py-2 pr-3">Где нашлось</th>
                  <th className="py-2 pr-3">Игра</th>
                  <th className="py-2 pr-3">Фрагмент</th>
                  <th className="py-2 pr-3">Статус</th>
                  <th className="py-2 pr-3">Действия</th>
                </tr>
              </thead>
              <tbody>
                {flags.data.items.map((flag) => (
                  <tr key={flag.id} className="border-b border-stone-200 align-top">
                    <td className="py-2.5 pr-3 font-mono font-bold text-ink">{flag.stop_word}</td>
                    <td className="py-2.5 pr-3 text-stone-600">{moderationFieldLabel[flag.field]}</td>
                    <td className="py-2.5 pr-3 text-stone-600">{flag.quiz_title}</td>
                    <td className="max-w-56 py-2.5 pr-3 text-stone-600">
                      <span className="line-clamp-2">{flag.excerpt}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={statusTone[flag.status]}>{moderationStatusLabel[flag.status]}</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1.5">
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

        {flagsTotal > limit ? (
          <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
            <span>
              {flagsOffset + 1}–{Math.min(flagsOffset + limit, flagsTotal)} из {flagsTotal}
            </span>
            <div className="flex gap-2">
              <Button tone="ghost" disabled={flagsOffset === 0} onClick={() => setFlagsOffset((value) => Math.max(0, value - limit))}>
                Назад
              </Button>
              <Button tone="ghost" disabled={flagsOffset + limit >= flagsTotal} onClick={() => setFlagsOffset((value) => value + limit)}>
                Дальше
              </Button>
            </div>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
