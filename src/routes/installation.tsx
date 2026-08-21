import { createFileRoute } from "@tanstack/react-router";
import { Bullets, ContactCard, InfoPage, InfoSection } from "@/components/site/InfoPage";
import installImg from "@/assets/installation-service.jpg";

const title = "Installation Service — Air Conditioners & Appliances | ProChimps";
const description =
  "ProChimps installs air conditioners and home appliances across Malta and Gozo. AC installation from €100 depending on BTU and site. Call (+356) 99785765 for a quotation.";

export const Route = createFileRoute("/installation")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InstallationPage,
});

function InstallationPage() {
  return (
    <InfoPage
      crumb="Installation service"
      title="Installation by our own technicians"
      intro="Air conditioning, laundry, kitchen and water-heating installations across Malta and Gozo — quoted before we start."
      image={installImg}
      imageAlt="ProChimps technicians installing a split air conditioner"
      aside={<ContactCard />}
    >
      <InfoSection heading="Air conditioning installation">
        <p>
          Standard split-unit installation starts from{" "}
          <strong className="text-foreground">€100</strong> and varies with the BTU rating of the
          unit, the pipe run required, the wall type and how the outdoor unit has to be reached.
          Multi-split systems, long copper runs, scaffolding, rope access and core drilling through
          thick stone are quoted separately.
        </p>
        <Bullets
          items={[
            "Site check by phone or photo, then a fixed written quotation before any work.",
            "Includes mounting brackets, standard pipe run, drainage, vacuum, gas check and a working handover.",
            "Old unit removal and gas recovery available on request.",
            "Electrical work beyond an existing suitable point is quoted separately.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="Appliance installation">
        <p>
          We install washing machines, tumble dryers, dishwashers, cookers, hobs, extractor hoods,
          water heaters and built-in refrigeration. Charges depend on the appliance, whether it is
          free-standing or built-in, and the condition of the existing water, drain and electrical
          points. Call us with the model and a photo of the installation spot and we will confirm
          the price before delivery day.
        </p>
      </InfoSection>

      <InfoSection heading="Get a quotation">
        <p>
          Call{" "}
          <a className="font-bold text-link hover:underline" href="tel:+35699785765">
            (+356) 99785765
          </a>{" "}
          or email{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>
          . Bookings are scheduled on working days; we confirm a time window the day before.
        </p>
        <p className="text-[12px]">
          Quotations assume safe, legal access and compliant existing services. Any pre-existing
          fault, non-compliant wiring, plumbing defect or structural issue discovered on site is
          reported to you before continuing and is not included in the quoted price. Installation
          charges are non-refundable once the work is completed.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
