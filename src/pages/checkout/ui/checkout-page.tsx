import { useQuery } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { useEffect } from "react";

import { createCheckout } from "@entities/billing";
import { ApiError, errorMessage } from "@shared/api";
import { Notice, PageHeader } from "@shared/ui";

export function CheckoutPage() {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const quizId = typeof search.quiz === "string" ? search.quiz : "";
  const source = search.source === "landing" ? "landing" : "admin";
  const checkout = useQuery({
    queryKey: ["checkout", quizId, source],
    queryFn: () => createCheckout(quizId, source),
    enabled: Boolean(quizId),
    retry: false,
  });

  useEffect(() => {
    if (checkout.data?.payment_url) {
      window.location.assign(checkout.data.payment_url);
    }
  }, [checkout.data]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        eyebrow="Покупка"
        title="Переход к оплате"
        description="Заказ привязан к вашему аккаунту. После подтверждения платежа игра появится в покупках."
      />
      {!quizId ? <Notice>Не выбрана игра для покупки.</Notice> : null}
      {checkout.isError ? (
        <Notice>
          {checkout.error instanceof ApiError && checkout.error.status === 409
            ? "Эта игра уже доступна в вашем аккаунте."
            : errorMessage(checkout.error, "Не удалось создать заказ")}
        </Notice>
      ) : null}
      {checkout.data?.payment_url ? (
        <p className="text-sm leading-6 text-stone-600">
          Если Robokassa не открылась автоматически,{" "}
          <a className="font-medium text-orange-700 underline" href={checkout.data.payment_url}>
            перейдите к оплате вручную
          </a>
          .
        </p>
      ) : null}
      {checkout.isLoading ? <p className="text-sm text-stone-500">Создаём заказ…</p> : null}
    </div>
  );
}
