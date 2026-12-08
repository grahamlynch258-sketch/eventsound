import { cdnImage } from "@/lib/imageCdn";
import { PageShell } from "@/components/site/PageShell";
import { RelatedGuides } from "@/components/site/RelatedGuides";
import { PageHeader } from "@/components/site/PageHeader";
import { QuickAnswer } from "@/components/site/QuickAnswer";
import { quickAnswers } from "@/content/quickAnswers";
import { useSeo } from "@/hooks/useSeo";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useServiceImages } from "@/hooks/useServiceImages";
import { useServiceSections } from "@/hooks/useServiceSections";
import { ServiceSections } from "@/components/site/ServiceSections";
import { BrandBanner } from "@/components/site/BrandSidebar";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { StaggerContainer, StaggerItem } from "@/components/ui/StaggerContainer";
import { generateServiceSchema, generateBreadcrumbSchema, generateFAQSchema } from "@/lib/schema";
import { Breadcrumb } from "@/components/site/Breadcrumb";
import { ServiceHeroActions } from "@/components/site/ServiceHeroActions";
import { ServiceEnquirySection } from "@/components/site/ServiceEnquirySection";
import { StickyCtaBar } from "@/components/StickyCtaBar";

export default function LightingDesign() {
  const faqs = [
    { question: "What types of event lighting do you provide?", answer: "We provide stage lighting, uplighting, wash lighting, moving heads, follow spots, architectural lighting, LED festoon, and custom mood lighting. Our inventory covers everything from intimate corporate dinners to large outdoor festival stages." },
    { question: "Can you light outdoor events and festivals?", answer: "Absolutely. We have weatherproof fixtures and extensive experience lighting outdoor stages, festival grounds, and open-air venues across Ireland. All our outdoor setups include appropriate power distribution and safety measures." },
    { question: "Do you provide a lighting designer for my event?", answer: "Yes — operated lighting hire includes an experienced lighting technician who will program and operate the rig throughout your event. Lighting can also be delivered and collected without a technician. For larger productions, we provide a dedicated lighting designer who works with you on the creative vision." },
    { question: "How does lighting design affect the audience experience?", answer: "Lighting sets the mood, directs attention, and creates atmosphere. Good lighting design can transform a plain venue into an immersive experience, improve video and photography quality, and keep audiences engaged throughout the event." },
    { question: "How early do you need to set up stage lighting?", answer: "Typically 4-8 hours before the event for a standard corporate or conference setup. Festival stages and complex productions may require a full day. We always coordinate load-in schedules with your venue and other suppliers." },
    { question: "Can you match lighting to our brand colours?", answer: "Yes — LED fixtures can be programmed to any colour. We regularly match lighting to corporate brand guidelines, event themes, and sponsor requirements. Just share your brand colours, and we will programme them into the rig." }
  ];
  const faqSchema = generateFAQSchema({ questions: faqs });

  const serviceSchema = generateServiceSchema({
    name: "Event Lighting Hire",
    description: "Event lighting hire in Ireland. Moving heads, uplighters, stage lighting and atmospheric effects with Chamsys control for conferences, gala dinners and concerts.",
    url: "https://eventsound.ie/services/lighting-design",
    provider: { name: "EventSound", url: "https://eventsound.ie" },
    areaServed: ["Dublin", "Cork", "Galway", "Belfast", "Limerick", "Ireland"],
    serviceType: "Event Lighting Hire"
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    items: [
      { name: "Home", url: "https://eventsound.ie" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Lighting Design", url: "https://eventsound.ie/services/lighting-design" }
    ]
  });

  useSeo({
    title: "Event Lighting Hire Dublin | Corporate & Stage Lighting",
    description: "Event lighting design and hire for corporate events, conferences, stages and concerts in Dublin and across Ireland. Programming and operator included.",
    canonical: "https://eventsound.ie/services/lighting-design",
    additionalSchemas: [
      { schema: faqSchema, schemaId: "faq-schema" },
      { schema: serviceSchema, schemaId: "service-schema" },
      { schema: breadcrumbSchema, schemaId: "breadcrumb-schema" }
    ]
  });
  const { hero, heroAlt, gallery } = useServiceImages("service-lighting");
  const { data: sections = [] } = useServiceSections("lighting-design");

  return (
    <PageShell>
      <Breadcrumb items={[
        { name: "Home", href: "/" },
        { name: "Services", href: "/services/" },
        { name: "Lighting Design" }
      ]} />
      <PageHeader
        title="Lighting Hire Dublin & Ireland"
        subtitle="Create atmosphere and impact with professional event lighting"
        backgroundImage={hero}
        backgroundAlt={heroAlt ?? "Professional stage lighting design at a corporate event in Ireland"}
      >
        <ServiceHeroActions
          serviceName="Lighting Design"
          benefits={["Designed for your venue", "Camera-ready stage coverage", "Programming and operator included"]}
        />
      </PageHeader>
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto space-y-6 text-center">
          <QuickAnswer content={quickAnswers.lighting} />
          <p className="text-lg text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            Lighting sets the tone for every event. EventSound provides professional lighting design and hire for corporate events, gala dinners, conferences, concerts, and live shows across Ireland. From subtle architectural washes to dynamic stage lighting, our Chamsys-controlled systems create the perfect atmosphere for your event.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Corporate Event, Stage & Conference Lighting</h2>
          <p className="text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            For conferences and corporate events, we balance camera-ready speaker lighting, brand colours, screen visibility and venue atmosphere. For concerts and performances, the design adds dynamic show looks and audience impact while keeping performers clearly lit. The quotation sets out the design, fixtures, programming, control and on-site operator required for the event.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Custom Lighting Design</h2>
          <p className="text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            Our lighting designers work with you to create a bespoke lighting plan that matches your event's theme, branding, and mood. We use intelligent fixtures including moving heads, LED wash lights, spot fixtures, and followspots to deliver dynamic, programmable looks that evolve throughout your event. Every design is pre-programmed on our Chamsys MagicQ consoles and tested before your event day.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Stage & Architectural Lighting</h2>
          <p className="text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            Whether you need focused stage lighting for a keynote speaker, colour-washed walls for a gala dinner, or full concert-grade lighting for a live performance, EventSound has the inventory and expertise to deliver. We also provide uplighting, pin spots, gobo projection, and atmospheric effects including haze to enhance beam visibility and create depth.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Why EventSound for Lighting?</h2>
          <div className="text-left inline-block">
          <ul className="space-y-2 text-muted-foreground list-disc list-inside transition-transform duration-300 hover:scale-[1.04] cursor-default">
            <li>Chamsys MagicQ lighting control — industry-standard programming</li>
            <li>Intelligent fixtures: moving heads, LED wash, spots, followspots</li>
            <li>Custom lighting design tailored to your venue and theme</li>
            <li>Experienced lighting designers and operators on-site</li>
            <li>Architectural and atmospheric effects available</li>
          </ul>
          </div>

          {sections.length > 0 && <ServiceSections sections={sections} />}

          {gallery.length > 0 && (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold mb-4">Our Lighting in Action</h2>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gallery.map((img) => (
                  <StaggerItem key={img.id}>
                  <img {...cdnImage(img.image_url, "third")} alt={img.alt_text || "Professional event lighting setup"} className="rounded-lg w-full aspect-video object-cover" loading="lazy" decoding="async" width={600} height={338} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          )}

          <BrandBanner serviceKey="lighting-design" />

          <ScrollReveal>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Frequently Combined With</h2>
          <p className="text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            Event lighting pairs with <Link to="/services/led-video-walls/" className="text-accent hover:underline">LED video walls</Link> for a unified visual design. If the event also needs microphones, presentation screens and technical operators, see our <Link to="/services/conference-av-hire/" className="text-accent hover:underline">conference sound and lighting packages</Link>. Many productions also include <Link to="/services/staging-pipe-drape/" className="text-accent hover:underline">stage hire and pipe & drape</Link>, backed by our <Link to="/services/event-production/" className="text-accent hover:underline">full event production</Link> management. See our lighting design for the <Link to="/case-studies/swords-castle-summer-concerts/" className="text-accent hover:underline">Swords Castle Summer Concerts</Link>.
          </p>
          </ScrollReveal>

          {/* FAQ Section */}
          <div className="max-w-4xl mx-auto mt-16">
            <h2 className="text-3xl font-bold text-foreground mb-8 transition-transform duration-300 hover:scale-[1.05] cursor-default">Frequently Asked Questions</h2>
            <StaggerContainer className="space-y-6">
              {faqs.map((faq, i) => (
                <StaggerItem key={i}>
                <div className="rounded-xl border border-accent/30 bg-card/40 backdrop-blur-sm p-6 transition-transform duration-300 hover:scale-[1.03] cursor-default">
                  <div className="rounded-lg bg-accent/10 border border-accent/20 px-4 py-3 mb-4">
                    <h3 className="text-lg font-semibold text-accent">{faq.question}</h3>
                  </div>
                  <div className="rounded-lg bg-card/60 border border-border/30 px-4 py-3">
                    <p className="text-foreground/90 leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          <RelatedGuides route="/services/lighting-design" />

          <div className="mt-12 text-center transition-transform duration-300 hover:scale-[1.04] cursor-default">
            <h3 className="text-xl font-semibold mb-2">Need Lighting for Your Event?</h3>
            <p className="text-muted-foreground mb-4 transition-transform duration-300 hover:scale-[1.04] cursor-default">Share your event details and venue — our lighting designers will create a tailored plan and quote within 24 hours.</p>
            <Link to="/contact/"><Button size="lg">Get a Quote</Button></Link>
          </div>
        </div>
      </div>
      <ServiceEnquirySection
        serviceName="Lighting Design"
        heading="Turn the venue and event mood into a lighting plan"
        description="Send the venue, event format, stage size, timings and any brand colours. We’ll recommend the right level of lighting rather than simply pricing a list of fixtures."
        included={[
          "Stage, architectural and audience-lighting needs considered together",
          "Safe power, access, setup time and control position checked",
          "Lighting operator and programming included where the production needs them",
        ]}
        proof={{
          title: "Swords Castle Summer Concerts",
          description: "Outdoor stage lighting delivered alongside sound, staging and LED as part of one council event production.",
          href: "/case-studies/swords-castle-summer-concerts/",
        }}
      />
      <StickyCtaBar />
    </PageShell>
  );
}
