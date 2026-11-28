import { CalendarDays, Mail, Shield } from "lucide-react";

import { roleLabel, useSessionStore } from "@entities/session";
import { Panel } from "@shared/ui";

export function ProfilePage() {
  const user = useSessionStore((state) => state.user);

  if (!user) return null;

  const createdAt = new Date(user.created_at).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-2xl">
      <Panel title="Учётная запись">
        <div className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-orange-600 text-2xl font-semibold uppercase text-white">
            {user.email.trim()[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{user.email}</p>
            <p className="text-xs text-stone-500">{roleLabel[user.role]}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3">
            <Mail size={16} className="shrink-0 text-stone-400" />
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Почта</dt>
            <dd className="ml-auto truncate text-sm font-medium text-ink">{user.email}</dd>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3">
            <Shield size={16} className="shrink-0 text-stone-400" />
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Роль</dt>
            <dd className="ml-auto text-sm font-medium text-ink">{roleLabel[user.role]}</dd>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3">
            <CalendarDays size={16} className="shrink-0 text-stone-400" />
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">В студии с</dt>
            <dd className="ml-auto text-sm font-medium text-ink">{createdAt}</dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}
