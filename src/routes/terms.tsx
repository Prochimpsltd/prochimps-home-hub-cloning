import { createFileRoute } from "@tanstack/react-router";
import { Bullets, InfoPage, InfoSection } from "@/components/site/InfoPage";

const title = "Terms of Service | ProChimps Malta";
const description =
  "The terms that apply when you browse or buy from ProChimps: orders, pricing, payment, delivery, warranty, liability and governing law in Malta.";

export const Route = createFileRoute("/terms")({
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
  component: TermsPage,
});

function TermsPage() {
  return (
    <InfoPage
      crumb="Terms of service"
      title="Terms of service"
      intro="Please read these terms before ordering — placing an order means you accept them."
    >
      <InfoSection heading="Overview">
        <p>
          This website is operated by ProChimps Ltd ("we", "us", "our"). We offer this website,
          including all information, tools and services available from it, on condition that you
          accept these terms, together with our privacy, returns and delivery policies. By visiting
          the site or buying from us you agree to be bound by them. Any new features added to the
          store are also subject to these terms, and we may update them by posting a revised version
          on this page.
        </p>
      </InfoSection>

      <InfoSection heading="Using the store">
        <Bullets
          items={[
            "You must be at least 18 years old, or have the consent of a parent or guardian, to place an order.",
            "You agree not to misuse the site, attempt to gain unauthorised access, scrape it, or use it for any unlawful purpose.",
            "You are responsible for the accuracy of the contact and delivery details you provide at checkout.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="Products, pricing and availability">
        <p>
          We take care to describe products accurately, but images and specifications are provided by
          manufacturers and may change without notice; colours can also differ between screens.
          Prices include VAT unless stated otherwise, and are subject to change. All orders are
          subject to stock availability and to successful payment authorisation. If an item is
          mispriced or unavailable after you order, we will contact you and either confirm the
          correct price or cancel and refund the order in full.
        </p>
      </InfoSection>

      <InfoSection heading="Orders and payment">
        <p>
          Your order is an offer to buy; the contract is formed when we confirm the order by email.
          Card payments are processed by our payment provider — we do not store full card details.
          Where cash on delivery is offered, the full amount must be paid to the delivery crew
          before the goods are handed over. We may refuse or cancel any order where we suspect fraud
          or a breach of these terms.
        </p>
      </InfoSection>

      <InfoSection heading="Delivery, returns and warranty">
        <p>
          Delivery, returns and warranty are governed by our{" "}
          <a className="font-bold text-link hover:underline" href="/delivery">
            delivery
          </a>{" "}
          and{" "}
          <a className="font-bold text-link hover:underline" href="/returns">
            returns &amp; warranty
          </a>{" "}
          policies, which form part of these terms. Risk in the goods passes to you on delivery;
          ownership passes once payment has been received in full.
        </p>
      </InfoSection>

      <InfoSection heading="Liability">
        <p>
          To the fullest extent permitted by law, ProChimps is not liable for indirect or
          consequential loss, including loss of profit, data, spoiled goods or loss of use arising
          from a product fault, delay or the use of this site. Our total liability in relation to
          any order is limited to the amount you paid for that order. Nothing in these terms
          excludes liability that cannot lawfully be excluded, and your statutory consumer rights
          under Maltese and EU law are unaffected.
        </p>
      </InfoSection>

      <InfoSection heading="Intellectual property and third-party links">
        <p>
          All site content, layout, graphics and branding belong to ProChimps or its licensors and
          may not be reproduced without written permission. Links to third-party sites are provided
          for convenience only; we are not responsible for their content or practices.
        </p>
      </InfoSection>

      <InfoSection heading="Governing law">
        <p>
          These terms are governed by the laws of Malta, and the Maltese courts have exclusive
          jurisdiction over any dispute. Questions about these terms:{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>
          .
        </p>
      </InfoSection>
    </InfoPage>
  );
}
