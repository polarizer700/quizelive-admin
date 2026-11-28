import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@shared/lib/cn";

const control =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-ink shadow-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20";

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-stone-700" htmlFor={htmlFor}>
      {children}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-24 resize-y", className)} {...props} />;
}

type SelectOption = { value: string; label: ReactNode; disabled?: boolean };

// Достаём варианты из <option>-детей — вызовы выглядят как у нативного селекта.
function parseOptions(children: ReactNode): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child) || child.type !== "option") return [];
    const props = child.props as { value?: string; disabled?: boolean; children?: ReactNode };
    return [{ value: String(props.value ?? ""), label: props.children, disabled: props.disabled }];
  });
}

/**
 * Кастомный селект в общем стиле: нативный системный дропдаун не используем,
 * список рисуем сами. Варианты передаются <option>-детьми, как в нативном select.
 */
export function Select({
  id,
  className,
  value,
  onChange,
  children,
  disabled,
  placeholder,
  "aria-label": ariaLabel,
}: {
  id?: string;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
  children?: ReactNode;
  disabled?: boolean;
  placeholder?: string;
  "aria-label"?: string;
}) {
  const options = parseOptions(children);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);

  const currentIndex = options.findIndex((option) => option.value === value);
  const current = currentIndex >= 0 ? options[currentIndex] : undefined;

  // Закрытие по клику вне и по Escape
  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pick(option: SelectOption) {
    if (option.disabled) return;
    onChange?.(option.value);
    setOpen(false);
  }

  function move(direction: 1 | -1) {
    const enabled = options.map((option, index) => ({ option, index })).filter(({ option }) => !option.disabled);
    if (enabled.length === 0) return;
    const position = enabled.findIndex(({ index }) => index === (highlight >= 0 ? highlight : currentIndex));
    const next = enabled[(position + direction + enabled.length) % enabled.length];
    if (next) setHighlight(next.index);
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          control,
          "flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60",
          open && "border-orange-500 ring-2 ring-orange-500/20",
        )}
        onClick={() => {
          setOpen((current) => !current);
          setHighlight(currentIndex);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            move(1);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            move(-1);
          } else if ((event.key === "Enter" || event.key === " ") && open && highlight >= 0) {
            event.preventDefault();
            const option = options[highlight];
            if (option) pick(option);
          }
        }}
      >
        <span className={cn("min-w-0 flex-1 truncate", !current && "text-stone-400")}>
          {current ? current.label : (placeholder ?? "—")}
        </span>
        <ChevronDown size={16} className={cn("shrink-0 transition", open && "rotate-180")} />
      </button>
      {open ? (
        <div role="listbox" className="absolute z-40 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white py-1 shadow-lg">
          {options.map((option, index) => (
            <button
              key={option.value || `empty-${index}`}
              type="button"
              role="option"
              aria-selected={option.value === value}
              disabled={option.disabled}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-stone-700 transition",
                option.disabled ? "cursor-not-allowed text-stone-400" : "hover:bg-stone-100",
                index === highlight && !option.disabled && "bg-stone-100",
                option.value === value && "font-medium",
              )}
              onMouseEnter={() => setHighlight(index)}
              onClick={() => pick(option)}
            >
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {option.value === value ? <Check size={14} className="shrink-0" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="mt-1 text-xs text-red-600">{children}</p>;
}
