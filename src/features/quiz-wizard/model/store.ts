import { create } from "zustand";

// Мастер создания игры живёт поверх любой страницы — открывается из шапки,
// дашборда и витрины через этот стор.
type QuizWizardStore = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

export const useQuizWizardStore = create<QuizWizardStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
