import { cdnImage } from "@/lib/imageCdn";
import { PageShell } from "@/components/site/PageShell";
import { RelatedGuides } from "@/components/site/RelatedGuides";
import { PageHeader } from "@/components/site/PageHeader";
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

export default function VideoProduction() {
  const faqs = [
    { question: "What video production services do you offer for events?", answer: "We provide multi-camera live filming, live streaming, IMAG (image magnification) for large audiences, post-event highlight videos, speaker recording, and live vision mixing. All services include professional camera operators and equipment." },
    { question: "Can you live stream our event?", answer: "Yes — we provide full live streaming to any platform including YouTube, Vimeo, Teams, Zoom, and custom RTMP destinations. Our streaming packages include encoding hardware, graphics overlays, and a dedicated streaming technician." },
    { question: "What is IMAG and when do I need it?", answer: "IMAG stands for Image Magnification — projecting live camera feeds onto large screens so audiences can see speakers and performers close-up. It is essential for any event with 200+ attendees where not everyone has a clear sightline to the stage." },
    { question: "How many cameras do you typically use?", answer: "Most corporate events use 2-3 cameras. Large concerts and conferences may use 4-6 cameras plus robotic PTZ cameras. We recommend a camera plan based on your event layout, content, and budget." },
    { question: "Do you provide post-event video editing?", answer: "Yes — we offer full post-production including multi-camera editing, colour grading, graphics, and delivery in any format. Highlight reels are typically delivered within 5-10 working days after your event." },
    { question: "What internet connection do I need for live streaming?", answer: "We recommend a minimum 10Mbps dedicated upload speed for HD streaming. We carry bonded cellular units as backup and can provide satellite uplink for venues with poor connectivity." }
  ];
  const faqSchema = generateFAQSchema({ questions: faqs });

  const serviceSchema = generateServiceSchema({
    name: "Event Video Production",
    description: "Event video production and live streaming in Ireland. Multi-camera setups, IMAG, live switching, recording and highlight videos for conferences and corporate events.",
    url: "https://eventsound.ie/services/video-production",
    provider: { name: "EventSound", url: "https://eventsound.ie" },
    areaServed: ["Dublin", "Cork", "Galway", "Belfast", "Limerick", "Ireland"],
    serviceType: "Event Video Production"
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    items: [
      { name: "Home", url: "https://eventsound.ie" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Video Production", url: "https://eventsound.ie/services/video-production" }
    ]
  });

  useSeo({
    title: "Event Video Production Ireland | Multi-Camera & Streaming",
    description: "Multi-camera event video production, IMAG, recording and live streaming for conferences, concerts and corporate events across Ireland. Crew included.",
    canonical: "https://eventsound.ie/services/video-production",
    additionalSchemas: [
      { schema: faqSchema, schemaId: "faq-schema" },
      { schema: serviceSchema, schemaId: "service-schema" },
      { schema: breadcrumbSchema, schemaId: "breadcrumb-schema" }
    ]
  });
  const { hero, heroAlt, gallery } = useServiceImages("service-video");
  const { data: sections = [] } = useServiceSections("video-production");

  return (
    <PageShell>
      <Breadcrumb items={[
        { name: "Home", href: "/" },
        { name: "Services", href: "/services/" },
        { name: "Video Production" }
      ]} />
      <PageHeader title="Event Video Production & Live Streaming Ireland" subtitle="Multi-camera coverage, live vision mixing, recording and streaming with an experienced crew" backgroundImage={hero} backgroundAlt={heroAlt ?? "Multi-camera video production at a live event in Ireland"}>
        <ServiceHeroActions
          serviceName="Event Video Production"
          benefits={["Multi-camera capture and IMAG", "Live streaming and recording", "Operators, switching and delivery included"]}
        />
      </PageHeader>
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto space-y-6 text-center">
          <p className="text-lg text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            EventSound provides professional multi-camera video production and live streaming for corporate events, conferences, product launches, and live shows across Ireland. Whether you need to capture your event for post-production or broadcast it live to a global audience, our video team delivers broadcast-quality results.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Multi-Camera Capture</h2>
          <p className="text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            Our multi-camera setups capture every angle of your event — from wide shots of the venue to close-ups of speakers and performers. We use broadcast-grade cameras, vision mixers, and recording systems to produce professional footage suitable for corporate communications, social media, and marketing content. Our camera operators are experienced in live event environments and work discreetly to capture natural, engaging footage.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Live Streaming</h2>
          <p className="text-muted-foreground transition-transform duration-300 hover:scale-[1.04] cursor-default">
            Extend your event's reach with professional live streaming to platforms including YouTube, Vimeo, Teams, Zoom, and custom RTMP destinations. We handle encoding, bandwidth management, and stream monitoring to ensure a reliable, high-quality broadcast. Graphics overlays, lower thirds, and picture-in-picture layouts are available to give your stream a polished, branded look.
          </p>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Why EventSound for Video?</h2>
          <div className="text-left inline-block">
          <ul className="space-y-2 text-muted-foreground list-disc list-inside transition-transform duration-300 hover:scale-[1.04] cursor-default">
            <li>Broadcast-grade cameras and vision mixing</li>
            <li>Live streaming to any platform with custom branding</li>
            <li>Multi-camera setups for complete event coverage</li>
            <li>Post-production editing available</li>
            <li>Integrates seamlessly with our sound and lighting services</li>
          </ul>
          </div>

          {sections.length > 0 && <ServiceSections sections={sections} />}

          {gallery.length > 0 && (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold mb-4">Our Video Production Work</h2>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gallery.map((img) => (
                  <StaggerItem key={img.id}>
                  <img {...cdnImage(img.image_url, "third")} alt={img.alt_text || "Video production at live event"} className="rounded-lg w-full aspect-video object-cover" loading="lazy" decoding="async" width={600} height={338} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          )}

          <BrandBanner serviceKey="video-production" />

          <ScrollReveal>
          <h2 className="text-2xl font-semibold transition-transform duration-300 hover:scale-[1.05] cursor-default">Frequently Combined With</h2>
          <p className="text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            Video production works best alongside <Link to="/services/led-video-walls/" className="text-accent hover:underline">LED video walls</Link> for live IMAG and playback. For a conference that also needs sound, presentations, stage lighting and room technicians, use our <Link to="/services/conference-av-hire/" className="text-accent hover:underline">conference AV production</Link> service. Remote audience delivery is covered by our <Link to="/services/virtual-events/" className="text-accent hover:underline">live streaming and hybrid event</Link> service.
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

          <RelatedGuides route="/services/video-production" />

          <div className="mt-12 text-center transition-transform duration-300 hover:scale-[1.04] cursor-default">
            <h3 className="text-xl font-semibold mb-2">Need Video for Your Event?</h3>
            <p className="text-muted-foreground mb-4 transition-transform duration-300 hover:scale-[1.04] cursor-default">Tell us your event format and streaming requirements — we'll design a video solution and quote within 24 hours.</p>
            <Link to="/contact/"><Button size="lg">Get a Quote</Button></Link>
          </div>
        </div>
      </div>
      <ServiceEnquirySection
        serviceName="Event Video Production"
        heading="Plan the cameras, screens, recording and stream as one system"
        description="Send the venue, audience, running order, number of speakers or performers, screen requirements and streaming destination. We’ll recommend the camera plan, crew and delivery format."
        included={[
          "Camera positions, sightlines, IMAG and programme output planned together",
          "Live switching, recording, graphics and streaming responsibilities defined",
          "Internet, audio feeds, rehearsal and final-file delivery checked before show day",
        ]}
        proof={{
          title: "PRISM Immersive Technology Summit",
          description: "Presentation, screen and technical systems delivered for a content-led conference programme.",
          href: "/case-studies/prism-immersive-technology-summit/",
        }}
      />
      <StickyCtaBar />
    </PageShell>
  );
}
