import { createFileRoute } from "@tanstack/react-router";
import { Bullets, ContactCard, InfoPage, InfoSection } from "@/components/site/InfoPage";
import deliveryImg from "@/assets/delivery.jpg";

const title = "Delivery & Installation — Malta & Gozo | ProChimps";
const description =
  "Free delivery across Malta and Gozo in 2–4 working days, signature on delivery, and installation by ProChimps technicians. How our delivery process works.";

export const Route = createFileRoute("/delivery")({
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
  component: DeliveryPage,
});

function DeliveryPage() {
  return (
    <InfoPage
      crumb="Delivery & installation"
      title="Delivery across Malta & Gozo"
      intro="Free island-wide delivery, clear timings, and installation available on the same visit."
      image={deliveryImg}
      imageAlt="ProChimps delivery crew unloading an appliance in Malta"
      aside={<ContactCard />}
    >
      <InfoSection heading="How it works">
        <Bullets
          items={[
            "You order — we confirm stock and issue your invoice by email.",
            "The order is prepared and dispatched, normally within 2–4 working days.",
            "We contact you with the delivery day and window. Please be available at the address.",
            "Delivery is made only to the address given at checkout, and requires a signature at the door for security.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="Timings and delays">
        <p>
          We always aim to meet the delivery date given, but it depends on successful payment
          authorisation and confirmed stock availability. In the rare event of a delay we contact
          you by phone or email before the delivery date and agree a new slot with you.
        </p>
      </InfoSection>

      <InfoSection heading="Missed deliveries and redirections">
        <p>
          If nobody is available at the address, or you ask us to change the address after dispatch,
          a further delivery or redirection is charged at our normal Malta/Gozo delivery rate. We
          will always call you first to arrange a new appointment.
        </p>
      </InfoSection>

      <InfoSection heading="What the crew does — and does not do">
        <Bullets
          items={[
            "Delivery is to the doorstep, or to the room of your choice where access is safe and clear.",
            "Please clear the route and measure doorways, lifts and stairwells beforehand. We cannot remove doors, windows, railings or fixtures.",
            "Where hoisting, crane or rope access is required, it must be arranged and quoted in advance.",
            "Unpacking, connection, testing and old-appliance removal are part of our installation service, quoted separately.",
          ]}
        />
        <p className="text-[12px]">
          ProChimps is not liable for damage caused by access that was declared as suitable but was
          not, or for delays outside our control such as weather, road closures or third-party
          building restrictions. Please inspect the goods on delivery and report any transport
          damage to us the same day.
        </p>
      </InfoSection>

      <InfoSection heading="Installation">
        <p>
          Our own technicians install air conditioners and most large appliances — see the{" "}
          <a className="font-bold text-link hover:underline" href="/installation">
            installation service page
          </a>{" "}
          for pricing and what is included, or call (+356) 99785765 for a quotation before you
          order.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
