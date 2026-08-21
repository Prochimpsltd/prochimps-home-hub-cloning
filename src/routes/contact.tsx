import { createFileRoute } from "@tanstack/react-router";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { InfoPage, InfoSection } from "@/components/site/InfoPage";

const title = "Contact ProChimps — Support, Quotes & Service in Malta";
const description =
  "Call (+356) 99785765 or email info@prochimps.com for orders, delivery, installation quotes and warranty support. Service centre in Santa Venera, Malta.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});

const faqs = [
  {
    q: "When will my order be delivered?",
    a: "In-stock orders are usually delivered within 2–4 working days across Malta and Gozo. You receive an email once the order is confirmed and again when it is dispatched with the delivery window.",
  },
  {
    q: "Can I return a product?",
    a: "Yes — within 30 days of receiving it, unused and in its original resalable packaging with proof of purchase. Contact us first so we can register the return.",
  },
  {
    q: "What if my item arrives damaged?",
    a: "Inspect the goods on delivery and contact us the same day. Send a photo to info@prochimps.com and we will replace, repair or refund after inspection.",
  },
  {
    q: "Do you install what I buy?",
    a: "We install air conditioners and most large appliances. Call us with the model and your location for a fixed quotation before you order.",
  },
];

function ContactPage() {
  return (
    <InfoPage
      crumb="Contact us"
      title="Hi there. How can we help?"
      intro="Phone, email or walk into our service centre — we answer every day."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href="tel:+35699785765"
          className="rounded-lg border border-border p-4 transition-colors hover:border-brand hover:bg-surface"
        >
          <Phone className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="mt-2 text-[15px] font-black">Call us</h2>
          <p className="text-[13px] text-muted-foreground">(+356) 99785765</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Fastest for stock checks, quotes and urgent service.
          </p>
        </a>
        <a
          href="mailto:info@prochimps.com"
          className="rounded-lg border border-border p-4 transition-colors hover:border-brand hover:bg-surface"
        >
          <Mail className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="mt-2 text-[15px] font-black">Email us</h2>
          <p className="text-[13px] text-muted-foreground">info@prochimps.com</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Include your order number and a photo where relevant.
          </p>
        </a>
        <a
          href="https://wa.me/35699785765"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-border p-4 transition-colors hover:border-brand hover:bg-surface"
        >
          <MessageCircle className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="mt-2 text-[15px] font-black">WhatsApp</h2>
          <p className="text-[13px] text-muted-foreground">Chat on (+356) 99785765</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Send us a photo of the model plate for an exact match.
          </p>
        </a>
        <div className="rounded-lg border border-border p-4">
          <MapPin className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="mt-2 text-[15px] font-black">Service centre</h2>
          <p className="text-[13px] text-muted-foreground">
            193, Triq Misraħ il-Barrieri, Santa Venera, Malta
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <Clock className="h-3.5 w-3.5" aria-hidden /> Mon–Fri 09:00–18:00 · Sat 09:00–13:00
          </p>
        </div>
      </div>

      <InfoSection heading="Frequently asked questions">
        <div className="divide-y divide-border">
          {faqs.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="cursor-pointer list-none text-[14px] font-bold text-foreground marker:hidden">
                {f.q}
              </summary>
              <p className="mt-2 text-[13px] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </InfoSection>
    </InfoPage>
  );
}
