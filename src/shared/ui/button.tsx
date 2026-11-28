import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "@shared/lib/cn";

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      tone: {
        primary: "bg-orange-600 text-white shadow-sm hover:bg-orange-700",
        ghost: "border border-stone-300 bg-white text-stone-700 shadow-sm hover:bg-stone-50 hover:text-stone-900",
        danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
        signal: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700",
      },
    },
    defaultVariants: { tone: "primary" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>;

export function Button({ className, tone, type = "button", ...props }: ButtonProps) {
  return <button className={cn(buttonStyles({ tone }), className)} type={type} {...props} />;
}
