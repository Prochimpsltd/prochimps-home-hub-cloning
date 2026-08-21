import { createFileRoute } from "@tanstack/react-router";
import { Bullets, InfoPage, InfoSection } from "@/components/site/InfoPage";

const title = "Privacy Policy | ProChimps Malta";
const description =
  "How ProChimps collects, uses, shares and protects your personal information when you browse, order or contact us, and the rights you have over your data.";

export const Route = createFileRoute("/privacy")({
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
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <InfoPage
      crumb="Privacy policy"
      title="Privacy policy"
      intro="How we handle your personal information when you use the ProChimps store."
    >
      <InfoSection heading="Who we are">
        <p>
          ProChimps Ltd operates this store and website, including all related content, tools,
          products and services (the "Services"). This policy explains what personal information we
          collect, why we collect it, who we share it with and what control you have. By using the
          Services you confirm that you have read this policy.
        </p>
      </InfoSection>

      <InfoSection heading="Information we collect">
        <Bullets
          items={[
            <>
              <strong className="text-foreground">Contact details</strong> — name, billing and
              delivery address, phone number and email address.
            </>,
            <>
              <strong className="text-foreground">Order and payment details</strong> — items
              ordered, amounts, payment confirmation and the payment method used. Full card numbers
              are handled by our payment processor and are never stored on our servers.
            </>,
            <>
              <strong className="text-foreground">Store activity</strong> — products viewed, cart
              and saved items, orders, returns and support messages.
            </>,
            <>
              <strong className="text-foreground">Device information</strong> — IP address, browser
              and device type, and identifiers stored on your device so your cart and checkout
              details persist between visits.
            </>,
          ]}
        />
      </InfoSection>

      <InfoSection heading="How we use it">
        <Bullets
          items={[
            "To take, process, deliver, install and invoice your order, and to service warranty claims.",
            "To contact you about your order, delivery window or a delay.",
            "To keep your cart, saved items and checkout details available on your device.",
            "To detect and prevent fraud, and to meet accounting and legal obligations.",
            "To improve the store, and — only where you have opted in — to send offers.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="Who we share it with">
        <p>
          We share only what is necessary with the service providers that make the store work: our
          e-commerce and order platform, our payment processor, and our delivery and installation
          teams. We also disclose information where required by law or to protect our rights. We do
          not sell your personal information.
        </p>
      </InfoSection>

      <InfoSection heading="Retention">
        <p>
          We keep order and invoice records for as long as required by Maltese tax and consumer
          protection law, and other information for as long as it is needed for the purposes above.
        </p>
      </InfoSection>

      <InfoSection heading="Your rights">
        <p>
          You may request access to the personal information we hold about you, ask us to correct or
          delete it, object to certain processing, or withdraw marketing consent at any time. Email{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>{" "}
          and we will respond within one month. You also have the right to complain to Malta's
          Information and Data Protection Commissioner.
        </p>
      </InfoSection>

      <InfoSection heading="Cookies and local storage">
        <p>
          We use cookies and browser storage to keep your session, cart, saved items and checkout
          details, and to measure how the store is used. You can clear or block them in your browser
          settings, though parts of the store may then stop working correctly.
        </p>
      </InfoSection>

      <InfoSection heading="Changes and contact">
        <p>
          We may update this policy as the store changes; the current version always appears on this
          page. Questions:{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>{" "}
          or (+356) 99785765, 193, Triq Misraħ il-Barrieri, Santa Venera, Malta.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
