import { api, call } from "@shared/api";
import type { components } from "@shared/api/generated/schema";

export type BillingCheckout = components["schemas"]["BillingCheckout"];
export type BillingOrder = components["schemas"]["BillingOrder"];
export type CheckoutSource = components["schemas"]["CheckoutSource"];
export type BillingLibrary = components["schemas"]["PublicGameList"];

export const billingKeys = {
  all: ["billing"] as const,
  order: (orderId: string) => [...billingKeys.all, "order", orderId] as const,
  library: () => [...billingKeys.all, "library"] as const,
};

export function createCheckout(quizId: string, source: CheckoutSource) {
  return call<BillingCheckout>(() =>
    api.POST("/api/v1/billing/checkout", { body: { quiz_id: quizId, source } }),
  );
}

export function getBillingOrder(orderId: string) {
  return call<BillingOrder>(() =>
    api.GET("/api/v1/billing/orders/{orderId}", { params: { path: { orderId } } }),
  );
}

export function getBillingLibrary() {
  return call<BillingLibrary>(() => api.GET("/api/v1/billing/library"));
}
