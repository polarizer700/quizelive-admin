import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useEffect } from "react";

import { billingKeys, getBillingOrder } from "@entities/billing";
import { errorMessage } from "@shared/api";
import { landingPublicURL } from "@shared/config/landing";
import { Notice, PageHeader } from "@shared/ui";

export function OrderPage() {
  const { orderId = "" } = useParams({ strict: false });
  const order = useQuery({
    queryKey: billingKeys.order(orderId),
    queryFn: () => getBillingOrder(orderId),
    refetchInterval: (query) => (query.state.data?.status === "paid" ? false : 2000),
    retry: false,
  });

  const paid = order.data?.status === "paid";
  const returnToLanding = paid && order.data?.source === "landing";

  useEffect(() => {
    if (!returnToLanding || !order.data) return;
    const timer = window.setTimeout(() => {
      window.location.assign(`${landingPublicURL()}/games?purchase=${order.data.id}`);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [order.data, returnToLanding]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        eyebrow="Покупка"
        title={paid ? "Оплата подтверждена" : "Платёж подтверждается"}
        description={
          order.data
            ? `${order.data.title} · ${(order.data.amount_kopecks / 100).toLocaleString("ru-RU")} ₽`
            : "Загружаем состояние заказа."
        }
      />
      {order.isError ? <Notice>{errorMessage(order.error, "Не удалось получить заказ")}</Notice> : null}
      {paid ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm leading-6 text-emerald-900">
          Игра уже доступна в вашем аккаунте. Доступ не зависит от открытой вкладки или браузера.
        </div>
      ) : (
        <p className="text-sm leading-6 text-stone-600">
          Не закрывайте страницу, если хотите сразу вернуться к играм. Если закрыть её, покупка всё равно
          появится в аккаунте после подтверждения Robokassa.
        </p>
      )}
      {returnToLanding && order.data ? (
        <a
          className="inline-flex w-fit rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
          href={`${landingPublicURL()}/games?purchase=${order.data.id}`}
        >
          Вернуться к играм
        </a>
      ) : null}
      {paid && order.data?.source === "admin" ? (
        <Link
          to="/library"
          className="inline-flex w-fit rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          Перейти к моим покупкам
        </Link>
      ) : null}
      {!paid ? (
        <Link to="/quizzes/all" className="w-fit text-sm font-medium text-stone-600 underline">
          Вернуться в каталог студии
        </Link>
      ) : null}
    </div>
  );
}
