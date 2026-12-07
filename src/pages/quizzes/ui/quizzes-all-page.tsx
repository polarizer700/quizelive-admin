import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, Link2, PencilLine } from "lucide-react";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { gameTypeLabel, useSessionStore } from "@entities/session";
import { billingKeys, getBillingLibrary } from "@entities/billing";
import { issueHostToken, listPublicGames, publicGameKeys } from "@entities/quiz";
import type { PublicGame } from "@entities/quiz";
import { ApiError, errorMessage } from "@shared/api";
import { tvDeepLink } from "@shared/config/play";
import { formatDateTime } from "@shared/lib/format";
import { Badge, Button, Notice } from "@shared/ui";

import { useDebouncedValue, useQuizFilters } from "../model/filters";
import { QuizFilters } from "./quiz-filters";

const limit = 20;

export function QuizzesAllPage() {
  const user = useSessionStore((state) => state.user);
  const [offset, setOffset] = useState(0);
  const filters = useQuizFilters(false);
  const [copiedId, setCopiedId] = useState("");
  const [pendingId, setPendingId] = useState("");
  const [actionError, setActionError] = useState("");

  const search = useDebouncedValue(filters.q.trim());

  // При смене фильтров возвращаемся на первую страницу (подстройка при рендере, без эффекта)
  const filterKey = `${search} ${JSON.stringify(filters.query)}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setOffset(0);
  }

  const publicGames = useQuery({
    queryKey: publicGameKeys.list({ limit, offset, game_type: filters.query.game_type, category: filters.query.category, q: search }),
    queryFn: () =>
      listPublicGames({ limit, offset, game_type: filters.query.game_type, category: filters.query.category, q: search }),
  });

  // Ссылка ведёт на сам экран игры в play-приложении (/tv), а не на карточку в студии.
  async function copyGameLink(gameId: string) {
    setActionError("");
    setPendingId(gameId);
    try {
      const host = await issueHostToken(gameId);
      await navigator.clipboard.writeText(tvDeepLink(host.token));
      setCopiedId(gameId);
      window.setTimeout(() => setCopiedId((current) => (current === gameId ? "" : current)), 2000);
    } catch (error) {
      setActionError(
        error instanceof ApiError && error.status === 403
          ? "Ссылку на игру может получить только её автор, ведущий или админ"
          : errorMessage(error, "Не удалось получить ссылку на игру"),
      );
    } finally {
      setPendingId("");
    }
  }

  const library = useQuery({ queryKey: billingKeys.library(), queryFn: getBillingLibrary });
  const purchasedIds = new Set(library.data?.items.map((game) => game.id));
  const total = publicGames.data?.total ?? 0;

  return (
    <>
      {actionError ? <Notice>{actionError}</Notice> : null}
      {publicGames.isError ? (
        <Notice>{errorMessage(publicGames.error, "Не удалось загрузить каталог")}</Notice>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-ink">Все опубликованные</h2>
        <QuizFilters filters={filters} />
        {publicGames.isLoading ? <p className="text-sm text-stone-500">Загрузка…</p> : null}
        {publicGames.data ? (
          <PublicGameTable
            games={publicGames.data.items}
            userId={user?.id ?? ""}
            userRole={user?.role}
            copiedId={copiedId}
            pendingId={pendingId}
            onCopy={(gameId) => void copyGameLink(gameId)}
            purchasedIds={purchasedIds}
          />
        ) : null}
      </section>

      {total > limit ? (
        <div className="flex items-center justify-between text-sm text-stone-600">
          <span>
            {offset + 1}–{Math.min(offset + limit, total)} из {total}
          </span>
          <div className="flex gap-2">
            <Button tone="ghost" disabled={offset === 0} onClick={() => setOffset((value) => Math.max(0, value - limit))}>
              Назад
            </Button>
            <Button tone="ghost" disabled={offset + limit >= total} onClick={() => setOffset((value) => value + limit)}>
              Дальше
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function PublicGameTable({
  games,
  userId,
  userRole,
  copiedId,
  pendingId,
  onCopy,
  purchasedIds,
}: {
  games: PublicGame[];
  userId: string;
  userRole?: string;
  copiedId: string;
  pendingId: string;
  onCopy: (gameId: string) => void;
  purchasedIds: Set<string>;
}) {
  const reduceMotion = useReducedMotion();

  if (games.length === 0) {
    return <p className="text-sm text-stone-500">Пока нет опубликованных игр.</p>;
  }

  return (
    <div className="grid gap-3">
      {games.map((game, index) => {
        const own = userId === game.owner_id || userRole === "admin";
        const purchased = purchasedIds.has(game.id);
        const available = own || purchased || game.price_kopecks === 0;
        return (
          <motion.article
            key={game.id}
            className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-stone-300 hover:shadow-md md:flex-row md:items-center md:justify-between"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.03, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-semibold text-ink">{game.title}</h3>
                <Badge tone="editor">{gameTypeLabel[game.game_type]}</Badge>
                {own ? <Badge tone="published">Ваша</Badge> : null}
                {purchased && !own ? <Badge tone="published">Куплена</Badge> : null}
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {game.questions_count} вопросов · {formatDateTime(game.created_at)}
              </p>
              {game.description ? (
                <p className="mt-2 line-clamp-2 text-sm leading-5 text-stone-600">{game.description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {available ? (
                <>
                  <Button
                    tone="ghost"
                    onClick={() => onCopy(game.id)}
                    disabled={pendingId === game.id}
                    aria-label="Скопировать ссылку на игру"
                  >
                    {copiedId === game.id ? <Check size={16} /> : <Link2 size={16} />}
                    {copiedId === game.id ? "Скопировано" : pendingId === game.id ? "Получаем…" : "Ссылка на игру"}
                  </Button>
                  <Link
                    to="/games/$gameId"
                    params={{ gameId: game.id }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
                  >
                    Открыть
                    <ArrowUpRight size={14} />
                  </Link>
                </>
              ) : (
                <Link
                  to="/checkout"
                  search={{ quiz: game.id, source: "admin" }}
                  className="inline-flex items-center rounded-lg bg-orange-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-orange-700"
                >
                  Купить · {(game.price_kopecks / 100).toLocaleString("ru-RU")} ₽
                </Link>
              )}
              {own ? (
                <Link
                  to="/quizzes/$quizId"
                  params={{ quizId: game.id }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:bg-stone-50"
                >
                  <PencilLine size={14} />
                  Править
                </Link>
              ) : null}
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
