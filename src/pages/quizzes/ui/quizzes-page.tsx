import { Link, Outlet } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { canEditQuizzes, useSessionStore } from "@entities/session";
import { useQuizWizardStore } from "@features/quiz-wizard";
import { PageHeader } from "@shared/ui";

// Роутер склеивает className и activeProps.className, поэтому конфликтующие
// утилиты (bg-*, text-*) выносим в active/inactive — иначе побеждает порядок в CSS.
const tabBaseClass =
  "rounded-md px-4 py-1.5 text-sm font-medium transition";
const tabActiveClass = "bg-white text-stone-900 shadow-sm";
const tabInactiveClass = "text-stone-600 hover:text-stone-900";

export function QuizzesPage() {
  const user = useSessionStore((state) => state.user);
  const canEdit = canEditQuizzes(user?.role);
  const openWizard = useQuizWizardStore((state) => state.setOpen);

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        eyebrow="Витрина"
        title="Игры"
        description="Готовьте вопросы, публикуйте пакет и открывайте экран в зале."
        action={
          canEdit ? (
            <button
              type="button"
              onClick={() => openWizard(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-orange-700"
            >
              <Plus size={16} />
              Новая игра
            </button>
          ) : null
        }
      />

      <nav className="flex w-fit gap-1 rounded-lg bg-stone-100 p-1">
        <Link
          to="/quizzes/mine"
          className={tabBaseClass}
          activeProps={{ className: tabActiveClass }}
          inactiveProps={{ className: tabInactiveClass }}
        >
          Мои
        </Link>
        <Link
          to="/quizzes/all"
          className={tabBaseClass}
          activeProps={{ className: tabActiveClass }}
          inactiveProps={{ className: tabInactiveClass }}
        >
          Все игры
        </Link>
      </nav>

      <Outlet />
    </div>
  );
}
