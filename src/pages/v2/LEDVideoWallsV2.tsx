import { cdnImage } from "@/lib/imageCdn";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { RelatedGuides } from "@/components/site/RelatedGuides";
import { useSeo } from "@/hooks/useSeo";
import { useServiceImages } from "@/hooks/useServiceImages";
import { useServicePageImages } from "@/hooks/useServicePageImages";
import { ContactForm } from "@/components/site/ContactForm";
import { GoogleReviewsBadge } from "@/components/GoogleReviews";
import { ReactGoogleReviews } from "react-google-reviews";
import "react-google-reviews/dist/index.css";
import { BrandBanner } from "@/components/site/BrandSidebar";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { generateServiceSchema, generateBreadcrumbSchema, generateFAQSchema } from "@/lib/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Check, Phone, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StickyCtaBar } from "@/components/StickyCtaBar";
import type { ServicePageImageSlot } from "@/hooks/useServicePageImages";
import { siteConfig } from "@/config/site";
import { useAfterPageLoad } from "@/hooks/useAfterPageLoad";
import { QuickAnswer } from "@/components/site/QuickAnswer";
import { quickAnswers } from "@/content/quickAnswers";

// ── Helpers ──────────────────────────────────────────────────────────────────

function useInView(ref: React.RefObject<HTMLElement | null>, once = true) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) { setVisible(true); return; }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); if (once) obs.disconnect(); }
    }, { threshold: 0.2 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, once]);
  return visible;
}

function CountUp({ end, suffix = "", duration = 1500 }: { end: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) { setCount(end); return; }
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [visible, end, duration]);

  return <span ref={ref}>{count}{suffix}</span>;
}

