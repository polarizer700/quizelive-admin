import { cn } from "@shared/lib/cn";

export function Tabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-lg px-4 py-1.5 text-sm font-medium transition",
            value === option.value
              ? "bg-white text-ink shadow-sm"
              : "text-stone-500 hover:text-ink",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
