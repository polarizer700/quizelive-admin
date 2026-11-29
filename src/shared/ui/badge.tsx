import type { ReactNode } from "react";

import { cn } from "@shared/lib/cn";

const tones = {
  draft: "bg-stone-100 text-stone-600",
  published: "bg-emerald-100 text-emerald-700",
  admin: "bg-stone-900 text-stone-50",
  editor: "bg-orange-100 text-orange-700",
  host: "bg-violet-100 text-violet-700",
  danger: "bg-red-100 text-red-700",
} as const;

export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
