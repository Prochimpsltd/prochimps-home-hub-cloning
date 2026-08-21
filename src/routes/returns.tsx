import { createFileRoute } from "@tanstack/react-router";
import { Bullets, ContactCard, InfoPage, InfoSection } from "@/components/site/InfoPage";

const title = "Returns & Warranty — 30-Day Returns | ProChimps";
const description =
  "ProChimps returns policy: 30 days to return unused items in original packaging, plus manufacturer warranty terms, exclusions and how to start a claim in Malta.";

export const Route = createFileRoute("/returns")({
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
  component: ReturnsPage,
});

function ReturnsPage() {
  return (
    <InfoPage
      crumb="Returns & warranty"
      title="Returns & warranty"
      intro="30 days to change your mind, and a warranty serviced by our own workshop in Santa Venera."
      aside={<ContactCard />}
    >
      <InfoSection heading="30-day return policy">
        <p>
          You have 30 days from receiving your item to request a return. To be eligible, the item
          must be in the same condition in which you received it — unused, with all tags, accessories
          and manuals, in its original undamaged packaging — and you must provide the receipt or
          proof of purchase.
        </p>
        <p>
          Start a return by emailing{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>{" "}
          or calling{" "}
          <a className="font-bold text-link hover:underline" href="tel:+35699785765">
            (+356) 99785765
          </a>
          . Approved returns are brought to our service centre at 193, Triq Misraħ il-Barrieri,
          Santa Venera. Items sent back without requesting a return first cannot be accepted.
        </p>
        <p className="text-[12px]">
          Where a customer genuinely cannot bring the item in, we may collect it at our discretion.
          Collection from the customer's address is charged at €7 per pick-up.
        </p>
      </InfoSection>

      <InfoSection heading="Damages and wrong items">
        <p>
          Inspect your order on arrival. If an item is defective, damaged in transit or is not what
          you ordered, contact us immediately — the same day where possible — with photos, so we can
          evaluate the issue and put it right by repair, replacement or refund.
        </p>
      </InfoSection>

      <InfoSection heading="Non-returnable items">
        <Bullets
          items={[
            "Custom, special-order and personalised products.",
            "Personal care and hygiene goods once opened.",
            "Consumables, filters and accessories once unsealed.",
            "Items damaged by misuse, incorrect installation by a third party, or normal wear.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="Refunds">
        <p>
          We notify you once the returned item has been received and inspected, and confirm whether
          the refund is approved. Approved refunds are issued to the original payment method. Your
          bank or card issuer may take a few additional working days to post the amount. Delivery and
          installation charges already performed are not refundable.
        </p>
      </InfoSection>

      <InfoSection heading="Warranty">
        <p>
          Our warranty covers manufacturing defects only, for the period stated on your invoice and
          on the product page. It does not cover damage from misuse, improper handling, neglect,
          power surges, water ingress, unsuitable installation conditions, or use outside the
          manufacturer's instructions. Any repair or alteration by unauthorised personnel voids the
          warranty.
        </p>
        <p>
          For a warranty claim, contact{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>{" "}
          or call (+356) 99785765 with your invoice number and the model plate details. Warranty
          repairs are carried out at our service centre; transport of the item to and from the
          centre is the customer's responsibility unless we agree otherwise in writing.
        </p>
        <p className="text-[12px]">
          Statutory consumer rights under Maltese and EU law are not affected by this policy.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
