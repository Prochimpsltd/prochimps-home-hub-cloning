import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({
  eventName: z.enum([
    "Purchase",
    "InitiateCheckout",
    "AddPaymentInfo",
    "AddToCart",
    "ViewContent",
    "Lead",
  ]),
  eventId: z.string().min(1).max(120),
  eventSourceUrl: z.string().max(600).optional(),
  value: z.number().nonnegative().optional(),
  currency: z.string().max(8).optional(),
  orderId: z.string().max(80).optional(),
  numItems: z.number().int().nonnegative().optional(),
  contents: z
    .array(
      z.object({
        id: z.string().max(120),
        quantity: z.number().int().positive(),
        item_price: z.number().nonnegative().optional(),
      }),
    )
    .max(100)
    .optional(),
  user: z.object({
    email: z.string().max(255).optional(),
    phone: z.string().max(40).optional(),
    firstName: z.string().max(80).optional(),
    lastName: z.string().max(80).optional(),
    city: z.string().max(80).optional(),
    zip: z.string().max(20).optional(),
    country: z.string().max(40).optional(),
    fbp: z.string().max(120).optional(),
    fbc: z.string().max(300).optional(),
    externalId: z.string().max(120).optional(),
  }),
});

/** Server-side mirror of a browser pixel event (de-duplicated by eventId). */
export const sendMetaConversionEvent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data }) => {
    const [{ sendMetaConversion }, { getRequest }] = await Promise.all([
      import("./capi.server"),
      import("@tanstack/react-start/server"),
    ]);

    let clientIp: string | undefined;
    let userAgent: string | undefined;
    try {
      const request = getRequest();
      const h = request.headers;
      clientIp =
        h.get("cf-connecting-ip") ??
        h.get("x-real-ip") ??
        h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        undefined;
      userAgent = h.get("user-agent") ?? undefined;
    } catch {
      /* headers unavailable (e.g. during prerender) */
    }

    return sendMetaConversion({
      ...data,
      user: { ...data.user, clientIp, userAgent },
    });
  });
