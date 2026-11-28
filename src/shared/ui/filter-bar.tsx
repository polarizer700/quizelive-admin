import { ListFilter, X } from "lucide-react";

import { optionLabel, type ActiveFilters, type FilterDef } from "@shared/lib/filters";

import { Button } from "./button";
import { Input } from "./field";

/**
 * Панель над списком: строка поиска, чипы активных фильтров
 * и кнопка открытия drawer со всеми фильтрами.
 */
export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Поиск",
  searchLabel = "Поиск",
  defs,
  values,
  onAddClick,
  onChipClick,
  onChipRemove,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  defs: FilterDef[];
  values: ActiveFilters;
  onAddClick: () => void;
  onChipClick: (key: string) => void;
  onChipRemove: (key: string) => void;
}) {
  const active = defs.filter((def) => (values[def.key]?.length ?? 0) > 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="min-w-0 flex-1">
          <Input
            type="search"
            value={search}
            placeholder={searchPlaceholder}
            aria-label={searchLabel}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <Button tone="ghost" className="shrink-0" onClick={onAddClick}>
          <ListFilter size={16} />
          Добавить фильтр
          {active.length > 0 ? (
            <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-xs font-medium text-orange-700">{active.length}</span>
          ) : null}
        </Button>
      </div>

      {active.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {active.map((def) => {
            const selected = values[def.key] ?? [];
            return (
              <span
                key={def.key}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-sm text-stone-700 shadow-sm"
              >
                <button type="button" className="min-w-0 truncate hover:underline" onClick={() => onChipClick(def.key)}>
                  {def.label}: {selected.map((value) => optionLabel(def, value)).join(", ")}
                </button>
                <button
                  type="button"
                  aria-label={`Убрать фильтр «${def.label}»`}
                  className="shrink-0 text-stone-400 transition hover:text-red-600"
                  onClick={() => onChipRemove(def.key)}
                >
                  <X size={14} />
                </button>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
