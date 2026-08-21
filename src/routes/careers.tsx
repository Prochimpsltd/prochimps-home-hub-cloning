import { createFileRoute } from "@tanstack/react-router";
import { Bullets, ContactCard, InfoPage, InfoSection } from "@/components/site/InfoPage";
import careersImg from "@/assets/careers.jpg";

const title = "Careers at ProChimps — Jobs in Malta";
const description =
  "Join ProChimps in Malta: appliance technicians, delivery crew, sales advisors and e-commerce roles. Send your CV to info@prochimps.com.";

export const Route = createFileRoute("/careers")({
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
  component: CareersPage,
});

const roles = [
  {
    role: "Appliance & AC technician",
    type: "Full-time · Santa Venera",
    detail:
      "Install and service air conditioners, washing machines, fridges and cookers. Refrigerant handling certification is an advantage; we train the right candidate.",
  },
  {
    role: "Delivery driver & installer",
    type: "Full-time · Malta & Gozo",
    detail:
      "Two-person crew deliveries of large appliances and furniture. Clean licence required, comfortable with careful handling and customer contact.",
  },
  {
    role: "Showroom sales advisor",
    type: "Full-time / part-time · Santa Venera",
    detail:
      "Help customers choose the right appliance, prepare quotations and follow up after-sales. Maltese and English required.",
  },
  {
    role: "E-commerce & customer support",
    type: "Full-time · Hybrid",
    detail:
      "Own product listings, order follow-up and customer messages across phone, email and WhatsApp. Strong written English needed.",
  },
];

function CareersPage() {
  return (
    <InfoPage
      crumb="Careers"
      title="Build something useful, locally"
      intro="We are a Maltese team that sells, delivers and repairs what it sells. If you like doing things properly, you will fit in."
      image={careersImg}
      imageAlt="The ProChimps operations and support team at work"
      aside={<ContactCard />}
    >
      <InfoSection heading="Open roles">
        <div className="space-y-3">
          {roles.map((r) => (
            <div key={r.role} className="rounded-lg border border-border p-4">
              <h3 className="text-[15px] font-black text-foreground">{r.role}</h3>
              <p className="text-[12px] font-bold uppercase tracking-wide text-brand">{r.type}</p>
              <p className="mt-2 text-[13px] leading-relaxed">{r.detail}</p>
            </div>
          ))}
        </div>
      </InfoSection>

      <InfoSection heading="What we offer">
        <Bullets
          items={[
            "Full-time contracts with overtime paid, not expected for free.",
            "Paid training and certification for technicians and installers.",
            "Staff pricing on electronics, appliances and furniture.",
            "A small team where your suggestions actually get implemented.",
          ]}
        />
      </InfoSection>

      <InfoSection heading="How to apply">
        <p>
          Email your CV and a short note about the role you want to{" "}
          <a className="font-bold text-link hover:underline" href="mailto:info@prochimps.com">
            info@prochimps.com
          </a>{" "}
          or call{" "}
          <a className="font-bold text-link hover:underline" href="tel:+35699785765">
            (+356) 99785765
          </a>
          . We reply to every application, and we keep speculative CVs on file for six months —
          tell us if you would rather we did not.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
