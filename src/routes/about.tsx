import { createFileRoute } from "@tanstack/react-router";
import { Bullets, ContactCard, InfoPage, InfoSection } from "@/components/site/InfoPage";
import aboutTeam from "@/assets/about-team.jpg";

const title = "About ProChimps — Electronics & Appliances in Malta";
const description =
  "ProChimps has supplied Malta and Gozo with electronics, home appliances and furniture since 2016 — curated quality, honest pricing and free island-wide delivery.";

export const Route = createFileRoute("/about")({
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
  component: AboutPage,
});

function AboutPage() {
  return (
    <InfoPage
      crumb="About ProChimps"
      title="Where quality meets affordability"
      intro="Founded in 2016 in Malta — electronics, home appliances and furniture, delivered free across Malta and Gozo."
      image={aboutTeam}
      imageAlt="The ProChimps showroom team in Malta"
      aside={<ContactCard />}
    >
      <InfoSection heading="Who we are">
        <p>
          ProChimps started in 2016 as a small Maltese appliance specialist and grew into a
          one-stop store for household technology: refrigeration, laundry, cooling, kitchen
          appliances, consumer electronics and furniture for every room. We buy directly from
          manufacturers and authorised distributors, hold our own stock locally, and service what
          we sell from our own workshop in Santa Venera.
        </p>
      </InfoSection>

      <InfoSection heading="Why customers choose us">
        <Bullets
          items={[
            <>
              <strong className="text-foreground">Curated quality.</strong> Every model we list is
              chosen for reliability and parts availability in Malta — not just for a low headline
              price.
            </>,
            <>
              <strong className="text-foreground">Honest pricing.</strong> Direct supply
              relationships let us keep prices competitive without cutting corners on warranty or
              service.
            </>,
            <>
              <strong className="text-foreground">Local stock, fast delivery.</strong> Most orders
              leave our warehouse the next working day with free delivery across Malta and Gozo.
            </>,
            <>
              <strong className="text-foreground">Installation and after-sales.</strong> Our own
              technicians install air conditioners and appliances and handle warranty claims
              in-house.
            </>,
          ]}
        />
      </InfoSection>

      <InfoSection heading="What we sell">
        <p>
          Air conditioners and dehumidifiers, washing machines, tumble dryers, dishwashers,
          fridges, freezers, cookers and hobs, water heaters, small kitchen appliances, TVs and
          audio, computing and mobile accessories — plus tables, chairs, sofas, beds and storage
          for the whole home.
        </p>
      </InfoSection>

      <InfoSection heading="Our promise">
        <p>
          Clear invoices, genuine warranties, real people on the phone. If something goes wrong we
          fix it — quickly, and without making you chase us. That is the whole business model.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
