import { createRootRoute, createRoute, createRouter, Outlet, redirect } from "@tanstack/react-router";

import { canManageUsers, useSessionStore } from "@entities/session";
import { ForgotPasswordPage } from "@pages/forgot-password";
import { LoginPage } from "@pages/login";
import { RegisterPage } from "@pages/register";
import { ResetPasswordPage } from "@pages/reset-password";
import { DashboardPage } from "@pages/dashboard";
import { ProfilePage } from "@pages/profile";
import { GameViewPage } from "@pages/game-view";
import { QuizEditorPage } from "@pages/quiz-editor";
import { QuizzesAllPage, QuizzesMinePage, QuizzesPage } from "@pages/quizzes";
import { UsersPage } from "@pages/users";
import { ModerationPage } from "@pages/moderation";
import { VerifyEmailPage } from "@pages/verify-email";
import { CheckoutPage, OrderPage } from "@pages/checkout";
import { LibraryPage } from "@pages/library";
import { AppShell } from "@widgets/app-shell";
import { authSearch, safeNextPath } from "@shared/lib/navigation";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: useSessionStore.getState().accessToken ? "/dashboard" : "/login" });
  },
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  validateSearch: authSearch,
  beforeLoad: ({ search }) => {
    if (useSessionStore.getState().accessToken) {
      throw redirect({ href: safeNextPath(search.next) ?? "/dashboard" });
    }
  },
  component: RegisterPage,
});

const verifyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/verify-email",
  component: VerifyEmailPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: authSearch,
  beforeLoad: ({ search }) => {
    if (useSessionStore.getState().accessToken) {
      throw redirect({ href: safeNextPath(search.next) ?? "/dashboard" });
    }
  },
  component: LoginPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  beforeLoad: () => {
    if (useSessionStore.getState().accessToken) throw redirect({ to: "/dashboard" });
  },
  component: ForgotPasswordPage,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  component: ResetPasswordPage,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  beforeLoad: ({ location }) => {
    if (!useSessionStore.getState().accessToken) {
      throw redirect({ to: "/login", search: { next: location.href } });
    }
  },
  component: AppShell,
});

const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "dashboard",
  component: DashboardPage,
});

const quizzesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "quizzes",
  component: QuizzesPage,
});

const quizzesIndexRoute = createRoute({
  getParentRoute: () => quizzesRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/quizzes/mine" });
  },
});

const quizzesMineRoute = createRoute({
  getParentRoute: () => quizzesRoute,
  path: "mine",
  component: QuizzesMinePage,
});

const quizzesAllRoute = createRoute({
  getParentRoute: () => quizzesRoute,
  path: "all",
  component: QuizzesAllPage,
});

const quizRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "quizzes/$quizId",
  component: QuizEditorPage,
});

const gameViewRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "games/$gameId",
  component: GameViewPage,
});

const usersRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "users",
  beforeLoad: () => {
    if (!canManageUsers(useSessionStore.getState().user?.role)) throw redirect({ to: "/quizzes" });
  },
  component: UsersPage,
});

const moderationRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "moderation",
  beforeLoad: () => {
    if (!canManageUsers(useSessionStore.getState().user?.role)) throw redirect({ to: "/quizzes" });
  },
  component: ModerationPage,
});

const profileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "profile",
  component: ProfilePage,
});

const checkoutRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "checkout",
  component: CheckoutPage,
});

const orderRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "checkout/$orderId",
  component: OrderPage,
});

const libraryRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "library",
  component: LibraryPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  registerRoute,
  verifyRoute,
  appRoute.addChildren([
    dashboardRoute,
    quizzesRoute.addChildren([quizzesIndexRoute, quizzesMineRoute, quizzesAllRoute]),
    quizRoute,
    gameViewRoute,
    usersRoute,
    moderationRoute,
    profileRoute,
    checkoutRoute,
    orderRoute,
    libraryRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: () => (
    <div className="grid min-h-screen place-items-center text-stone-600">Страница не найдена</div>
  ),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
