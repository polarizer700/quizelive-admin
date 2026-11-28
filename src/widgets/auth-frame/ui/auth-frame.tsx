import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="relative flex flex-col justify-between overflow-hidden bg-stone-950 px-8 py-10 text-stone-50">
        <p className="relative text-xs font-semibold uppercase tracking-wider text-orange-400">QuizeLive</p>
        <div className="relative">
          <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
            Эфир начинается <span className="text-orange-400">здесь</span>
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-stone-400">
            Викторины, квизы и своя игра — до того, как загорится экран.
          </p>
        </div>
        <p className="relative text-xs text-stone-500">Админка студии</p>
      </section>
      <section className="relative flex items-center justify-center overflow-hidden px-6 py-12">
        <motion.div
          className="glass-panel relative w-full max-w-sm rounded-xl p-6"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="mb-6 text-xl font-semibold tracking-tight text-ink">{title}</h2>
          {children}
        </motion.div>
      </section>
    </div>
  );
}
