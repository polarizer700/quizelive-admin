import { Link } from "@tanstack/react-router";
import { Clapperboard, Gauge, LayoutGrid, PanelLeftClose, PanelLeftOpen, ShieldAlert, ShoppingBag, Users } from "lucide-react";

import { canManageUsers, useSessionStore } from "@entities/session";
import { cn } from "@shared/lib/cn";

// Роутер склеивает className и activeProps.className — конфликтующие утилиты
// (bg-*, text-*, border-*) держим только в active/inactive вариантах.
const navLinkBaseClass = "nav-link flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium";
const navLinkActiveClass = "bg-stone-100 text-stone-900";
const navLinkInactiveClass = "text-stone-600 hover:bg-stone-100 hover:text-stone-900";

const toggleClass =
  "grid size-8 place-items-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-stone-700";

export function Sidebar({
  onNavigate,
  className,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const role = useSessionStore((state) => state.user?.role);
  const linkClass = cn(navLinkBaseClass, collapsed && "w-11 justify-center px-0");

  const toggleButton = onToggleCollapse ? (
    <button
      type="button"
      onClick={onToggleCollapse}
      aria-label={collapsed ? "Развернуть меню" : "Свернуть меню до иконок"}
      title={collapsed ? "Развернуть меню" : "Свернуть меню до иконок"}
      className={toggleClass}
    >
      {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
    </button>
  ) : null;

  return (
    <div className={cn("flex h-full flex-col py-6", collapsed ? "items-center px-2" : "px-4", className)}>
      <div className={cn("flex w-full", collapsed ? "flex-col items-center gap-3" : "items-start justify-between gap-2 px-2")}>
        {collapsed ? (
          <>
            {toggleButton}
            <p className="text-lg font-semibold leading-none tracking-tight text-ink" title="QuizeLive Студия">
              QL
            </p>
          </>
        ) : (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">QuizeLive</p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-ink">Студия</p>
              <p className="mt-1 text-xs text-stone-500">викторины · квизы · своя игра</p>
            </div>
            {toggleButton}
          </>
        )}
      </div>

      <nav className={cn("relative mt-8 flex w-full flex-col gap-2", collapsed && "items-center")}>
        {collapsed ? null : (
          <p className="mb-1 px-3 text-xs font-medium uppercase tracking-wider text-stone-400">Меню</p>
        )}
        <Link
          to="/dashboard"
          onClick={onNavigate}
          title={collapsed ? "Обзор" : undefined}
          className={linkClass}
          activeProps={{ className: navLinkActiveClass }}
          inactiveProps={{ className: navLinkInactiveClass }}
        >
          <Gauge size={16} className="shrink-0" />
          {collapsed ? <span className="sr-only">Обзор</span> : "Обзор"}
        </Link>
        <Link
          to="/quizzes"
          onClick={onNavigate}
          title={collapsed ? "Игры" : undefined}
          className={linkClass}
          activeProps={{ className: navLinkActiveClass }}
          inactiveProps={{ className: navLinkInactiveClass }}
          activeOptions={{ includeSearch: false }}
        >
          <LayoutGrid size={16} className="shrink-0" />
          {collapsed ? <span className="sr-only">Игры</span> : "Игры"}
        </Link>
        <Link
          to="/library"
          onClick={onNavigate}
          title={collapsed ? "Мои покупки" : undefined}
          className={linkClass}
          activeProps={{ className: navLinkActiveClass }}
          inactiveProps={{ className: navLinkInactiveClass }}
        >
          <ShoppingBag size={16} className="shrink-0" />
          {collapsed ? <span className="sr-only">Мои покупки</span> : "Мои покупки"}
        </Link>
        {canManageUsers(role) ? (
          <Link
            to="/users"
            onClick={onNavigate}
            title={collapsed ? "Пользователи" : undefined}
            className={linkClass}
            activeProps={{ className: navLinkActiveClass }}
            inactiveProps={{ className: navLinkInactiveClass }}
          >
            <Users size={16} className="shrink-0" />
            {collapsed ? <span className="sr-only">Пользователи</span> : "Пользователи"}
          </Link>
        ) : null}
        {canManageUsers(role) ? (
          <Link
            to="/moderation"
            onClick={onNavigate}
            title={collapsed ? "Модерация" : undefined}
            className={linkClass}
            activeProps={{ className: navLinkActiveClass }}
            inactiveProps={{ className: navLinkInactiveClass }}
          >
            <ShieldAlert size={16} className="shrink-0" />
            {collapsed ? <span className="sr-only">Модерация</span> : "Модерация"}
          </Link>
        ) : null}
      </nav>

      <div className="relative mt-auto flex w-full flex-col items-center gap-3">
        {collapsed ? (
          <div
            className="grid size-9 place-items-center rounded-lg bg-orange-50 text-orange-600"
            title="Готово к эфиру"
          >
            <Clapperboard size={18} />
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-orange-50 text-orange-600">
              <Clapperboard size={18} />
            </div>
            <p className="text-xs font-medium leading-snug text-stone-600">
              Готово
              <br />к эфиру
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
