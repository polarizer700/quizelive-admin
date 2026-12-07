import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { billingKeys, getBillingLibrary } from "@entities/billing";
import { errorMessage } from "@shared/api";
import { Notice, PageHeader } from "@shared/ui";

export function LibraryPage() {
  const library = useQuery({ queryKey: billingKeys.library(), queryFn: getBillingLibrary });

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        eyebrow="Библиотека"
        title="Мои покупки"
        description="Купленные игры привязаны к аккаунту и доступны в любом браузере."
      />
      {library.isError ? <Notice>{errorMessage(library.error, "Не удалось загрузить покупки")}</Notice> : null}
      {library.isLoading ? <p className="text-sm text-stone-500">Загрузка…</p> : null}
      {library.data?.items.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm leading-6 text-stone-600">
          Пока нет купленных игр.{" "}
          <Link to="/quizzes/all" className="font-medium text-orange-700 underline">
            Открыть каталог
          </Link>
        </div>
      ) : null}
      <div className="grid gap-3">
        {library.data?.items.map((game) => (
          <article
            key={game.id}
            className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between"
          >
            <div>
              <h2 className="font-semibold text-ink">{game.title}</h2>
              <p className="mt-1 text-xs text-stone-500">{game.questions_count} вопросов</p>
              {game.description ? <p className="mt-2 text-sm text-stone-600">{game.description}</p> : null}
            </div>
            <Link
              to="/games/$gameId"
              params={{ gameId: game.id }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-700"
            >
              Открыть
              <ArrowUpRight size={14} />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
