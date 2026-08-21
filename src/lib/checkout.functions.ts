import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const shippingSchema = z.object({
  cartId: z.string().min(1),
  paymentIntentId: z.string().optional(),
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(20),
  building: z.string().trim().min(1).max(120),
  street: z.string().trim().min(2).max(160),
  area: z.string().trim().min(2).max(120),
  postcode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(60).default("Malta"),
  notes: z.string().trim().max(500).optional(),
});

export const getStripeConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { stripePublishableKey } = await import("./checkout.server");
  return { publishableKey: stripePublishableKey() };
});

export const createPaymentIntent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => shippingSchema.parse(data))
  .handler(async ({ data }) => {
    const { startPayment } = await import("./checkout.server");
    const { cartId, paymentIntentId, ...shipping } = data;
    return startPayment({
      cartId,
      ...(paymentIntentId ? { paymentIntentId } : {}),
      shipping,
    });
  });

export const finalizeStripeOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ paymentIntentId: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    const { finalizeOrder } = await import("./checkout.server");
    return finalizeOrder(data.paymentIntentId);
  });

export const placeCashOnDeliveryOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => shippingSchema.parse(data))
  .handler(async ({ data }) => {
    const { placeCodOrder } = await import("./checkout.server");
    const { cartId, paymentIntentId: _ignored, ...shipping } = data;
    return placeCodOrder({ cartId, shipping });
  });