function SlotImage({ slots, slotId, aspect = "aspect-video", className = "", width = 600, height = 450 }: {
  slots: ServicePageImageSlot[];
  slotId: string;
  aspect?: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const slot = slots.find((s) => s.slot_id === slotId);
  if (slot?.image_url) {
    return (
      <img
        {...cdnImage(slot.image_url, "half")}
        alt={slot.alt_text || slot.slot_label}
        className={`w-full h-full object-cover ${className}`}
        loading="lazy"
        decoding="async"
        width={width}
        height={height}
      />
    );
  }
  return (
    <div className={`w-full ${aspect} bg-muted flex items-center justify-center text-muted-foreground text-sm`}>
      {slot?.slot_label || slotId}
    </div>
  );
}

// ── FAQ Data ─────────────────────────────────────────────────────────────────

const faqs = [
  { question: "What pixel pitch LED wall do I need for a conference?", answer: "For conferences with viewing distances of 3 to 10 metres, we recommend 2.6mm or 3.9mm pixel pitch panels. For exhibitions where attendees stand 1 to 3 metres from the screen, 1.9mm provides the sharpest image. Our team will advise based on your venue layout and audience size." },
  { question: "Can LED walls be used outdoors?", answer: "Yes. We provide weather-rated outdoor LED panels with high-brightness output for daylight visibility. Outdoor screens typically use 3.9mm pixel pitch and are mounted on freestanding ground-support structures." },
  { question: "How much does LED wall hire cost in Ireland?", answer: `LED wall hire and rental starts from €${siteConfig.pricing.ledWallDryHirePerSquareMetrePerDay} per square metre per day for dry hire of P3 panels. Pricing varies depending on pixel pitch, screen size, and event requirements. We recommend speaking to our team to ensure you get the best setup and the most out of your budget.` },
  { question: "What size LED wall do I need?", answer: "Two measurements decide it: the distance to your furthest viewer, which sets how big the image must be, and the ceiling height and stage width, which cap what fits. For conference audiences of 50 to 200 we typically recommend 3.5m × 2m to 4.5m × 2.5m (7 to about 11m²). For plenary sessions of 200 to 500 delegates, 15 to 25m² is typical, for example 5.5m × 3m or 6m × 3.5m. Large stages and outdoor events use 8m × 4.5m and above, up to 100m² and larger. These sizes are all close to 16:9, the shape of most slides and video. Tell us your room and audience and we will recommend a size." },
  { question: "What is the largest LED wall you can provide?", answer: "We install LED walls from 7m² up to 100m² and larger for outdoor festivals and concerts. Screen size is limited only by venue dimensions and structural capacity." },
  { question: "What content can be displayed on LED video walls?", answer: "Anything — live camera feeds, pre-recorded video, presentations, social media walls, sponsor logos, and live event graphics. We provide full content playback and can help with content formatting to ensure it looks perfect on screen." },
  { question: "Do you provide operators with the LED screens?", answer: "Yes. Operated LED wall hire includes experienced technicians for setup, operation throughout your event, and breakdown. Panels can also be hired dry, without a technician. Tell us which you need and we will quote it." },
  { question: "Should I choose an LED wall or a projector?", answer: `Choose an LED wall for bright rooms, daylight or large audiences, because it makes its own light and needs no projection distance. Projection suits dark rooms and tight budgets. LED walls start at 7m² and hire starts from €${siteConfig.pricing.ledWallDryHirePerSquareMetrePerDay} per square metre per day for dry hire of P3 panels. Tell us your room and audience and we will advise.` },
  { question: "Are hired outdoor LED walls weatherproof, and how are they mounted?", answer: "Yes. We use weather-rated outdoor LED panels with high-brightness output for daylight visibility. They are mounted on freestanding ground-support structures or integrated with stage rigging, in sizes up to 100m² and larger. We provided the outdoor LED wall for the Swords Castle Summer Concerts, with 8,000+ attendees per night." },
];

// ── Use Cases ────────────────────────────────────────────────────────────────

const useCases = [
  { slotId: "use-case-1", title: "Corporate conferences and seminars", copy: "Main stage backdrop for keynote presentations, IMAG (image magnification) for large audiences, and confidence monitors for speakers. LED walls replace projection in venues with high ambient light." },
  { slotId: "use-case-2", title: "Awards ceremonies and gala dinners", copy: "Full-width LED backdrops for branding, nominee graphics, winner announcements, and live camera relay so every table has a clear view of the stage." },
  { slotId: "use-case-3", title: "Exhibitions and trade shows", copy: "Stand-mounted LED panels for product demonstrations, promotional video loops, and branded content. High-resolution 1.9mm panels ensure sharp visuals at close viewing distances." },
  { slotId: "use-case-4", title: "Outdoor festivals and concerts", copy: "High-brightness LED screens for main stage visuals, live camera feeds, sponsor content, and audience engagement. Weather-rated panels with ground-support or rigged mounting." },
  { slotId: "use-case-5", title: "Product launches and brand activations", copy: "Custom-sized screens with branded content, countdown sequences, reveal moments, and social media feeds displayed in real time." },
  { slotId: "use-case-6", title: "Hybrid and virtual events", copy: "LED walls as studio backdrops for presenters, combined with camera relay for in-room and remote audiences simultaneously." },
];

// ── Pixel Pitch Table ────────────────────────────────────────────────────────

const pixelPitchData = [
  { pitch: "1.9mm", bestFor: "Exhibitions, close-up product visuals", minDistance: "3m" },
  { pitch: "2.6mm", bestFor: "Conferences, keynote backdrops", minDistance: "4.5m" },
  { pitch: "3.9mm", bestFor: "Large conferences, stage backdrops, outdoor festivals and concerts", minDistance: "6.5m" },
];

// ── Wall Size Table ──────────────────────────────────────────────────────────
// Same rows as the "Video wall sizes for events" table in
// content/blog/video-wall-hire-guide.md. Keep the two in step.

const wallSizeData = [
  { size: "3.5m × 2m", area: "7m²", fits: "Boardrooms, breakout rooms, product demos" },
  { size: "4.5m × 2.5m", area: "11.25m²", fits: "The typical single-room conference backdrop" },
  { size: "5.5m × 3m", area: "16.5m²", fits: "Awards nights, galas and launches" },
  { size: "6m × 3.5m", area: "21m²", fits: "Large conferences and wide ballrooms" },
  { size: "8m × 4.5m and up", area: "36m²+", fits: "Outdoor stages and festival screens" },
];

// ── Why Hire List ────────────────────────────────────────────────────────────

const whyItems = [
  "Unilumin and Absen LED panels — industry-leading resolution and colour accuracy",
  `${siteConfig.companyExperienceYears} years of event production experience across Ireland`,
  "Full-service: delivery, installation, operation, and breakdown included",
  "Indoor and outdoor LED walls from 7m² to 100m²+",
  "Curved and custom configurations for immersive installations",
  "Works alongside your creative team or agency for content delivery",
  "Transparent pricing — no hidden fees or surprise extras",
  "Available nationwide: Dublin, Cork, Galway, Limerick, Belfast, and beyond",
];

// ── Location Pages ───────────────────────────────────────────────────────────

const locationLinks = [
  { city: "Dublin", href: "/services/led-walls/dublin/" },
  { city: "Cork", href: "/services/led-walls/cork/" },
  { city: "Galway", href: "/services/led-walls/galway/" },
  { city: "Belfast", href: "/services/led-walls/belfast/" },
  { city: "Limerick", href: "/services/led-walls/limerick/" },
  { city: "Athlone", href: "/services/led-walls/athlone/" },
];

// ── Main Component ───────────────────────────────────────────────────────────

export default function LEDVideoWallsV2() {
  const { hero, heroAlt, gallery: libraryGallery } = useServiceImages("service-led-walls");
  const { data: slots = [] } = useServicePageImages("led-video-walls");

  // Build hero slideshow array from all Library images in this category
  const heroImages: { image_url: string; alt_text: string | null }[] = [];
  if (hero) heroImages.push({ image_url: hero, alt_text: heroAlt ?? "Unilumin LED video wall installed at a corporate event in Ireland" });
  for (const img of libraryGallery) heroImages.push(img);

  const [currentSlide, setCurrentSlide] = useState(0);
  // Hidden slides are full-size images inside the viewport; mount them only
  // after the page has loaded so they do not compete with the first slide.
  const extraSlidesReady = useAfterPageLoad();
  const [isPaused, setIsPaused] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Auto-advance slideshow
  useEffect(() => {
    if (isPaused || heroImages.length <= 1 || !extraSlidesReady) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroImages.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused, heroImages.length, extraSlidesReady]);

  const serviceSchema = generateServiceSchema({
    name: "LED Video Wall Hire",
    description: "LED video wall hire across Ireland. Unilumin and Absen panels from 1.9mm to 3.9mm pixel pitch for conferences, exhibitions, concerts, and corporate events.",
    url: "https://eventsound.ie/services/led-video-walls",
    provider: { name: "EventSound", url: "https://eventsound.ie" },
    areaServed: ["Dublin", "Cork", "Galway", "Belfast", "Limerick", "Ireland"],
    serviceType: "LED Video Wall Hire",
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    items: [
      { name: "Home", url: "https://eventsound.ie" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "LED Video Walls", url: "https://eventsound.ie/services/led-video-walls" },
    ],
  });

  const faqSchema = generateFAQSchema({ questions: faqs });

  useSeo({
    title: "LED Video Wall Hire Ireland | Indoor & Outdoor Screens",
    description: "Indoor and outdoor LED video wall hire across Ireland and Dublin for conferences, corporate events, concerts and theatre. Installation and operator included.",
    canonical: "https://eventsound.ie/services/led-video-walls",
    additionalSchemas: [
      { schema: serviceSchema, schemaId: "service-schema" },
      { schema: breadcrumbSchema, schemaId: "breadcrumb-schema" },
      { schema: faqSchema, schemaId: "faq-schema" },
    ],
  });

  return (
    <PageShell>
      {/* ── Section 1: Hero — crystal clear image, dark panel for text ── */}
      <section
        className="relative min-h-[85vh] flex items-end overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Hero images — NO overlay, NO opacity reduction, NO gradient mask */}
        <div className="absolute inset-0">
          {heroImages.map((img, i) => (i > 0 && !extraSlidesReady) ? null : (
            <img
              key={img.image_url}
              {...cdnImage(img.image_url, "hero")}
              alt={img.alt_text || "LED video wall at event"}
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-[800ms]"
              style={{ opacity: i === currentSlide ? 1 : 0 }}
              loading={i === 0 ? "eager" : "lazy"}
              {...(i === 0 ? ({ fetchpriority: "high" } as Record<string, string>) : {})}
              decoding="async"
            />
          ))}
        </div>

        {/* Dark panel with text content — bottom left */}
        <div className="relative z-10 container mx-auto px-6 pb-8 pt-32">
          <div className="bg-black/70 backdrop-blur-sm rounded-2xl p-8 md:p-10 max-w-2xl animate-fade-up">
            {/* Breadcrumb */}
            <nav className="mb-6 text-sm text-white/70" aria-label="Breadcrumb">
              <ol className="flex items-center gap-2">
                <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
                <li><ChevronRight className="h-3.5 w-3.5" /></li>
                <li><Link to="/services/" className="hover:text-white transition-colors">Services</Link></li>
                <li><ChevronRight className="h-3.5 w-3.5" /></li>
                <li className="text-white/90">LED Video Walls</li>
              </ol>
            </nav>

            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase mb-3">
              EventSound &middot; LED Video Walls
            </p>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
              LED Video Wall Hire Ireland
            </h1>
            <p className="text-lg md:text-xl text-white/90 mb-4">
              High-impact LED video walls for events of every scale
            </p>
            <p className="text-sm md:text-base text-white/80 mb-8 leading-relaxed">
              EventSound provides LED video wall hire and rental across Ireland for conferences, corporate events, exhibitions, awards ceremonies, concerts, and outdoor festivals. Whether you call it video wall hire, a video wall rental or an LED screen, it's the same modular panel system — and we deliver, install and operate it at venues in Dublin, Cork, Galway, Belfast, and nationwide from our base in Drogheda, Co. Louth.
            </p>

            <div className="flex flex-wrap gap-3 mb-6" data-cta-location="service_hero">
              <Button size="lg" data-analytics-cta="quote" data-service-name="LED Video Walls" onClick={() => document.getElementById("quote-form")?.scrollIntoView({ behavior: "smooth" })}>
                Get a Quote
              </Button>
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" asChild>
                <a href={`tel:${siteConfig.phone}`} data-service-name="LED Video Walls">
                  <Phone className="mr-2 h-4 w-4" />
                  {siteConfig.phoneDisplay}
                </a>
              </Button>
            </div>

            <p className="text-xs text-white/50">
              Trusted by corporates, agencies &amp; venues across Ireland
            </p>
          </div>
        </div>

        {/* Slideshow dots — bottom right, outside panel */}
        {heroImages.length > 1 && (
          <div className="absolute bottom-4 right-6 z-10 flex items-center gap-2">
            {heroImages.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`h-2 rounded-full transition-all duration-300 ${i === currentSlide ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/60"}`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Section 2: Key Stats ── */}
      <section className="container mx-auto px-4 -mt-12 relative z-10 mb-16">
        <ScrollReveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="per m² / day" sublabel="P3 dry hire from" value={<>&euro;<CountUp end={siteConfig.pricing.ledWallDryHirePerSquareMetrePerDay} /></>} />
            <StatCard label="custom sizes" sublabel="indoor &amp; outdoor" value="7–100m²+" />
            <StatCard label="event production" sublabel="experience across Ireland" value={`${siteConfig.companyExperienceYears} yrs`} />
            <div className="rounded-xl border border-border/50 bg-card p-5 text-center shadow-lg">
              <div className="flex items-center justify-center gap-0.5 mb-1">
                {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
              </div>
              <p className="text-2xl font-bold">5.0</p>
              <p className="text-xs text-muted-foreground">Google Reviews</p>
              <p className="text-[10px] text-muted-foreground/60 flex items-center justify-center gap-1 mt-1">
                <svg className="h-3 w-3" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" /><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                verified on Google
              </p>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Answer-first summary ── */}
      <section className="container mx-auto px-4 mb-12">
        <QuickAnswer content={quickAnswers.ledVideoWalls} />
      </section>

      {/* ── Section 3: Intro + Cross-link ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-lg text-muted-foreground leading-relaxed">
              We stock Unilumin and Absen LED panels in pixel pitches from 1.9mm to 3.9mm, with screen sizes from 7m² for conference presentations to 100m²+ for large-scale outdoor stages. Operated hire includes delivery, installation, content management, a dedicated on-site operator, and full breakdown after your event. Panels can also be hired dry, without an operator. For individual screen and TV monitor hire for conferences and exhibitions, see our{" "}
              <Link to="/services/led-screen-hire/" className="text-accent hover:underline">LED Screen Hire</Link> service.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Section 4: Service Type Cards ── */}
      <section className="container mx-auto px-4 mb-16">
        <div className="grid gap-8 md:grid-cols-3">
          <ServiceTypeCard
            slots={slots}
            slotId="service-type-1"
            title="Indoor LED Wall Hire"
            delay={0}
          >
            <p>Indoor LED walls are the standard for corporate conferences, awards nights, AGMs, product launches, and exhibitions across Ireland. Our indoor Unilumin panels deliver high resolution and accurate colour reproduction at close viewing distances — essential when your audience is seated 3 to 10 metres from the screen.</p>
            <p>For conferences and seminars, we recommend 2.6mm or 3.9mm pixel pitch panels depending on your venue size and viewing distance. For exhibitions and trade shows where attendees view the screen from 1 to 3 metres, our 1.9mm panels provide the sharpest detail for product imagery and video content.</p>
            <p>Indoor LED walls replace traditional projection in venues where ambient light, ceiling height, or room layout make projectors impractical. LED panels produce their own light, so they deliver consistent brightness and contrast regardless of room lighting conditions.</p>
          </ServiceTypeCard>

          <ServiceTypeCard
            slots={slots}
            slotId="service-type-2"
            title="Outdoor LED Wall Hire"
            delay={0.1}
          >
            <p>For outdoor events, festivals, concerts, and sports screenings, we provide weather-rated LED panels with high-brightness output visible in direct sunlight. Our outdoor screens are available in sizes from 8m² to 100m²+ and are built on freestanding ground-support structures or integrated with stage rigging.</p>
            <p>We have provided outdoor LED walls for events including the Swords Castle Summer Concerts (main stage LED wall, PA, and lighting) and multi-day festival productions. Outdoor LED panels use a higher pixel pitch (typically 3.9mm) for viewing distances of 10 metres and above, balancing image quality with the brightness needed for daylight visibility.</p>
          </ServiceTypeCard>

          <ServiceTypeCard
            slots={slots}
            slotId="service-type-3"
            title="Curved and Custom LED Wall Configurations"
            delay={0.2}
          >
            <p>EventSound designs and installs curved, angled, and custom-shaped LED wall configurations for immersive event experiences. Our curved Absen LED wall installation at the PRISM Immersive Technology Summit at DkIT transformed the An Macánna Theatre into an engaging conference space with a wraparound visual backdrop for speakers and demonstrations.</p>
            <p>We also delivered a curved LED video wall installation for Beta Festival 2025 at The Digital Hub, Dublin, creating a fully immersive digital art experience for festival attendees. Custom configurations are available for product launches, experiential marketing, immersive exhibitions, and creative installations.</p>
          </ServiceTypeCard>
        </div>
      </section>

      {/* ── Section 5: Pricing Guide + Pixel Pitch Table ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">LED Wall Hire Pricing Guide</h2>
            <p className="text-muted-foreground leading-relaxed">
              LED wall hire starts from €{siteConfig.pricing.ledWallDryHirePerSquareMetrePerDay} per square metre per day for dry hire of P3 panels. Final pricing depends on pixel pitch (finer pitches like 1.9mm cost more than 3.9mm), total screen area, number of event days, venue access time for installation, and whether additional services such as media servers or camera switching are required. We recommend speaking to our team before booking — we'll help you choose the right specification for your venue and audience so you get the most out of your budget. Contact us for a detailed quote based on your specific event requirements.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <div className="max-w-2xl mx-auto overflow-hidden rounded-xl border border-border/50">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-accent/10 text-left">
                  <th className="px-4 py-3 font-semibold">Pixel Pitch</th>
                  <th className="px-4 py-3 font-semibold">Best For</th>
                  <th className="px-4 py-3 font-semibold">Min. Viewing Distance</th>
                </tr>
              </thead>
              <tbody>
                {pixelPitchData.map((row, i) => (
                  <tr key={row.pitch} className={i % 2 === 0 ? "bg-card" : "bg-muted/30"}>
                    <td className="px-4 py-3 font-medium text-accent">{row.pitch}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.bestFor}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.minDistance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Section 5b: Wall sizes ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">What Size LED Wall Do I Need?</h2>
            <p className="text-muted-foreground leading-relaxed">
              An LED wall is built from modular panels, so it is sized to the room rather than to a fixed screen. Two measurements decide the size. The distance to your furthest viewer sets how big the image must be to stay legible from the back. The ceiling height and stage width cap what physically fits. These are the sizes event organisers ask for most. Each is close to 16:9, the shape of most slides and video.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <div className="max-w-2xl mx-auto overflow-hidden rounded-xl border border-border/50">
            <table className="w-full text-sm">
              <caption className="sr-only">Common LED wall sizes, their area and where each fits</caption>
              <thead>
                <tr className="bg-accent/10 text-left">
                  <th scope="col" className="px-4 py-3 font-semibold">Wall Size (Width × Height)</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Area</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Where It Fits</th>
                </tr>
              </thead>
              <tbody>
                {wallSizeData.map((row, i) => (
                  <tr key={row.size} className={i % 2 === 0 ? "bg-card" : "bg-muted/30"}>
                    <td className="px-4 py-3 font-medium text-accent">{row.size}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.area}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.fits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <p className="max-w-3xl mx-auto text-center text-muted-foreground leading-relaxed mt-8">
            For conference audiences of 50 to 200 we typically recommend 3.5m × 2m to 4.5m × 2.5m. For plenary sessions of 200 to 500 delegates, 15 to 25m² is typical. Large stages and outdoor events use 8m × 4.5m and above, up to 100m² and larger. Dry hire of P3 panels starts from €{siteConfig.pricing.ledWallDryHirePerSquareMetrePerDay} per square metre per day, so the area is the figure to multiply; operated hire is quoted per event. Our{" "}
            <Link to="/blog/video-wall-hire-guide/" className="text-accent hover:underline">video wall hire guide</Link>{" "}
            explains sizes, build day and what your venue needs.
          </p>
        </ScrollReveal>
      </section>

      {/* ── Section 6: Use Cases ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <h2 className="text-3xl font-bold text-center mb-8">LED Wall Hire Use Cases</h2>
        </ScrollReveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((uc, i) => (
            <ScrollReveal key={uc.slotId} delay={i * 0.08}>
              <div className="group rounded-xl border border-border/50 bg-card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="aspect-[4/3] overflow-hidden">
                  <SlotImage slots={slots} slotId={uc.slotId} aspect="aspect-[4/3]" className="transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-5">
                  <h3 className="font-semibold mb-2">{uc.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{uc.copy}</p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Section 7: Why Hire from EventSound ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <h2 className="text-3xl font-bold text-center mb-8">Why Hire LED Walls from EventSound?</h2>
        </ScrollReveal>
        <div className="max-w-2xl mx-auto space-y-3">
          {whyItems.map((item, i) => (
            <ScrollReveal key={i} direction={i % 2 === 0 ? "left" : "right"} delay={i * 0.06}>
              <div className="flex items-start gap-3 rounded-lg border border-border/40 bg-card/60 px-4 py-3 transition-colors hover:bg-accent/5">
                <Check className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <p className="text-muted-foreground">{item}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Section 8: Google Reviews — static grid ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
            <h2 className="text-3xl font-bold">Google Reviews</h2>
            <div className="flex items-center gap-3">
              <GoogleReviewsBadge />
              <Button variant="outline" size="sm" asChild>
                <a
                  href={siteConfig.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Write a Review
                </a>
              </Button>
            </div>
          </div>
          <ReactGoogleReviews
            layout="custom"
            featurableId="b2ee5fe1-ce0a-4af5-8324-4558bd7d337e"
            structuredData={false}
            brandName="EventSound AV Services"
            renderer={(reviews) => {
              const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);
              return (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {visibleReviews.map((review) => (
                      <div
                        key={review.reviewId}
                        className="bg-card border border-border rounded-xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                      >
                        <div className="flex gap-1 mb-3">
                          {Array.from({ length: review.starRating }).map((_, i) => (
                            <svg key={i} viewBox="0 0 18 18" width="16" height="16">
                              <polygon
                                points="9,1 11.5,6.5 17,7 13,11 14,17 9,14 4,17 5,11 1,7 6.5,6.5"
                                fill="#FBBC04"
                              />
                            </svg>
                          ))}
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-4">
                          {review.comment}
                        </p>
                        <div className="flex items-center gap-3">
                          {review.reviewer.profilePhotoUrl && (
                            <img
                              src={review.reviewer.profilePhotoUrl}
                              alt=""
                              className="w-8 h-8 rounded-full"
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold">{review.reviewer.displayName}</p>
                            <p className="text-xs text-muted-foreground">
                              {review.createTime
                                ? new Date(review.createTime).toLocaleDateString("en-IE", {
                                    year: "numeric",
                                    month: "short",
                                  })
                                : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {!showAllReviews && reviews.length > 3 && (
                    <div className="text-center mt-8">
                      <button
                        onClick={() => setShowAllReviews(true)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-accent/10 transition-colors"
                      >
                        Show more reviews ({reviews.length - 3} more)
                      </button>
                    </div>
                  )}
                  {showAllReviews && reviews.length > 3 && (
                    <div className="text-center mt-8">
                      <button
                        onClick={() => setShowAllReviews(false)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-accent/10 transition-colors"
                      >
                        Show fewer reviews
                      </button>
                    </div>
                  )}
                </div>
              );
            }}
          />
        </ScrollReveal>
      </section>

      {/* ── Section 9: Frequently Combined With ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Frequently Combined With</h2>
            <p className="text-muted-foreground leading-relaxed">
              Many of our clients combine LED video walls with{" "}
              <Link to="/services/lighting-design/" className="text-accent hover:underline">professional event lighting</Link>{" "}
              and{" "}
              <Link to="/services/av-production/" className="text-accent hover:underline">AV hire</Link>{" "}
              for a complete visual experience. For events with a remote audience, add our{" "}
              <Link to="/services/virtual-events/" className="text-accent hover:underline">live streaming and hybrid event</Link>{" "}
              services. See how we delivered LED walls for the{" "}
              <Link to="/case-studies/swords-castle-summer-concerts/" className="text-accent hover:underline">Swords Castle Summer Concerts</Link>.
            </p>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Not sure which display format suits the room? Our{" "}
              <Link to="/blog/led-screen-or-led-wall/" className="text-accent hover:underline">
                LED screen versus LED wall guide
              </Link>{" "}
              explains when a single commercial display is enough and when a modular video wall is the better fit.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Brand Banner ── */}
      <BrandBanner serviceKey="led-video-walls" />

      {/* ── Section 10: Gallery ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <h2 className="text-3xl font-bold text-center mb-8">Recent LED Wall Projects</h2>
        </ScrollReveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {["gallery-1", "gallery-2", "gallery-3", "gallery-4", "gallery-5", "gallery-6"].map((slotId, i) => (
            <ScrollReveal key={slotId} delay={i * 0.08}>
              <div className="group aspect-[4/3] overflow-hidden rounded-xl border border-border/30 bg-muted">
                <SlotImage
                  slots={slots}
                  slotId={slotId}
                  aspect="aspect-[4/3]"
                  className="transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Section 11: FAQ Accordion ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <h2 className="text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        </ScrollReveal>
        <div className="max-w-2xl mx-auto">
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <ScrollReveal key={i} delay={i * 0.05}>
                <AccordionItem value={`faq-${i}`} className="rounded-xl border border-border/50 bg-card px-4 transition-all hover:translate-x-1">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              </ScrollReveal>
            ))}
          </Accordion>
        </div>
      </section>

      <RelatedGuides route="/services/led-video-walls" />

      {/* ── Section 12: Two-Column Quote Form ── */}
      <section id="quote-form" className="bg-primary py-16 md:py-20 scroll-mt-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-start">
            {/* Left column — logo + contact info */}
            <ScrollReveal direction="left">
              <div className="flex flex-col">
                {/* Logo */}
                <div className="mb-8">
                  <img
                    {...cdnImage("/Brand/logo_transparent.png", "logo")}
                    alt="EventSound AV Services"
                    className="max-w-[280px] mx-auto md:mx-0"
                  />
                </div>

                {/* Follow Us */}
                <div className="mb-8">
                  <h3 className="text-white font-bold text-lg mb-3">Follow us on</h3>
                  <div className="flex gap-3">
                    <a href="https://www.linkedin.com/company/eventsound-avservices/" target="_blank" rel="noopener noreferrer"
                       className="w-10 h-10 rounded-full bg-white/10 hover:bg-accent flex items-center justify-center transition-colors">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                      </svg>
                    </a>
                    <a href="https://www.facebook.com/eventAVpro/" target="_blank" rel="noopener noreferrer"
                       className="w-10 h-10 rounded-full bg-white/10 hover:bg-accent flex items-center justify-center transition-colors">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                    </a>
                  </div>
                </div>

                {/* Contact Details */}
                <div>
                  <h3 className="text-white font-bold text-lg mb-4">Reach us through</h3>

                  {/* Email */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(40 86% 72%)" strokeWidth="2">
                        <rect x="2" y="4" width="20" height="16" rx="2"/>
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-accent text-sm font-semibold mb-0.5">Email</p>
                      <a href="mailto:info@eventsound.ie" className="text-white/80 text-sm hover:text-accent transition-colors">
                        info@eventsound.ie
                      </a>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(40 86% 72%)" strokeWidth="2">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-accent text-sm font-semibold mb-0.5">Phone</p>
                      <a href={`tel:${siteConfig.phone}`} className="text-white/80 text-sm hover:text-accent transition-colors">{siteConfig.phoneDisplay}</a>
                      <span className="text-white/40 mx-1.5">|</span>
                      <a href={`tel:${siteConfig.phoneSecondary}`} className="text-white/80 text-sm hover:text-accent transition-colors">{siteConfig.phoneSecondaryDisplay}</a>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(40 86% 72%)" strokeWidth="2">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-accent text-sm font-semibold mb-0.5">Location</p>
                      <p className="text-white/80 text-sm">Drogheda, Co. Louth, Ireland</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right column — form */}
            <ScrollReveal direction="right">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                  Need <span className="text-accent">LED Walls</span> for Your Event?
                </h2>
                <p className="text-white/60 text-sm mb-6">
                  Fill out the form below &amp; receive a quote within 24 hours.
                </p>
                <ContactForm defaultServices={["LED Video Walls"]} formContext="LED Video Walls" />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── Section 13: Location Links ── */}
      <section className="container mx-auto px-4 mb-16">
        <ScrollReveal>
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Find LED Wall Hire Near You</h2>
            <p className="text-muted-foreground mb-6">
              EventSound provides LED wall hire and rental across Ireland. Select a city below to learn more about LED wall services in your area.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {locationLinks.map((loc) => (
                <Button
                  key={loc.city}
                  variant="outline"
                  className="transition-transform hover:scale-105"
                  asChild
                >
                  <Link to={loc.href}>LED wall hire in {loc.city}</Link>
                </Button>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      <StickyCtaBar />
    </PageShell>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ value, label, sublabel }: { value: React.ReactNode; label: string; sublabel: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-5 text-center shadow-lg">
      <p className="text-2xl md:text-3xl font-bold text-accent">{value}</p>
      <p className="text-sm font-medium text-foreground mt-1">{label}</p>
      <p className="text-xs text-muted-foreground">{sublabel}</p>
    </div>
  );
}

function ServiceTypeCard({
  slots,
  slotId,
  title,
  delay,
  children,
}: {
  slots: ServicePageImageSlot[];
  slotId: string;
  title: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <ScrollReveal delay={delay}>
      <div className="group rounded-xl border border-border/50 bg-card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div className="aspect-[16/10] overflow-hidden">
          <SlotImage slots={slots} slotId={slotId} aspect="aspect-[16/10]" className="transition-transform duration-500 group-hover:scale-105" />
        </div>
        <div className="p-6">
          <h2 className="text-xl font-bold mb-3">{title}</h2>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            {children}
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}
