import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '..', 'dist');

// ── Load .env manually (no dotenv dependency) ───────────────────────────────
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

// ── Schema generators (plain JS equivalents of src/lib/schema.ts) ───────────

function buildFAQSchema(questions) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": questions.map(q => ({
      "@type": "Question",
      "name": q.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": q.answer
      }
    }))
  };
}

function buildServiceSchema({ name, description, serviceType, url }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": name,
    "description": description,
    "serviceType": serviceType,
    "url": canonicalUrl(url),
    "provider": { "@id": "https://eventsound.ie/#organization" },
    "areaServed": {
      "@type": "Country",
      "name": "Ireland"
    }
  };
}

function buildBreadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": item.name,
      "item": canonicalUrl(item.url)
    }))
  };
}

function canonicalUrl(pathOrUrl) {
  const url = new URL(pathOrUrl, 'https://eventsound.ie');
  url.protocol = 'https:';
  url.host = 'eventsound.ie';
  url.search = '';
  url.hash = '';
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.toString();
}

// dateModified is never earlier than datePublished, and empty image or date
// values are left out instead of being written as empty strings.
function laterDate(published, modified) {
  if (!modified) return undefined;
  if (!published) return modified;
  const p = Date.parse(published);
  const m = Date.parse(modified);
  return Number.isFinite(p) && Number.isFinite(m) && m < p ? published : modified;
}

function buildArticleSchema({ headline, description, image, datePublished, dateModified, author, publisher, keywords, articleSection, mainEntityOfPage }) {
  const modified = laterDate(datePublished, dateModified);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": headline,
    "description": description,
    ...(image && { "image": image }),
    ...(datePublished && { "datePublished": datePublished }),
    ...(modified && { "dateModified": modified }),
    ...(mainEntityOfPage && { "mainEntityOfPage": { "@type": "WebPage", "@id": mainEntityOfPage } }),
    "author": {
      "@type": author.type ?? (author.url ? "Organization" : "Person"),
      "name": author.name,
      ...(author.url && { "url": author.url })
    },
    "publisher": {
      "@type": "Organization",
      "name": publisher.name,
      ...(publisher.logo && {
        "logo": { "@type": "ImageObject", "url": publisher.logo }
      })
    },
    ...(keywords && { "keywords": keywords }),
    ...(articleSection && { "articleSection": articleSection })
  };
}

/** Return array of JSON-LD script tags to inject for a given route */
const SCHEMA_TYPE_TO_ID = {
  FAQPage: "faq-schema",
  Service: "service-schema",
  BreadcrumbList: "breadcrumb-schema",
  Article: "case-study-schema",
  ImageGallery: "gallery-schema",
};

// Blog pages hydrate with BlogPost.tsx, which replaces schemas by these IDs —
// they must match or hydration leaves duplicates behind.
const BLOG_SCHEMA_TYPE_TO_ID = {
  Article: "blog-article-schema",
  BreadcrumbList: "blog-breadcrumb-schema",
};

function schemasToHtml(schemas, routePath = "") {
  const idMap = routePath.startsWith("/blog/") ? BLOG_SCHEMA_TYPE_TO_ID : SCHEMA_TYPE_TO_ID;
  return schemas
    .map(s => {
      const id = idMap[s["@type"]] || "";
      const idAttr = id ? ` id="${id}"` : "";
      // "<" is escaped so text such as "</script>" in a caption cannot end the element.
      return `    <script type="application/ld+json"${idAttr}>${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`;
    })
    .join('\n');
}

// ── Per-route schema data ───────────────────────────────────────────────────

const SERVICE_PAGE_SCHEMAS = {
  '/services/led-video-walls': {
    faqs: [
      { question: "What size LED screen do I need for my event?", answer: "Screen size depends on your audience size and venue. For conferences of 100-300 people, a 3.5m x 2m screen works well. For outdoor concerts with 1,000+ attendees, you may need 5.5m x 3m or larger. We do a free site survey to recommend the perfect configuration for your space." },
      { question: "Can LED walls be used outdoors in Ireland?", answer: "Yes — our LED panels are rated for outdoor use and can handle Irish weather conditions including rain and wind. We use weatherproof cabinets and provide covered rigging solutions for outdoor festivals, concerts, and council events." },
      { question: "How far in advance should I book LED screen hire?", answer: "We recommend booking 4-6 weeks ahead for standard events and 2-3 months for large festivals or peak season (May-September). However, we can often accommodate shorter notice depending on availability." },
      { question: "What content can be displayed on LED video walls?", answer: "Anything — live camera feeds, pre-recorded video, presentations, social media walls, sponsor logos, and live event graphics. We provide full content playback and can help with content formatting to ensure it looks perfect on screen." },
      { question: "Do you provide operators with the LED screens?", answer: "Yes. Operated LED wall hire includes experienced technicians for setup, operation throughout your event, and breakdown. Panels can also be hired dry, without a technician. Tell us which you need and we will quote it." },
      { question: "What is the difference between LED walls and projection screens?", answer: "LED walls are significantly brighter, work in daylight conditions, and offer superior image quality. Projection screens are affected by ambient light and are generally only suitable for darker indoor venues. For most events in Ireland, LED walls deliver a far better audience experience." },
    ],
    service: { name: "LED Video Wall Hire", description: "Professional LED video wall hire for conferences, concerts, festivals and corporate events across Ireland. Custom configurations from 7m² to 100m²+.", serviceType: "LED Screen Rental", url: "https://eventsound.ie/services/led-video-walls" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "LED Video Walls", url: "https://eventsound.ie/services/led-video-walls" },
    ],
  },

  '/services/lighting-design': {
    faqs: [
      { question: "What types of event lighting do you provide?", answer: "We provide stage lighting, uplighting, wash lighting, moving heads, follow spots, architectural lighting, LED festoon, and custom mood lighting. Our inventory covers everything from intimate corporate dinners to large outdoor festival stages." },
      { question: "Can you light outdoor events and festivals?", answer: "Absolutely. We have weatherproof fixtures and extensive experience lighting outdoor stages, festival grounds, and open-air venues across Ireland. All our outdoor setups include appropriate power distribution and safety measures." },
      { question: "Do you provide a lighting designer for my event?", answer: "Yes — operated lighting hire includes an experienced lighting technician who will program and operate the rig throughout your event. Lighting can also be delivered and collected without a technician. For larger productions, we provide a dedicated lighting designer who works with you on the creative vision." },
      { question: "How does lighting design affect the audience experience?", answer: "Lighting sets the mood, directs attention, and creates atmosphere. Good lighting design can transform a plain venue into an immersive experience, improve video and photography quality, and keep audiences engaged throughout the event." },
      { question: "How early do you need to set up stage lighting?", answer: "Typically 4-8 hours before the event for a standard corporate or conference setup. Festival stages and complex productions may require a full day. We always coordinate load-in schedules with your venue and other suppliers." },
      { question: "Can you match lighting to our brand colours?", answer: "Yes — LED fixtures can be programmed to any colour. We regularly match lighting to corporate brand guidelines, event themes, and sponsor requirements. Just share your brand colours, and we will programme them into the rig." },
    ],
    service: { name: "Event Lighting Design & Hire", description: "Professional event lighting design and hire in Ireland. Stage lighting, uplighting, moving heads, and custom mood lighting for conferences, concerts and corporate events.", serviceType: "Event Lighting Hire", url: "https://eventsound.ie/services/lighting-design" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Lighting Design", url: "https://eventsound.ie/services/lighting-design" },
    ],
  },

  '/services/event-production': {
    faqs: [
      { question: "What does event production management include?", answer: "We handle all technical aspects of your event — AV equipment sourcing, stage and set design, crew coordination, supplier management, technical rehearsals, and on-site production management. Think of us as your technical production partner from planning through to breakdown." },
      { question: "How far in advance should I engage a production company?", answer: "For large events like festivals or multi-day conferences, 3-6 months is ideal. Corporate events and awards nights typically need 6-8 weeks. We can work to tighter timelines but earlier engagement means better planning and availability." },
      { question: "Do you manage other suppliers on my behalf?", answer: "Yes — we coordinate with staging companies, power suppliers, venues, caterers, and any other technical suppliers involved in your event. Having one production company manage all technical elements ensures everything works together seamlessly." },
      { question: "Can you produce events anywhere in Ireland?", answer: "Yes, we produce events nationwide. While we are based in Drogheda, Co. Louth, we regularly deliver events across all 32 counties and have strong relationships with venues throughout Ireland." },
      { question: "What size events do you handle?", answer: "Everything from boardroom presentations for 20 people to outdoor festivals for 10,000+. We scale our crew and equipment to match your event. Recent projects include the Swords Castle Summer Concerts (8,000+ per night) and intimate corporate conferences." },
      { question: "What happens if equipment fails during my event?", answer: "We carry backup equipment on-site for all critical systems and our technicians are trained to handle any technical issues immediately. With more than 35 years of event production experience, we have built redundancy into every setup to ensure your event runs smoothly." },
    ],
    service: { name: "Event Production Services", description: "End-to-end event production management in Ireland. AV coordination, stage design, crew management, and on-site production for conferences, concerts and corporate events.", serviceType: "Event Production Management", url: "https://eventsound.ie/services/event-production" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Event Production", url: "https://eventsound.ie/services/event-production" },
    ],
  },

  '/services/staging-pipe-drape': {
    faqs: [
      { question: "What stage sizes are available for hire?", answer: "We offer modular staging from small 3m x 2m presentation platforms up to large 12m x 10m concert stages. The modular system means we can build to any custom size and shape to suit your venue and event requirements." },
      { question: "Can staging be used on uneven ground outdoors?", answer: "Yes — our staging systems have adjustable legs that compensate for uneven ground. We regularly set up outdoor stages on grass, gravel, and sloped sites. All outdoor staging includes safety rails and weatherproof decking." },
      { question: "What is pipe and drape used for?", answer: "Pipe and drape creates instant room divisions, backdrops, entrance features, and venue dressing. It is commonly used to transform blank venues, hide unsightly areas, create backstage spaces, and add visual impact to corporate events and exhibitions." },
      { question: "How long does stage setup take?", answer: "A standard 6m x 4m indoor stage takes approximately 2-3 hours. Larger outdoor stages with roofing and safety barriers may require a full day. We always coordinate setup times with your venue and event schedule." },
      { question: "Do you provide safety barriers and crowd management equipment?", answer: "Yes — we supply front-of-stage barriers, crowd control barriers, cable ramps, and safety rails as part of our staging packages. All installations comply with Irish health and safety regulations." },
      { question: "Can pipe and drape match our event branding?", answer: "Yes — drape is available in a range of colours including black, white, and grey. We can also accommodate custom colours for branded events and add lighting to the drape for additional visual impact." },
    ],
    service: { name: "Stage Hire & Pipe and Drape", description: "Modular stage hire and pipe and drape solutions across Ireland. Indoor and outdoor staging for conferences, concerts and corporate events.", serviceType: "Stage Hire", url: "https://eventsound.ie/services/staging-pipe-drape" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Staging & Pipe Drape", url: "https://eventsound.ie/services/staging-pipe-drape" },
    ],
  },

  '/services/video-production': {
    faqs: [
      { question: "What video production services do you offer for events?", answer: "We provide multi-camera live filming, live streaming, IMAG (image magnification) for large audiences, post-event highlight videos, speaker recording, and live vision mixing. All services include professional camera operators and equipment." },
      { question: "Can you live stream our event?", answer: "Yes — we provide full live streaming to any platform including YouTube, Vimeo, Teams, Zoom, and custom RTMP destinations. Our streaming packages include encoding hardware, graphics overlays, and a dedicated streaming technician." },
      { question: "What is IMAG and when do I need it?", answer: "IMAG stands for Image Magnification — projecting live camera feeds onto large screens so audiences can see speakers and performers close-up. It is essential for any event with 200+ attendees where not everyone has a clear sightline to the stage." },
      { question: "How many cameras do you typically use?", answer: "Most corporate events use 2-3 cameras. Large concerts and conferences may use 4-6 cameras plus robotic PTZ cameras. We recommend a camera plan based on your event layout, content, and budget." },
      { question: "Do you provide post-event video editing?", answer: "Yes — we offer full post-production including multi-camera editing, colour grading, graphics, and delivery in any format. Highlight reels are typically delivered within 5-10 working days after your event." },
      { question: "What internet connection do I need for live streaming?", answer: "We recommend a minimum 10Mbps dedicated upload speed for HD streaming. We carry bonded cellular units as backup and can provide satellite uplink for venues with poor connectivity." },
    ],
    service: { name: "Event Video Production", description: "Professional event video production in Ireland. Multi-camera filming, live streaming, IMAG, and post-event editing for conferences, concerts and corporate events.", serviceType: "Event Video Production", url: "https://eventsound.ie/services/video-production" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Video Production", url: "https://eventsound.ie/services/video-production" },
    ],
  },

  '/services/virtual-events': {
    faqs: [
      { question: "What is a hybrid event?", answer: "A hybrid event combines a live in-person audience with a remote online audience. We provide the AV production, cameras, streaming, and platform integration to ensure both audiences have an engaging, professional experience." },
      { question: "Which virtual event platforms do you support?", answer: "We work with all major platforms including Zoom, Microsoft Teams, Hopin, Webex, YouTube Live, Vimeo, and custom RTMP solutions. We can also recommend the best platform for your specific event requirements and audience size." },
      { question: "Can virtual attendees interact with the live event?", answer: "Yes — we set up live Q&A, polling, chat moderation, and remote speaker integration so virtual attendees can participate fully. We have produced events where remote panellists appear on the main stage LED screens alongside in-person speakers." },
      { question: "What equipment is needed at the venue for a hybrid event?", answer: "At minimum: cameras, microphones, an encoding system, and a reliable internet connection. For a professional production, we add LED screens for remote speaker display, graphics overlays, and a dedicated streaming operator." },
      { question: "How reliable is live streaming for important events?", answer: "Very reliable with proper planning. We use broadcast-grade encoders, redundant internet connections (wired + bonded cellular), and monitoring throughout. With more than 35 years of production experience, we have built robust failover systems for mission-critical streams." },
      { question: "Do you provide a studio for virtual events?", answer: "We can transform any suitable space into a professional virtual studio with branded backdrops, lighting, cameras, and teleprompters. We also work with dedicated studio venues in Dublin if you need a purpose-built environment." },
    ],
    service: { name: "Virtual & Hybrid Event Production", description: "Professional virtual and hybrid event production in Ireland. Live streaming, remote speaker integration, and platform management for conferences and corporate events.", serviceType: "Virtual Event Production", url: "https://eventsound.ie/services/virtual-events" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Virtual Events", url: "https://eventsound.ie/services/virtual-events" },
    ],
  },

  '/services/av-production': {
    faqs: [
      { question: "What does AV production include?", answer: "AV production covers all audio and visual technical elements for your event — PA systems, microphones, mixing desks, projection, LED screens, playback systems, and technical crew. We provide everything needed to ensure your event sounds and looks professional." },
      { question: "What size PA system do I need?", answer: "PA sizing depends on your venue and audience. A boardroom needs a small column speaker, a conference for 200 needs a medium line array, and an outdoor event for 2,000+ needs a large concert PA. We always recommend the right system based on a venue assessment." },
      { question: "Do you provide sound engineers?", answer: "Yes — operated AV hire includes experienced sound engineers who manage the audio throughout your event. For larger events, we provide separate FOH (front of house) and monitor engineers." },
      { question: "Can you handle presentations and playback?", answer: "Yes — we manage all presentation playback including PowerPoint, Keynote, video playback, and confidence monitors for speakers. We test all presentations before the event starts to avoid any issues during your programme." },
      { question: "What happens during a site visit?", answer: "We assess the venue layout, power availability, rigging points, load-in access, and acoustics. This ensures we specify the right equipment and plan the setup efficiently. Site visits are free for all confirmed bookings." },
      { question: "Do you carry backup equipment?", answer: "Yes — we carry backup for all critical equipment including spare microphones, cables, laptops, and switching systems. Our technicians are trained to swap faulty equipment within minutes so your event is never disrupted." },
    ],
    service: { name: "AV Hire", description: "Professional AV hire in Ireland. PA systems, microphones, mixing, projection, and full technical crew for conferences, concerts and corporate events.", serviceType: "AV Equipment Hire", url: "https://eventsound.ie/services/av-production" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "AV Hire", url: "https://eventsound.ie/services/av-production" },
    ],
  },

  '/services/sound-hire': {
    faqs: [
      { question: "What size PA system do I need for my event?", answer: "The right PA depends on the room, audience size and programme. Speech-only conferences need even coverage and clear vocal reproduction. Bands and outdoor events need more headroom, low-frequency coverage and stage monitoring. We size the system from your venue and running order rather than quoting a generic speaker package." },
      { question: "Do you provide a sound engineer with the equipment?", answer: "Yes. Operated sound hire includes setup, system tuning, soundcheck and an experienced engineer for the event. Larger live shows can also include a separate monitor engineer. The quotation states the equipment, crew and working hours clearly." },
      { question: "Can you provide wireless microphones for conferences?", answer: "Yes. We supply handheld, lapel and headset wireless microphones for keynote speakers, panels and audience questions. We coordinate frequencies, prepare spare units and manage microphone changes throughout the programme." },
      { question: "Can you provide sound and monitors for a live band?", answer: "Yes. We provide front-of-house PA, digital mixing, microphones, DI boxes and stage monitors for bands and live performers. Send the technical rider where available. If there is no rider, tell us the lineup and instruments and we will build the input and monitor plan." },
      { question: "Do you provide sound hire for outdoor events?", answer: "Yes. Outdoor sound requires coverage planning, suitable power, weather protection and enough capacity for the audience area. We provide systems for council events, concerts, festivals and public gatherings, including delay speakers where the site needs them." },
      { question: "What information do you need to quote sound hire?", answer: "Send the venue, audience size, event timings, room or site layout, performer or presenter details and any technical riders. For live music, include the band lineup and monitor requirements. This lets us recommend a complete package without pricing equipment you do not need." },
    ],
    service: { name: "Sound Hire and PA System Hire", description: "Operated sound and PA system hire for conferences, corporate events, live bands and outdoor events in Dublin and across Ireland.", serviceType: "Sound and PA System Hire", url: "https://eventsound.ie/services/sound-hire/" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services/" },
      { name: "Sound Hire", url: "https://eventsound.ie/services/sound-hire/" },
    ],
  },

  '/services/conference-av-hire': {
    faqs: [
      { question: "What AV equipment do I need for a corporate conference?", answer: "A standard conference setup includes a PA system with wireless microphones, an LED screen or projector for presentations, confidence monitors for speakers, stage lighting, and a dedicated technician. For larger events, add IMAG cameras, breakout room audio, and hybrid streaming." },
      { question: "Can you provide conference sound and lighting as one package?", answer: "Yes. We plan conference sound, stage and camera lighting, presentation screens and technical crew as one system. This keeps the equipment, setup schedule and show operation under one production plan." },
      { question: "Do you provide AV for multi-room conferences?", answer: "Yes. We regularly set up AV across multiple rooms for conferences with breakout sessions, plenary halls, and networking areas. Each room gets its own PA, display, and technician, with centralised content management." },
      { question: "Can you live stream my conference?", answer: "Yes. We provide full hybrid event production including multi-camera switching, branded stream graphics, and audience interaction tools. We stream to platforms including Zoom, Teams, YouTube, Vimeo, and custom platforms." },
      { question: "How far in advance should I book conference AV?", answer: "For large conferences with 200 or more delegates, we recommend four to six weeks minimum. Smaller meetings can often be turned around in one to two weeks, but earlier is always better — especially during peak conference season from September to November." },
      { question: "How much does conference AV hire cost?", answer: "Conference AV pricing depends on the number of rooms, event duration, equipment, rehearsal time and crew. Send the venue, delegate numbers and running order and we will return an itemised recommendation rather than a generic equipment list." },
      { question: "Should I use the venue's in-house AV or bring in my own supplier?", answer: "Ask the venue early whether outside suppliers are allowed, and about access times, power and rigging. Either way, you can talk to us before deciding. We hire full conference AV and our quotes are all-inclusive: equipment, delivery, installation, on-site operation and breakdown, with no hidden fees. Site visits are free for confirmed bookings." },
      { question: "Can you work with the venue's existing sound and lighting?", answer: "Yes. We regularly integrate with house rigs in venues nationwide, so you can use what the venue already has and hire only what is missing. Tell us the venue and what is installed, and we will recommend the equipment to add around it." },
    ],
    service: { name: "Conference AV Hire and Production", description: "Conference AV hire and production across Ireland. Conference sound and lighting, LED screens, wireless microphones, streaming and technical crew for corporate events.", serviceType: "Conference AV Hire", url: "https://eventsound.ie/services/conference-av-hire/" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services/" },
      { name: "Conference AV Hire", url: "https://eventsound.ie/services/conference-av-hire/" },
    ],
  },

  '/services/led-screen-hire': {
    faqs: [
      { question: "What size LED screen do I need for my event?", answer: "For a boardroom or small meeting of up to 20 people, a 55-inch to 65-inch screen works well. For conference rooms with 50 to 100 delegates, we recommend 75-inch to 86-inch displays. For audiences over 100, consider multiple screens or our LED video wall service for maximum visibility. The ideal size depends on viewing distance, venue lighting, and content type — contact us and we'll recommend the best setup for your space." },
      { question: "Can I hire a single TV screen for a one-day event?", answer: "Yes. We offer screen hire for any duration from a single day to multi-week installations. Single-day corporate events, conferences, and product launches are our most common booking type. Every hire includes delivery, setup, and collection regardless of duration." },
      { question: "Do you provide stands and mounts for hired screens?", answer: "Every screen hire comes with a professional freestanding floor stand as standard. We also offer table-top stands for smaller displays and wall-mount brackets where the venue allows. All stands are height-adjustable and designed for event use — they're stable, look professional, and can be repositioned during the event if needed." },
      { question: "Can you set up video conferencing on a hired screen?", answer: "Yes. We regularly set up screens for hybrid events with Microsoft Teams, Zoom, and Google Meet. We can provide the screen, a conference camera, ceiling or table microphones, and a speaker system — everything needed for remote participants to see and hear the room clearly. This is popular for AGMs, board meetings, and corporate town halls with remote attendees." },
      { question: "What is the difference between an LED screen and an LED video wall?", answer: "An LED screen is a single display unit — like a large TV or monitor — typically ranging from 43 to 98 inches. An LED video wall is built from multiple modular LED panels tiled together to create a seamless display that can be any size, commonly from 7 to 100 square metres. LED screens are ideal for conferences, exhibitions, and meeting rooms. LED video walls are used for main stage visuals, concert backdrops, large conference keynotes, and outdoor events. We offer both — see our LED Video Wall Hire page for modular panel installations." },
      { question: "How much does LED screen hire cost in Ireland?", answer: "Every EventSound screen hire is quoted on an all-inclusive basis covering the screen, stand, cabling, delivery, setup, on-site support, and collection. Pricing depends on screen size, quantity, duration, and venue location. Contact us for a free, no-obligation quote — we'll recommend the best setup for your event and provide a clear breakdown with no hidden fees." },
    ],
    service: { name: "LED Screen & TV Hire", description: "Professional LED screen and TV hire for conferences, exhibitions, and corporate events across Ireland. Screens from 43 inches to 98 inches with delivery, setup, and on-site support included.", serviceType: "LED Screen Hire", url: "https://eventsound.ie/services/led-screen-hire" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "LED Screen Hire", url: "https://eventsound.ie/services/led-screen-hire" },
    ],
  },

  '/services/musical-theatre': {
    faqs: [
      { question: "What sound equipment do you provide for musicals?", answer: "We provide complete sound systems including wireless microphone rigs (Shure and Sennheiser), body-worn transmitters, headset and lavalier microphones, monitor speakers, front-of-house PA systems, and mixing desks. We carry enough wireless channels to cover large cast productions." },
      { question: "Can you provide lighting for a school or community musical?", answer: "Yes. We regularly supply lighting for school musicals, amateur dramatics, and community theatre productions across Ireland. We provide moving heads, wash lights, follow spots, and a lighting desk — or supplement your venue's existing rig." },
      { question: "Do you provide operators or is it dry hire only?", answer: "Operated hire includes experienced sound and lighting technicians as standard. Our operators attend your tech rehearsal, programme cues, and operate the desk for every performance. Dry hire, without a technician, is available for venues with their own crew." },
      { question: "How many wireless microphones can you provide?", answer: "We carry large-scale wireless systems supporting 30+ simultaneous channels, covering even the largest cast productions. Each performer gets their own body-worn transmitter with a headset microphone, plus spare units for every show." },
      { question: "Can you work with our existing venue equipment?", answer: "Absolutely. We regularly integrate with house rigs in theatres, community halls, and school auditoriums across Ireland. We do a site visit to assess what's installed, then bring additional equipment to fill any gaps." },
      { question: "How far in advance should we book for a musical production?", answer: "We recommend booking 6 to 8 weeks before your production opens. For peak season (October to December, panto season) and large-scale productions, booking 3 months ahead is advisable." },
    ],
    service: { name: "Musical & Theatre Production Hire", description: "Professional sound, lighting, and staging hire for musical and theatre productions across Ireland. Wireless microphones, stage lighting, LED backdrops, and experienced operators.", serviceType: "Theatre Production Hire", url: "https://eventsound.ie/services/musical-theatre" },
    breadcrumb: [
      { name: "Home", url: "https://eventsound.ie/" },
      { name: "Services", url: "https://eventsound.ie/services" },
      { name: "Musical & Theatre", url: "https://eventsound.ie/services/musical-theatre" },
    ],
  },
};

// ── Static intro copy per service route (crawlable body content) ─────────────
// Adapted from llms.txt / on-page copy. Rendered into the static shell so
// non-JS crawlers (Googlebot first pass, GPTBot, ClaudeBot, PerplexityBot)
// see real body content. React replaces this on hydration.
const SERVICE_PAGE_INTROS = {
  '/services/led-video-walls': [
    "EventSound provides modular LED video wall hire for conferences, concerts, festivals, corporate events, and outdoor screenings across Ireland. Whether you search for video wall hire, video wall rental or LED screen hire, it's the same modular panel system — we stock Absen and Unilumin LED panels with screen sizes from 7m² for conference presentations to 100m²+ for large-scale outdoor stages.",
    "Indoor LED walls are the standard for corporate conferences, awards nights, AGMs, product launches, and exhibitions where ambient light or room layout make projection impractical. Outdoor LED walls are weather-rated with high-brightness output visible in direct sunlight. Operated video wall hire includes delivery, installation, content management, a dedicated on-site operator, and full breakdown. Panels can also be hired dry, without an operator.",
  ],
  '/services/led-screen-hire': [
    "Individual LED screen and TV monitor hire for corporate events, conferences, exhibitions, and trade shows across Ireland. Screens from 43 inches to 98 inches on freestanding floor stands, table mounts, or wall-mount brackets — ideal for boardroom presentations, breakout rooms, registration areas, sponsor branding, and digital signage.",
    "Every screen hire includes delivery, setup, and collection, and we regularly configure screens for hybrid meetings with Microsoft Teams, Zoom, and Google Meet. For larger modular LED panel installations, see our LED Video Wall Hire service.",
  ],
  '/services/staging-pipe-drape': [
    "Professional staging, pipe and drape, star cloth, and scenic elements for events across Ireland. Indoor and outdoor modular stages for conferences, award ceremonies, corporate events, school events, concerts, and festivals — from small presentation platforms to large outdoor performance stages.",
    "All staging includes safe installation by experienced crew, with skirting, steps, and handrails where required. Pipe and drape systems create room divisions, backdrops, and scenic masking, while star cloth and LED curtain backdrops add impact to award ceremonies and gala dinners.",
  ],
  '/services/event-production': [
    "Full technical event production management for conferences, award ceremonies, product launches, gala dinners, corporate events, and live shows across Ireland. EventSound manages all AV elements — sound, lighting, video, staging, and live streaming — as a single coordinated production.",
    "Services include pre-production planning, venue technical surveys, equipment specification, show calling, and on-site technical direction. We work alongside event managers, agencies, and in-house teams, with clients including Fingal County Council and Local Enterprise Office Louth, and events including PRISM, Local Enterprise Week, and the Swords Castle Summer Concerts.",
  ],
  '/services/av-production': [
    "Professional audio visual equipment hire for conferences, meetings, seminars, and corporate events in Dublin and across Ireland. Complete AV packages include PA systems, microphones, mixing desks, screens, stage monitors, and experienced technical crew.",
    "All equipment is professional-grade and maintained to broadcast standards. Operated AV hire includes delivery, setup, testing, operation, and breakdown — available as individual equipment hire or full-service AV production with a dedicated crew.",
  ],
  '/services/sound-hire': [
    "Professional sound hire and PA system hire for conferences, corporate events, concerts, festivals and public events in Dublin and across Ireland. Packages include speakers, digital mixing, wireless microphones, stage monitors and an experienced sound engineer.",
    "Every system is specified for the venue, audience and programme. Conference sound focuses on clear speech and microphone management, while live band and outdoor packages include the inputs, monitoring, audience coverage, power planning and soundcheck the event requires.",
  ],
  '/services/lighting-design': [
    "Event lighting hire and design for conferences, award ceremonies, gala dinners, concerts, festivals, and corporate events across Ireland. Our inventory includes intelligent moving-head fixtures, LED uplighting, architectural lighting, gobo projection, pin spots, and stage wash lighting.",
    "Lighting design is tailored to each event — from subtle corporate ambience to full concert-grade show lighting — and operated lighting hire includes programming, setup, and operation by experienced lighting technicians.",
  ],
  '/services/video-production': [
    "Event video production, multi-camera filming, and live streaming for conferences, concerts, and corporate events across Ireland. We provide IMAG (image magnification) for large audiences, speaker recording, live vision mixing, and post-event highlight videos.",
    "Streaming packages cover YouTube, Vimeo, Teams, Zoom, and custom platforms, with professional encoding and redundant connectivity for reliable broadcasts. Post-production includes multi-camera editing, colour grading, and graphics.",
  ],
  '/services/virtual-events': [
    "End-to-end hybrid and virtual event production combining in-person AV with professional live streaming. Designed for conferences, AGMs, town halls, and corporate events where part of the audience attends remotely.",
    "We handle multi-camera streaming, remote speaker integration, audience Q&A and polling, and multi-platform delivery — so both in-room and online audiences get a polished, engaging experience.",
  ],
  '/services/conference-av-hire': [
    "Conference AV hire and technical production for corporate conferences, seminars, AGMs and awards across Ireland. One experienced team plans the sound, screens, presentation systems, stage lighting and crew around the venue and running order.",
    "Choose a single-room package, multi-room conference equipment hire or full conference production with LED, sound, lighting, cameras, recording and streaming. Operated conference packages include experienced on-site technicians.",
  ],
  '/services/musical-theatre': [
    "Professional sound, lighting, staging, and LED video wall hire for musicals, drama, and theatre productions across Ireland. We supply wireless microphone rigs supporting 30+ simultaneous channels, front-of-house PA, monitors, stage lighting, and experienced operators.",
    "Our technicians attend your tech rehearsal, programme cues, and operate every performance. We regularly work with schools, musical societies, and community theatre groups, and integrate with existing house rigs in venues nationwide.",
  ],
};

// Internal links to supporting articles that are already published. The list
// for each page is read from src/content/relatedGuides.json, the same file the
// React pages use, so the first-pass static HTML never links to a draft or
// future-scheduled article and never drifts from the live page.
const RELATED_GUIDES = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'content', 'relatedGuides.json'), 'utf-8')
);

const CITY_LINK_GROUPS = {
  '/services/led-video-walls': {
    heading: 'Find LED wall hire near you',
    label: (city) => `LED wall hire in ${city}`,
    base: '/services/led-walls/',
  },
  '/services/conference-av-hire': {
    heading: 'Conference AV by city',
    label: (city) => `Conference AV hire in ${city}`,
    base: '/services/conference-av/',
  },
};
const CITY_LINK_CITIES = ['Dublin', 'Cork', 'Galway', 'Belfast', 'Limerick', 'Athlone'];

function buildServicePageGuides(routePath) {
  const parts = [];
  const slugs = RELATED_GUIDES.byRoute[routePath] || [];
  if (slugs.length) {
    parts.push(
      `<section aria-labelledby="guide-heading"><h2 id="guide-heading">Guides</h2><ul>${slugs
        .map(slug => `<li><a href="/blog/${slug}/">${escapeHtml(RELATED_GUIDES.guides[slug])}</a></li>`)
        .join('')}</ul></section>`
    );
  }
  const cities = CITY_LINK_GROUPS[routePath];
  if (cities) {
    parts.push(
      `<section aria-labelledby="city-links-heading"><h2 id="city-links-heading">${cities.heading}</h2><ul>${CITY_LINK_CITIES
        .map(city => `<li><a href="${cities.base}${city.toLowerCase()}/">${cities.label(city)}</a></li>`)
        .join('')}</ul></section>`
    );
  }
  return parts.join('');
}

// ── Location pages: schema data + FAQ extraction from the page source ────────
// FAQs are extracted from each page component's `const faqs = [...]` array at
// build time, so the static shell always matches the visible React content.

const LOCATION_PAGES = {
  '/services/led-walls/dublin':    { file: 'src/pages/locations/DublinLedWalls.tsx',      city: 'Dublin',   type: 'led' },
  '/services/led-walls/cork':      { file: 'src/pages/locations/CorkLedWalls.tsx',        city: 'Cork',     type: 'led' },
  '/services/led-walls/galway':    { file: 'src/pages/locations/GalwayLedWalls.tsx',      city: 'Galway',   type: 'led' },
  '/services/led-walls/belfast':   { file: 'src/pages/locations/BelfastLedWalls.tsx',     city: 'Belfast',  type: 'led' },
  '/services/led-walls/limerick':  { file: 'src/pages/locations/LimerickLedWalls.tsx',    city: 'Limerick', type: 'led' },
  '/services/led-walls/athlone':   { file: 'src/pages/locations/AthaloneLedWalls.tsx',    city: 'Athlone',  type: 'led' },
  '/services/conference-av/dublin':   { file: 'src/pages/locations/DublinConferenceAV.tsx',   city: 'Dublin',   type: 'conf' },
  '/services/conference-av/cork':     { file: 'src/pages/locations/CorkConferenceAV.tsx',     city: 'Cork',     type: 'conf' },
  '/services/conference-av/galway':   { file: 'src/pages/locations/GalwayConferenceAV.tsx',   city: 'Galway',   type: 'conf' },
  '/services/conference-av/belfast':  { file: 'src/pages/locations/BelfastConferenceAV.tsx',  city: 'Belfast',  type: 'conf' },
  '/services/conference-av/limerick': { file: 'src/pages/locations/LimerickConferenceAV.tsx', city: 'Limerick', type: 'conf' },
  '/services/conference-av/athlone':  { file: 'src/pages/locations/AthaloneConferenceAV.tsx', city: 'Athlone',  type: 'conf' },
};

function locationServiceSchema(routePath, { city, type }) {
  const isLed = type === 'led';
  return buildServiceSchema({
    name: isLed ? `LED Video Wall Hire ${city}` : `Conference AV Hire ${city}`,
    description: isLed
      ? `LED video wall and screen hire in ${city} for conferences, exhibitions, and corporate events. Delivery, installation, and on-site operator included.`
      : `Conference AV hire in ${city} — PA systems, LED screens, microphones, lighting, and live streaming with full technical crew.`,
    serviceType: isLed ? 'LED Screen Rental' : 'Conference AV Hire',
    url: `https://eventsound.ie${routePath}/`,
  });
}

function locationBreadcrumb(routePath, { city, type }) {
  const isLed = type === 'led';
  return buildBreadcrumbSchema([
    { name: 'Home', url: 'https://eventsound.ie/' },
    { name: 'Services', url: 'https://eventsound.ie/services/' },
    isLed
      ? { name: 'LED Video Walls', url: 'https://eventsound.ie/services/led-video-walls/' }
      : { name: 'Conference AV Hire', url: 'https://eventsound.ie/services/conference-av-hire/' },
    { name: isLed ? `LED Walls ${city}` : `Conference AV ${city}`, url: `https://eventsound.ie${routePath}/` },
  ]);
}

/** Extract the `const faqs = [...]` array from a page component's source. */
function extractFaqsFromFile(relPath) {
  try {
    const src = fs.readFileSync(path.join(__dirname, '..', relPath), 'utf-8');
    const match = src.match(/const faqs(?:\s*:[^=]+)?\s*=\s*(\[[\s\S]*?\]);/);
    if (!match) return [];
    const arr = new Function(`return ${match[1]};`)();
    if (!Array.isArray(arr)) return [];
    return arr.filter(f => f && typeof f.question === 'string' && typeof f.answer === 'string');
  } catch {
    return [];
  }
}

// ── Static body shell for non-homepage routes ────────────────────────────────

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Set (or add) a <meta> tag's content. `value` must already be HTML-escaped.
function setMetaContent(html, attr, key, value) {
  const re = new RegExp(`(<meta\\s[^>]*?${attr}="${key}"[^>]*?\\scontent=")[^"]*"`);
  if (re.test(html)) return html.replace(re, (_m, head) => `${head}${value}"`);
  return html.replace('</head>', () => `  <meta ${attr}="${key}" content="${value}">\n</head>`);
}

const SHELL_HEADER = `<header class="sticky top-0 z-[100] border-b transition-all duration-300 border-transparent bg-background/60 backdrop-blur-sm">\
<div class="container flex h-16 items-center justify-between gap-6">\
<a href="/" class="font-serif text-xl font-semibold tracking-tight text-foreground">Event<span class="text-accent"> Sound</span></a>\
<nav class="hidden items-center gap-6 lg:flex" aria-label="Primary"></nav>\
<div class="flex items-center gap-3">\
<a href="/contact/" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3 hidden lg:inline-flex font-semibold shadow-gold">Get a Quote</a>\
</div>\
</div>\
</header>`;

const SHELL_NAP = `<p class="mt-12 text-sm text-muted-foreground">EventSound AV Services — Townrath, Drogheda, Co. Louth, Ireland. Phone <a href="tel:+353863520476">086 352 0476</a> · <a href="mailto:info@eventsound.ie">info@eventsound.ie</a>. Serving Dublin, Leinster, and nationwide.</p>`;

// Clean CMS tag arrays: some entries are one hyphen-joined string such as
// "LEDWALL-Audio-Lighting-Concert". Split, trim and de-duplicate them.
function cleanKeywords(tags) {
  if (!Array.isArray(tags) || !tags.length) return undefined;
  const words = tags.flatMap(t => String(t).split(/[-,|]/)).map(t => t.trim()).filter(Boolean);
  const unique = [...new Set(words.map(w => w.toLowerCase()))].map(l => words.find(w => w.toLowerCase() === l));
  return unique.length ? unique.join(', ') : undefined;
}

// Map a case study's "services used" labels to their service pages.
// Keep in sync with src/lib/serviceLinks.ts (used by the React page).
const SERVICE_LINK_RULES = [
  [/led\s*(video\s*)?wall|video wall/i, '/services/led-video-walls/', 'LED video wall hire'],
  [/led screen|tv screen|monitor/i, '/services/led-screen-hire/', 'LED screen hire'],
  [/light/i, '/services/lighting-design/', 'Event lighting'],
  [/stag|drape/i, '/services/staging-pipe-drape/', 'Stage hire'],
  [/sound|audio|\bpa\b/i, '/services/sound-hire/', 'Sound and PA hire'],
  [/conference/i, '/services/conference-av-hire/', 'Conference AV hire'],
  [/stream|hybrid|virtual/i, '/services/virtual-events/', 'Hybrid events and streaming'],
  [/video|camera|film/i, '/services/video-production/', 'Event video production'],
  [/theatre|musical/i, '/services/musical-theatre/', 'Theatre production hire'],
  [/production/i, '/services/event-production/', 'Event production'],
  [/\bav\b|audio.?visual/i, '/services/av-production/', 'AV hire'],
];
function serviceLinksFor(labels) {
  const seen = new Set();
  const out = [];
  for (const label of labels || []) {
    const rule = SERVICE_LINK_RULES.find(([re]) => re.test(label));
    if (rule && !seen.has(rule[1])) { seen.add(rule[1]); out.push({ href: rule[1], label: rule[2] }); }
  }
  return out;
}

function paragraphsToHtml(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p class="mt-4">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

// Crawlable site-wide link block. Non-JS crawlers (most AI crawlers) otherwise
// see only the logo and the "Get a Quote" link in the static shell.
const SHELL_FOOTER_LINKS = [
  ['Services', [
    ['/services/', 'All services'], ['/services/event-production/', 'Event production'],
    ['/services/av-production/', 'AV hire'], ['/services/sound-hire/', 'Sound and PA hire'],
    ['/services/led-video-walls/', 'LED video wall hire'], ['/services/led-screen-hire/', 'LED screen hire'],
    ['/services/conference-av-hire/', 'Conference AV hire'], ['/services/lighting-design/', 'Event lighting hire'],
    ['/services/staging-pipe-drape/', 'Stage hire'], ['/services/video-production/', 'Event video production'],
    ['/services/virtual-events/', 'Hybrid events and streaming'], ['/services/musical-theatre/', 'Theatre production hire'],
  ]],
  ['LED walls by city', [
    ['/services/led-walls/dublin/', 'Dublin'], ['/services/led-walls/cork/', 'Cork'], ['/services/led-walls/galway/', 'Galway'],
    ['/services/led-walls/belfast/', 'Belfast'], ['/services/led-walls/limerick/', 'Limerick'], ['/services/led-walls/athlone/', 'Athlone'],
  ]],
  ['Conference AV by city', [
    ['/services/conference-av/dublin/', 'Dublin'], ['/services/conference-av/cork/', 'Cork'], ['/services/conference-av/galway/', 'Galway'],
    ['/services/conference-av/belfast/', 'Belfast'], ['/services/conference-av/limerick/', 'Limerick'], ['/services/conference-av/athlone/', 'Athlone'],
  ]],
  ['Company', [
    ['/about/', 'About'], ['/case-studies/', 'Case studies'], ['/gallery/', 'Gallery'], ['/reviews/', 'Reviews'],
    ['/blog/', 'Blog'], ['/faq/', 'FAQ'], ['/health-and-safety/', 'Health and safety'], ['/contact/', 'Contact and quotes'],
  ]],
];
const SHELL_FOOTER = `<footer class="border-t border-border/50 mt-16"><div class="container py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">${SHELL_FOOTER_LINKS
  .map(([heading, links]) => `<nav aria-label="${heading}"><p class="font-semibold mb-3">${heading}</p><ul class="space-y-2 text-sm text-muted-foreground">${links
    .map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></nav>`)
  .join('')}</div></footer>`;

/**
 * Build the crawlable static body shell for a route.
 * React's createRoot().render() replaces this synchronously on mount.
 */
function buildBodyShell({ h1, breadcrumb, intros, faqs, bodyHtml = '', ctaHref = '/contact/' }) {
  const crumbHtml = breadcrumb && breadcrumb.length
    ? `<nav aria-label="Breadcrumb" class="text-sm text-muted-foreground mb-6">${breadcrumb
        .map((c, i) => (i === breadcrumb.length - 1
          ? `<span>${escapeHtml(c.name)}</span>`
          : `<a href="${new URL(c.url, 'https://eventsound.ie').pathname.replace(/\/?$/, '/')}" class="hover:text-foreground">${escapeHtml(c.name)}</a> <span aria-hidden="true">/</span> `))
        .join('')}</nav>`
    : '';

  const introHtml = (intros || [])
    .map(p => `<p class="mt-6 text-lg text-muted-foreground max-w-3xl leading-relaxed">${escapeHtml(p)}</p>`)
    .join('');

  const faqHtml = faqs && faqs.length
    ? `<section class="mt-16" aria-labelledby="faq-heading">\
<h2 id="faq-heading" class="text-2xl md:text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>\
${faqs.map(f => `<h3 class="mt-8 text-lg font-semibold">${escapeHtml(f.question)}</h3><p class="mt-2 text-muted-foreground leading-relaxed">${escapeHtml(f.answer)}</p>`).join('')}\
</section>`
    : '';

  return `<div class="min-h-screen bg-background text-foreground">\
${SHELL_HEADER}\
<main id="main-content"><div class="container py-16 md:py-24">\
${crumbHtml}\
<h1 class="text-3xl md:text-5xl font-bold tracking-tight max-w-3xl leading-tight">${escapeHtml(h1)}</h1>\
${introHtml}\
${bodyHtml ? `<div class="mt-8 max-w-3xl leading-relaxed">${bodyHtml}</div>` : ''}\
<div class="mt-8"><a href="${ctaHref}" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8">Get a Quote</a></div>\
${faqHtml}\
${SHELL_NAP}\
</div></main>\
${SHELL_FOOTER}\
</div>`;
}

const FAQ_PAGE_QUESTIONS = [
  { question: "What areas do you serve?", answer: "We're based in Drogheda, Co. Louth, and serve clients nationwide. We regularly work at venues throughout Ireland." },
  { question: "How far in advance should I book?", answer: "We recommend booking as early as possible, especially for peak season (September-December). However, we can often accommodate last-minute requests depending on availability." },
  { question: "Do you provide setup and breakdown?", answer: "Yes. Operated hire includes professional setup, operation during your event, and breakdown by our crew. Equipment can also be hired without a technician, delivered and collected." },
  { question: "What size events do you cater for?", answer: "We handle events of all sizes, from intimate corporate meetings to large-scale conferences and concerts with thousands of attendees." },
  { question: "Do you offer site visits before the event?", answer: "Yes, we recommend site visits for larger events to ensure optimal equipment placement and technical planning." },
  { question: "What payment terms do you offer?", answer: "We typically require a deposit to secure your booking, with the balance due before or on the day of your event. We can discuss payment plans for larger productions." },
  { question: "Can you work with indoor and outdoor events?", answer: "Yes, we have experience with both indoor and outdoor events. We can provide weather-protected solutions for outdoor venues." },
  { question: "Do you provide technical operators?", answer: "Yes, all our AV equipment can be hired with experienced technical operators who manage everything from setup to operation." },
  { question: "What brands of equipment do you use?", answer: "We use industry-leading brands including L-Acoustics sound systems, Unilumin LED walls, and Chamsys lighting control." },
  { question: "Do you offer wireless microphones?", answer: "Yes, we provide professional wireless microphone systems including handheld, lapel, and headset options." },
  { question: "Can you provide LED video walls?", answer: "Yes, we offer high-resolution LED video walls in various sizes and configurations for corporate events, conferences, and live shows." },
  { question: "Do you have insurance and certifications?", answer: "Yes, we maintain full public liability insurance and our staging is TUV-certified. Our team is trained in safe equipment operation and rigging." },
];

/** Build all JSON-LD schemas for a given route path. Returns array of schema objects. */
// Published gallery photos, fetched once per build (see getGalleryPhotos).
let GALLERY_PHOTOS = [];

// schema.org ImageGallery for /gallery/. Mirrors galleryJsonLd() in
// src/lib/galleryBulk.ts; keep the two in step.
function buildGallerySchema(photos) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: "EventSound AV Services event photo gallery",
    url: "https://eventsound.ie/gallery/",
    image: photos.map(photo => ({
      "@type": "ImageObject",
      contentUrl: photo.image_url,
      name: photo.title,
      ...(photo.alt_text ? { description: photo.alt_text } : {}),
      ...(photo.caption ? { caption: photo.caption } : {}),
      ...(photo.width && photo.height ? { width: photo.width, height: photo.height } : {}),
      ...(photo.taken_on ? { dateCreated: photo.taken_on } : {}),
      ...(photo.location ? { contentLocation: { "@type": "Place", name: photo.location } } : {}),
      creator: { "@type": "Organization", name: "EventSound AV Services" },
      creditText: "EventSound AV Services",
      copyrightNotice: "EventSound AV Services",
    })),
  };
}

function getSchemasForRoute(routePath, caseStudyData) {
  if (routePath === '/gallery' && GALLERY_PHOTOS.length) {
    return [buildGallerySchema(GALLERY_PHOTOS)];
  }

  // Service pages: Service + Breadcrumb + FAQPage, all injected at build time
  // so non-JS crawlers see them. React re-injects the same schema IDs on
  // hydration (useSeo removes by id first), so there is never duplication.
  const serviceData = SERVICE_PAGE_SCHEMAS[routePath];
  if (serviceData) {
    return [
      buildServiceSchema(serviceData.service),
      buildBreadcrumbSchema(serviceData.breadcrumb),
      ...(serviceData.faqs?.length ? [buildFAQSchema(serviceData.faqs)] : []),
    ];
  }

  // Location pages: Service + Breadcrumb + FAQPage (FAQs extracted from the
  // page component source so static and hydrated content always match).
  const locationData = LOCATION_PAGES[routePath];
  if (locationData) {
    const faqs = extractFaqsFromFile(locationData.file);
    return [
      locationServiceSchema(routePath, locationData),
      locationBreadcrumb(routePath, locationData),
      ...(faqs.length ? [buildFAQSchema(faqs)] : []),
    ];
  }

  // FAQ page: FAQPage schema at build time from the same question set.
  if (routePath === '/faq') {
    return [buildFAQSchema(FAQ_PAGE_QUESTIONS)];
  }

  // Case study detail pages: Article
  if (routePath.startsWith('/case-studies/') && routePath !== '/case-studies' && caseStudyData) {
    return [buildArticleSchema({
      headline: caseStudyData.title,
      description: caseStudyData.excerpt || caseStudyData.meta_description || '',
      image: caseStudyData.og_image_url || caseStudyData.featured_image_url || undefined,
      datePublished: caseStudyData.published_at || undefined,
      dateModified: caseStudyData.updated_at || undefined,
      mainEntityOfPage: `https://eventsound.ie${routePath}/`,
      author: { name: "EventSound AV Services", url: "https://eventsound.ie" },
      publisher: { name: "EventSound AV Services", logo: "https://eventsound.ie/Brand/logo_transparent.png" },
      keywords: cleanKeywords(caseStudyData.tags),
      articleSection: caseStudyData.category || undefined,
    })];
  }

  // Blog posts: Article + Breadcrumb, matching the IDs BlogPost.tsx re-injects
  // on hydration so there is never duplication.
  if (routePath.startsWith('/blog/') && routePath !== '/blog' && caseStudyData) {
    const post = caseStudyData;
    return [
      buildArticleSchema({
        headline: post.title,
        description: post.excerpt || post.meta_description || '',
        image: post.og_image_url || post.featured_image_url || 'https://eventsound.ie/Brand/logo_1920x1080.png',
        datePublished: post.published_at || undefined,
        dateModified: post.updated_at || undefined,
        mainEntityOfPage: `https://eventsound.ie/blog/${post.slug}/`,
        author: {
          name: post.author || 'EventSound',
          url: 'https://eventsound.ie',
          type: ['eventsound', 'eventsound av services'].includes((post.author || 'EventSound').trim().toLowerCase())
            ? 'Organization'
            : 'Person',
        },
        publisher: { name: 'EventSound AV Services', logo: 'https://eventsound.ie/Brand/logo_transparent.png' },
        keywords: post.tags ? post.tags.join(', ') : undefined,
        articleSection: post.category || undefined,
      }),
      buildBreadcrumbSchema([
        { name: 'Home', url: 'https://eventsound.ie/' },
        { name: 'Blog', url: 'https://eventsound.ie/blog/' },
        { name: post.title, url: `https://eventsound.ie/blog/${post.slug}/` },
      ]),
    ];
  }

  // No page-specific schemas for other routes
  return [];
}

// ── Static routes with their SEO metadata ───────────────────────────────────

const ROUTES = [
  { path: '/', title: 'EventSound | AV Hire & Event Production Ireland', description: 'Professional AV hire and event production across Ireland. Sound systems, LED video walls, conference AV, staging and lighting with an experienced technical crew.' },
  { path: '/about', title: 'About EventSound | 35+ Years of Event Production in Ireland', description: 'EventSound — over 35 years of event production experience in Ireland. Meet the team behind your LED walls, sound, lighting & staging. Based in Drogheda, Co. Louth.' },
  { path: '/services', title: 'Our Services | Sound, Lighting, Staging, LED & Video | EventSound', description: 'Everything EventSound supplies for events across Ireland: LED video walls, sound and PA, lighting, staging, conference AV, video and live streaming. Setup and operator included.' },
  { path: '/services/led-video-walls', title: 'LED Video Wall Hire Ireland | Indoor & Outdoor Screens', description: 'Indoor and outdoor LED video wall hire across Ireland and Dublin for conferences, corporate events, concerts and theatre. Installation and operator included.' },
  { path: '/services/lighting-design', title: 'Event Lighting Hire Dublin | Corporate & Stage Lighting', description: 'Event lighting design and hire for corporate events, conferences, stages and concerts in Dublin and across Ireland. Programming and operator included.' },
  { path: '/services/event-production', title: 'Event Production Company Ireland | Corporate & Live Events', description: 'Event production services for conferences, exhibitions, corporate events, festivals and live shows across Ireland. Sound, LED, lighting, staging and crew.' },
  { path: '/services/staging-pipe-drape', title: 'Stage Hire Ireland & Dublin | Indoor & Outdoor Stages', description: 'Indoor, outdoor and mobile stage hire across Ireland and Dublin. Modular stages, pipe and drape, delivery, installation and safety planning included.' },
  { path: '/services/video-production', title: 'Event Video Production Ireland | Multi-Camera & Streaming', description: 'Multi-camera event video production, IMAG, recording and live streaming for conferences, concerts and corporate events across Ireland. Crew included.' },
  { path: '/services/virtual-events', title: 'Hybrid Event Production Ireland | Live Streaming & Virtual Events | EventSound', description: 'Virtual & hybrid event production in Ireland. Professional live streaming, multi-camera switching, branded graphics & remote audience engagement. Full technical management.' },
  { path: '/services/av-production', title: 'AV Hire Dublin & Ireland | Sound, Screens & Crew', description: 'AV hire for conferences, corporate events and exhibitions in Dublin and across Ireland. Sound, screens, lighting, setup, operators and technical crew included.' },
  { path: '/services/sound-hire', title: 'Sound Hire Dublin | PA System Hire Ireland', description: 'Sound and PA system hire for conferences, corporate events, bands and outdoor events in Dublin and across Ireland. Equipment, setup and engineer included.' },
  { path: '/services/conference-av-hire', h1: 'Conference AV Hire and Production in Ireland', title: 'Conference AV Hire Ireland | Sound, Screens, Lighting & Crew', description: 'Conference AV hire and production across Ireland. Sound, wireless microphones, LED screens, lighting, streaming and experienced technical crew.' },
  { path: '/services/led-screen-hire', title: 'LED Screen Hire Ireland | TV Screen & Monitor Rental for Events | EventSound', description: 'Professional LED screen and TV hire for conferences, exhibitions, and corporate events across Ireland. Screen rental from 43" to 98". Delivery, setup, and on-site support included. Get a free quote.' },
  { path: '/services/musical-theatre', title: 'Theatre Production Hire Ireland | Sound, Lighting & LED', description: 'Sound, wireless microphones, lighting, staging and LED video wall hire for musicals, drama and theatre productions across Ireland, with experienced operators.' },
  { path: '/contact', title: 'Contact EventSound | Get a Quote for AV Hire Ireland', description: 'Contact EventSound for AV hire & event production in Ireland. Request a free quote for LED walls, PA systems, conference AV, lighting & staging. Response within 24 hours.' },
  { path: '/faq', title: 'FAQ | EventSound Event Production Ireland', description: 'Frequently asked questions about EventSound\'s AV hire & event production services. Pricing, equipment, coverage areas, booking process & more. Get answers.' },
  { path: '/gallery', title: 'Event Production Portfolio | EventSound Ireland', description: 'Photos from EventSound events across Ireland. LED video walls, stage lighting, PA systems & staging at conferences, concerts, festivals & corporate events.' },
  { path: '/reviews', title: 'Client Reviews | EventSound Event Production Ireland', description: 'What our clients say about EventSound. Read reviews from corporate clients, agencies & event organisers across Ireland. Trusted AV hire & event production.' },
  { path: '/health-and-safety', title: 'Health & Safety | EventSound Event Production Ireland', description: 'EventSound\'s commitment to health & safety. TUV-certified staging, European-manufactured equipment, full public liability insurance & trained technical crew.' },
  { path: '/case-studies', title: 'Case Studies | EventSound Event Production Ireland', description: 'EventSound case studies — real events, real results. See our LED wall, conference AV, staging & lighting work at venues across Ireland. View our portfolio.' },
  // Location pages — LED Walls
  { path: '/services/led-walls/dublin', title: 'LED Wall Hire Dublin | LED Screen Rental for Events | EventSound', description: 'LED video wall hire in Dublin. Unilumin & Absen panels for conferences, awards, exhibitions & corporate events. CCD, Croke Park & Dublin venues served. Get a quote.' },
  { path: '/services/led-walls/cork', title: 'LED Wall Hire Cork | LED Screen Rental for Events | EventSound', description: 'LED video wall hire in Cork. Indoor & outdoor LED screens for conferences, exhibitions & events across Cork city & county. Delivery & setup included. Get a quote.' },
  { path: '/services/led-walls/galway', title: 'LED Wall Hire Galway | LED Screen Rental for Events | EventSound', description: 'LED video wall hire in Galway. High-resolution LED screens for conferences, corporate events & festivals across the west of Ireland. Full setup & operator included.' },
  { path: '/services/led-walls/belfast', title: 'LED Wall Hire Belfast | LED Screen Rental Northern Ireland | EventSound', description: 'LED video wall hire in Belfast. Unilumin & Absen LED panels for conferences, exhibitions & corporate events across Northern Ireland. Delivery & setup included.' },
  { path: '/services/led-walls/limerick', title: 'LED Wall Hire Limerick | LED Screen Rental for Events | EventSound', description: 'LED video wall hire in Limerick. LED screens for conferences, corporate events & exhibitions across the mid-west. Indoor & outdoor. Full delivery & setup included.' },
  { path: '/services/led-walls/athlone', title: 'LED Wall Hire Athlone | LED Screen Rental Midlands Ireland | EventSound', description: 'LED video wall hire in Athlone. LED screens for conferences, corporate events & exhibitions in the midlands. Central Ireland location. Delivery & setup included.' },
  // Location pages — Conference AV
  { path: '/services/conference-av/dublin', title: 'Conference AV Services Dublin | EventSound', description: 'Conference AV hire in Dublin. PA systems, LED screens, confidence monitors, lighting & live streaming for corporate conferences & seminars. Quotes within 24 hours.' },
  { path: '/services/conference-av/cork', title: 'Conference AV Services Cork | EventSound', description: 'Conference AV hire in Cork. Sound, projection, LED screens & staging for corporate conferences, seminars & AGMs across Cork city & county. Get a free quote.' },
  { path: '/services/conference-av/galway', title: 'Conference AV Services Galway | EventSound', description: 'Conference AV hire in Galway. PA systems, LED screens & lighting for corporate conferences & events across the west of Ireland. Full technician support included.' },
  { path: '/services/conference-av/belfast', title: 'Conference AV Services Belfast | EventSound', description: 'Conference AV hire in Belfast. Sound, LED screens, confidence monitors & stage lighting for corporate conferences across Northern Ireland. Get a quote today.' },
  { path: '/services/conference-av/limerick', title: 'Conference AV Services Limerick | EventSound', description: 'Conference AV hire in Limerick. PA systems, projection, LED screens & staging for corporate conferences & seminars in the mid-west. Full setup & operator included.' },
  { path: '/services/conference-av/athlone', title: 'Conference AV Services Athlone | AV Hire Midlands Ireland | EventSound', description: 'Conference AV hire in Athlone. Sound, screens & lighting for corporate conferences & events in the midlands. Central Ireland. Delivery & technician included.' },
  { path: '/blog', title: 'Event Production Blog | EventSound Ireland', description: 'Practical advice on AV production, LED video walls, lighting, staging and live events from EventSound.' },
];

// ── Fetch case studies from Supabase (expanded for Article schema) ───────────

async function getCaseStudies() {
  try {
    const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
    const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.log('No Supabase credentials — skipping case study prerender');
      return [];
    }

    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/case_studies?select=slug,meta_title,meta_description,title,excerpt,body_content,featured_image_url,featured_image_alt,og_image_url,published_at,updated_at,tags,category,services_used,location,client_name,event_date&is_published=eq.true&noindex=eq.false`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );

    if (!res.ok) {
      console.log('Failed to fetch case studies:', res.status);
      return [];
    }

    const data = await res.json();
    return data.map(cs => ({
      path: `/case-studies/${cs.slug}`,
      title: cs.meta_title || `${cs.title} | EventSound Case Study`,
      description: cs.meta_description || cs.excerpt || 'EventSound event production case study',
      // Extra fields for Article schema
      _raw: cs,
    }));
  } catch (err) {
    console.log('Error fetching case studies:', err.message);
    return [];
  }
}

// ── Fetch published blog posts from Supabase ─────────────────────────────────
// content is included so the full article body ships in the static shell —
// non-JS crawlers read the whole post, not just a title.

async function getBlogPosts() {
  try {
    const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
    const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
    if (!SUPABASE_URL || !SUPABASE_KEY) return [];

    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/blog_posts?select=slug,meta_title,meta_description,title,excerpt,content,featured_image_url,og_image_url,published_at,updated_at,tags,category,author&status=eq.published&noindex=eq.false&published_at=lte.${encodeURIComponent(new Date().toISOString())}`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    if (!res.ok) {
      // 404 simply means the blog_posts table hasn't been created yet.
      if (res.status !== 404) console.log('Failed to fetch blog posts:', res.status);
      return [];
    }
    const data = await res.json();
    return data.map(post => ({
      path: `/blog/${post.slug}`,
      title: post.meta_title || `${post.title} | EventSound Blog`,
      description: post.meta_description || post.excerpt || 'EventSound event production article',
      _raw: post,
    }));
  } catch (err) {
    console.log('Error fetching blog posts:', err.message);
    return [];
  }
}

// ── Minimal markdown → HTML for blog static shells ───────────────────────────
// Mirrors the block types BlogContent.tsx renders: H2–H4, lists, quotes,
// tables, bold, links, images, paragraphs. Not a general markdown parser.

function mdInline(text) {
  let out = escapeHtml(text);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, href) =>
    /^(https?:\/\/|\/)/.test(href) ? `<a href="${href}">${label}</a>` : label);
  return out;
}

function mdToHtml(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    if (/^\{\{image:[0-9a-f-]+\}\}$/i.test(line)) continue; // managed images resolve at runtime

    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) { out.push(`<figure><img src="${img[2]}" alt="${escapeHtml(img[1])}" loading="lazy"></figure>`); continue; }

    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) { const l = heading[1].length; out.push(`<h${l}>${mdInline(heading[2])}</h${l}>`); continue; }

    if (line.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => mdInline(c.trim()));
      const header = parseRow(line);
      let cursor = i + 2; const rows = [];
      while (cursor < lines.length && lines[cursor].includes('|') && lines[cursor].trim()) { rows.push(parseRow(lines[cursor])); cursor += 1; }
      i = cursor - 1;
      out.push(`<table><thead><tr>${header.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim()); i += 1; }
      i -= 1;
      out.push(`<ul>${items.map(it => `<li>${mdInline(it)}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim()); i += 1; }
      i -= 1;
      out.push(`<ol>${items.map(it => `<li>${mdInline(it)}</li>`).join('')}</ol>`);
      continue;
    }
    if (line.startsWith('> ')) { out.push(`<blockquote>${mdInline(line.slice(2))}</blockquote>`); continue; }
    out.push(`<p>${mdInline(line)}</p>`);
  }
  return out.join('');
}

// ── Fetch published gallery photos for the ImageGallery schema ──────────────

async function getGalleryPhotos() {
  try {
    const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
    const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
    if (!SUPABASE_URL || !SUPABASE_KEY) return [];
    const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
    const base = `${SUPABASE_URL}/rest/v1/gallery_items?is_published=eq.true&order=sort_order.asc&limit=500&select=`;
    // The event columns arrive with the 2026-11-22 migration; fall back without them.
    let res = await fetch(`${base}title,image_url,alt_text,caption,location,taken_on,width,height`, { headers });
    if (!res.ok) res = await fetch(`${base}title,image_url,alt_text`, { headers });
    if (!res.ok) return [];
    const photos = await res.json();
    console.log(`  Gallery photos for schema: ${photos.length}`);
    return photos;
  } catch {
    return [];
  }
}

// ── Fetch first hero image URL from Supabase at build time ───────────────────

async function getHeroImage() {
  try {
    const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
    const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
    if (!SUPABASE_URL || !SUPABASE_KEY) return null;

    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
    };
    // Must match HeroSlideshow.tsx: first ACTIVE slide by sort_order — this is
    // the image the browser preloads, so build-time and runtime must agree.
    let res = await fetch(
      `${SUPABASE_URL}/rest/v1/library_images?select=image_url,alt_text,file_name&category=eq.portfolio&is_active=eq.true&order=sort_order.asc,created_at.asc&limit=1`,
      { headers }
    );
    if (!res.ok) {
      // Legacy ordering, for builds that run before the 2026-08-10 migration.
      res = await fetch(
        `${SUPABASE_URL}/rest/v1/library_images?select=image_url,alt_text,file_name&category=eq.portfolio&order=created_at.asc&limit=1`,
        { headers }
      );
    }
    if (!res.ok) return null;
    const data = await res.json();
    return data?.[0] || null;
  } catch {
    return null;
  }
}

// ── Static above-fold shell for the homepage ─────────────────────────────────
// Injected into <div id="root"> so the browser paints text before JS loads.
// React's createRoot().render() replaces this content synchronously on mount.
const HOMEPAGE_SHELL = `<div class="min-h-screen bg-background text-foreground">\
<header class="sticky top-0 z-[100] border-b transition-all duration-300 border-transparent bg-background/60 backdrop-blur-sm">\
<div class="container flex h-16 items-center justify-between gap-6">\
<a href="/" class="font-serif text-xl font-semibold tracking-tight text-foreground">Event<span class="text-accent"> Sound</span></a>\
<nav class="hidden items-center gap-6 lg:flex" aria-label="Primary"></nav>\
<div class="flex items-center gap-3">\
<a href="/contact/" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3 hidden lg:inline-flex font-semibold shadow-gold">Get a Quote</a>\
</div>\
</div>\
</header>\
<main id="main-content">\
<section class="relative min-h-[90vh] flex items-center overflow-hidden">\
<div class="absolute inset-0">\
<div class="absolute inset-0 bg-background/60"></div>\
</div>\
<div class="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-b from-transparent to-background z-[1] pointer-events-none"></div>\
<div class="container relative z-10 py-24 md:py-32 text-center">\
<p class="section-kicker mb-4">Professional Event Production — Ireland</p>\
<h1 class="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl leading-tight mx-auto">Audio Visual Hire &amp; Event Production Ireland</h1>\
<p class="mt-6 text-lg text-muted-foreground max-w-2xl leading-relaxed mx-auto">From corporate conferences and product launches to festivals and gala dinners, EventSound is your trusted event production partner across Ireland. Our services include LED video wall hire, professional sound system rental, intelligent stage lighting, custom staging, and live streaming — all installed and operated by our experienced technical crew. Based in Drogheda, Co. Louth, and serving clients nationwide, we work alongside event managers, agencies, and venues as a reliable production partner, handling events of every scale with proven equipment and transparent pricing.</p>\
<div class="mt-8 flex flex-wrap gap-4 justify-center">\
<a href="/contact/" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8">\
Get a Quote <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ml-2 h-4 w-4"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>\
</a>\
<a href="/services/" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-11 px-8">Our Services</a>\
</div>\
</div>\
</section>\
</main>\
</div>`;

// ── Per-route code preloads ─────────────────────────────────────────────────
// Every page is a lazy route, so its code lives in its own chunk. Reading
// Vite's manifest lets each prerendered page preload that chunk (and the
// chunks it imports) alongside the entry, instead of discovering it only
// after the entry script has run.
function loadRouteChunkInfo() {
  try {
    const manifestPath = path.join(DIST, '.vite', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    fs.rmSync(path.join(DIST, '.vite'), { recursive: true, force: true }); // build metadata, not for publishing
    const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'App.tsx'), 'utf-8');
    const componentToSource = {};
    for (const m of app.matchAll(/const (\w+) = lazy\(\(\) => import\("([^"]+)"\)\)/g)) {
      componentToSource[m[1]] = m[2].replace(/^@\//, 'src/').replace(/^\.\//, 'src/');
    }
    const routeToComponent = {};
    for (const m of app.matchAll(/<Route path="([^"]+)" element=\{<Suspense fallback=\{null\}><(\w+) \/>/g)) {
      routeToComponent[m[1]] = m[2];
    }
    return { manifest, componentToSource, routeToComponent };
  } catch (err) {
    console.log(`  (no per-route preloads: ${err.message.split('\n')[0]})`);
    return null;
  }
}

function routeChunkPreloads(routePath, info, html) {
  if (!info) return '';
  const pattern = routePath.startsWith('/blog/') ? '/blog/:slug'
    : routePath.startsWith('/case-studies/') ? '/case-studies/:slug'
    : routePath;
  const source = info.componentToSource[info.routeToComponent[pattern]];
  if (!source) return '';
  const entryKey = ['.tsx', '.ts', '/index.tsx'].map(ext => source + ext).find(key => info.manifest[key]);
  if (!entryKey) return '';
  const files = new Set();
  const visit = (key) => {
    const chunk = info.manifest[key];
    if (!chunk || files.has(chunk.file)) return;
    files.add(chunk.file);
    (chunk.imports || []).forEach(visit);
  };
  visit(entryKey);
  return [...files]
    .filter(file => file.endsWith('.js') && !html.includes(`/${file}"`))
    .map(file => `    <link rel="modulepreload" crossorigin href="/${file}">`)
    .join('\n');
}

// Inline loader for pages that ship a full snapshot. The page is already
// complete without JavaScript, so the app's code waits until the first-screen
// images have arrived (or 3 s, or the visitor's first interaction). On slow
// connections that gives the main image the bandwidth and the main thread.
function deferredBootScript(entry, chunks) {
  return `<script type="module">
      const entry = ${JSON.stringify(entry)};
      const chunks = ${JSON.stringify(chunks)};
      let started = false;
      const boot = () => {
        if (started) return;
        started = true;
        for (const href of chunks) {
          const link = document.createElement("link");
          link.rel = "modulepreload";
          link.crossOrigin = "";
          link.href = href;
          document.head.appendChild(link);
        }
        import(entry);
      };
      const pending = Array.from(document.querySelectorAll("#root img")).filter((img) => {
        const rect = img.getBoundingClientRect();
        return !img.complete && rect.width > 0 && rect.top < window.innerHeight && rect.bottom > 0;
      });
      let left = pending.length;
      if (left === 0) boot();
      for (const img of pending) {
        const done = () => { left -= 1; if (left <= 0) boot(); };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
      for (const name of ["pointerdown", "keydown", "touchstart", "scroll"]) {
        window.addEventListener(name, boot, { once: true, passive: true });
      }
      window.setTimeout(boot, 3000);
      // Remember a button tapped before the app is running; the app repeats
      // the tap on its own copy of that button once it takes over.
      document.addEventListener("click", (event) => {
        const button = event.target instanceof Element ? event.target.closest("[data-prerender] button") : null;
        if (button) window.__snapshotClick = button;
      }, true);
    </script>`;
}

// ── Main prerender ──────────────────────────────────────────────────────────

async function prerender() {
  console.log('Starting SEO pre-rendering (HTML injection)...');

  // Get case study routes, blog posts and hero image in parallel
  const [caseStudyRoutes, blogRoutes, heroData, galleryPhotos] = await Promise.all([
    getCaseStudies(),
    getBlogPosts(),
    getHeroImage(),
    getGalleryPhotos(),
  ]);
  GALLERY_PHOTOS = galleryPhotos;
  const allRoutes = [...ROUTES, ...caseStudyRoutes, ...blogRoutes];

  // A guide linked from a service page must be a published post, or the link
  // lands on an empty page. Only checked when the posts could be fetched.
  if (blogRoutes.length > 0) {
    const publishedPosts = new Set(blogRoutes.map(r => r.path));
    const missingGuides = Object.keys(RELATED_GUIDES.guides).filter(slug => !publishedPosts.has(`/blog/${slug}`));
    if (missingGuides.length > 0) {
      console.warn(`WARNING: src/content/relatedGuides.json links to posts that are not published: ${missingGuides.join(', ')}`);
    }
  }

  console.log(`Pre-rendering ${allRoutes.length} routes (${ROUTES.length} static + ${caseStudyRoutes.length} case studies + ${blogRoutes.length} blog posts)`);

  // Read the base index.html template
  let indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf-8');

  // Inject Supabase preconnect so the browser starts the connection early
  const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
  if (supabaseUrl) {
    indexHtml = indexHtml.replace(
      '</head>',
      `    <link rel="preconnect" href="${supabaseUrl}" crossorigin>\n  </head>`
    );
  }

  // Build hero image preload tag and <img> for the homepage shell.
  // If Supabase returned a hero image, use that; otherwise fall back to the
  // hashed local asset so the browser can start downloading at HTML parse time.
  let heroPreloadTag = '';
  let heroImgTag = '';

  if (heroData?.image_url) {
    const url = heroData.image_url;
    const alt = (heroData.alt_text || heroData.file_name || 'Event production').replace(/"/g, '&quot;');
    heroPreloadTag = `    <link rel="preload" as="image" fetchpriority="high" href="${url}">`;
    heroImgTag = `<img src="${url}" alt="${alt}" width="1920" height="1080" loading="eager" fetchpriority="high" decoding="sync" class="absolute inset-0 h-full w-full object-cover" style="opacity:1;transition:none">`;
    console.log(`  Hero image: ${url.slice(0, 80)}…`);
  } else {
    // Fallback: find the hashed local hero image in dist/assets
    const assetsDir = path.join(DIST, 'assets');
    const files = fs.readdirSync(assetsDir);
    const fallback = files.find(f => f.startsWith('hero-av-production') && /\.(jpg|webp)$/.test(f));
    if (fallback) {
      const fallbackUrl = `/assets/${fallback}`;
      heroPreloadTag = `    <link rel="preload" as="image" fetchpriority="high" href="${fallbackUrl}">`;
      heroImgTag = `<img src="${fallbackUrl}" alt="Event production" width="1920" height="1080" loading="eager" fetchpriority="high" decoding="sync" class="absolute inset-0 h-full w-full object-cover" style="opacity:1;transition:none">`;
      console.log(`  Hero image (fallback): ${fallbackUrl}`);
    }
  }

  const rootShells = new Map();
  const routeChunkInfo = loadRouteChunkInfo();

  for (const route of allRoutes) {
    const routePath = route.path === '/' ? '' : route.path;
    const dir = path.join(DIST, routePath);
    const filePath = route.path === '/' ? path.join(DIST, 'index.html') : path.join(dir, 'index.html');

    // Create directory if needed
    if (route.path !== '/') {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Inject SEO meta tags into the HTML
    let html = indexHtml;

    // Every value written into the head is HTML-escaped, so a quote or
    // ampersand in a title or description can never end an attribute early.
    const safeTitle = escapeHtml(route.title);
    const safeDescription = escapeHtml(route.description);

    // Add/replace <title> — Vite template has no <title> so we inject one
    if (/<title>[^<]*<\/title>/.test(html)) {
      html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${safeTitle}</title>`);
    } else {
      html = html.replace('<meta charset="UTF-8" />', () => `<meta charset="UTF-8" />\n    <title>${safeTitle}</title>`);
    }

    // Replace meta description
    html = setMetaContent(html, 'name', 'description', safeDescription);

    // Replace canonical URL
    const canonicalPath = route.path === '/' ? '/' : `${route.path.replace(/\/$/, '')}/`;
    const canonical = `https://eventsound.ie${canonicalPath}`;
    if (html.includes('rel="canonical"')) {
      html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*"/, () => `<link rel="canonical" href="${canonical}"`);
    } else {
      html = html.replace('</head>', `  <link rel="canonical" href="${canonical}">\n</head>`);
    }

    // Social tags, per page, matching what useSeo sets once JavaScript runs.
    // Blog posts and case studies are articles and use their own image when
    // the database row has one; every other page keeps the default image.
    const isArticle = (route.path.startsWith('/blog/') || route.path.startsWith('/case-studies/')) && Boolean(route._raw);
    const articleImage = isArticle ? (route._raw.og_image_url || route._raw.featured_image_url || '') : '';
    const socialTitle = isArticle ? escapeHtml(route._raw.meta_title || route._raw.title || route.title) : safeTitle;
    html = setMetaContent(html, 'property', 'og:title', socialTitle);
    html = setMetaContent(html, 'property', 'og:description', safeDescription);
    html = setMetaContent(html, 'property', 'og:url', canonical);
    html = setMetaContent(html, 'property', 'og:type', isArticle ? 'article' : 'website');
    html = setMetaContent(html, 'name', 'twitter:title', socialTitle);
    html = setMetaContent(html, 'name', 'twitter:description', safeDescription);
    if (articleImage) {
      html = setMetaContent(html, 'property', 'og:image', escapeHtml(articleImage));
      html = setMetaContent(html, 'name', 'twitter:image', escapeHtml(articleImage));
    }

    // Preload this page's own code chunk
    const chunkPreloads = routeChunkPreloads(route.path, routeChunkInfo, html);
    if (chunkPreloads) html = html.replace('</head>', () => `${chunkPreloads}\n  </head>`);

    // Inject page-specific JSON-LD schemas before </head>
    const schemas = getSchemasForRoute(route.path, route._raw);
    if (schemas.length > 0) {
      const schemaHtml = schemasToHtml(schemas, route.path);
      html = html.replace('</head>', () => `\n${schemaHtml}\n  </head>`);
    }

    // Inject static above-fold shell for the homepage so the browser can
    // paint text before JS loads (improves FCP from ~3.4s to near-instant).
    if (route.path === '/') {
      // Preload hero image in <head> so browser starts downloading at parse time
      if (heroPreloadTag) {
        html = html.replace('</head>', `${heroPreloadTag}\n  </head>`);
      }
      let shell = HOMEPAGE_SHELL;
      // Inject hero <img> into the shell's empty background div
      if (heroImgTag) {
        shell = shell.replace(
          '<div class="absolute inset-0"><div class="absolute inset-0 bg-background/60"></div></div>',
          `<div class="absolute inset-0">${heroImgTag}<div class="absolute inset-0 bg-background/60"></div></div>`
        );
      }
      shell = shell.replace(/<\/div>$/, `${SHELL_FOOTER}</div>`);
      html = html.replace('<div id="root"></div>', () => `<div id="root">${shell}</div>`);
      rootShells.set(route.path, { filePath, shell });
    } else {
      // For non-homepage routes, inject a full static body shell — H1, intro
      // copy, visible FAQs, breadcrumb, and NAP — so crawlers that don't
      // execute JavaScript (most AI crawlers, Googlebot's first pass) see
      // real page content. React replaces this synchronously on mount.
      const h1Text = route.h1 || route.title.split(' | ')[0];
      const serviceData = SERVICE_PAGE_SCHEMAS[route.path];
      const locationData = LOCATION_PAGES[route.path];

      let shellFaqs = [];
      let shellIntros = [route.description];
      let shellBreadcrumb = null;
      let shellBodyHtml = '';

      if (serviceData) {
        shellFaqs = serviceData.faqs || [];
        shellIntros = SERVICE_PAGE_INTROS[route.path] || [route.description];
        shellBreadcrumb = serviceData.breadcrumb;
        shellBodyHtml = buildServicePageGuides(route.path);
      } else if (locationData) {
        shellFaqs = extractFaqsFromFile(locationData.file);
        shellBreadcrumb = [
          { name: 'Home', url: '/' },
          { name: 'Services', url: '/services/' },
          { name: h1Text, url: `${route.path}/` },
        ];
      } else if (route.path === '/blog' || route.path === '/case-studies') {
        const items = route.path === '/blog' ? blogRoutes : caseStudyRoutes;
        shellBodyHtml = items.length
          ? `<ul class="space-y-6">${items.map(item => {
              const raw = item._raw || {};
              const summary = raw.excerpt || item.description || '';
              return `<li><h2 class="text-xl font-semibold"><a href="${item.path}/">${escapeHtml(raw.title || item.title)}</a></h2>${summary ? `<p class="mt-2 text-muted-foreground">${escapeHtml(summary)}</p>` : ''}</li>`;
            }).join('')}</ul>`
          : '';
      } else if (route.path === '/faq') {
        shellFaqs = FAQ_PAGE_QUESTIONS;
      } else if (route.path.startsWith('/case-studies/') && route._raw) {
        const cs = route._raw;
        shellIntros = [cs.excerpt || route.description];
        shellBreadcrumb = [
          { name: 'Home', url: '/' },
          { name: 'Case Studies', url: '/case-studies/' },
          { name: cs.title, url: `${route.path}/` },
        ];
        const facts = [
          cs.client_name && `<li><strong>Client:</strong> ${escapeHtml(cs.client_name)}</li>`,
          cs.location && `<li><strong>Venue:</strong> ${escapeHtml(cs.location)}</li>`,
          cs.event_date && `<li><strong>Date:</strong> ${escapeHtml(new Date(cs.event_date).toLocaleDateString('en-IE', { year: 'numeric', month: 'long', day: 'numeric' }))}</li>`,
        ].filter(Boolean).join('');
        const links = serviceLinksFor(cs.services_used);
        shellBodyHtml = (facts ? `<ul class="space-y-1">${facts}</ul>` : '')
          + `<h2 class="mt-10 text-2xl font-bold">The project</h2>${paragraphsToHtml(cs.body_content)}`
          + (links.length ? `<h2 class="mt-10 text-2xl font-bold">Services used</h2><ul class="mt-4 space-y-1">${links.map(l => `<li><a href="${l.href}">${l.label}</a></li>`).join('')}</ul>` : '');
      } else if (route.path.startsWith('/blog/') && route._raw) {
        // Blog post: full article body in the static shell so crawlers read
        // the whole post. React replaces it on mount.
        const post = route._raw;
        shellIntros = [post.excerpt || route.description];
        shellBreadcrumb = [
          { name: 'Home', url: '/' },
          { name: 'Blog', url: '/blog/' },
          { name: post.title, url: `${route.path}/` },
        ];
        shellBodyHtml = mdToHtml(post.content);
      }

      const shell = buildBodyShell({
        h1: route.path.startsWith('/blog/') && route._raw ? route._raw.title : h1Text,
        breadcrumb: shellBreadcrumb,
        intros: shellIntros,
        faqs: shellFaqs,
        bodyHtml: shellBodyHtml,
      });
      html = html.replace('<div id="root"></div>', () => `<div id="root">${shell}</div>`);
      rootShells.set(route.path, { filePath, shell });
    }

    fs.writeFileSync(filePath, html);
    const schemaCount = schemas.length;
    console.log(`  ✓ ${route.path}${schemaCount > 0 ? ` (${schemaCount} schema${schemaCount > 1 ? 's' : ''})` : ''}`);
  }

  // ── 404 page and SPA fallback ─────────────────────────────────────────────
  // public/_redirects sends unknown URLs to /404.html with a real 404 status,
  // and client-only routes (admin, landing pages, posts published since the
  // last build) to /spa.html: the same app, but noindex and no canonical, so
  // an unbuilt page can never be indexed as a copy of the homepage.
  const stripSeo = (tpl) => tpl
    .replace(/\s*<link\s+rel="canonical"[^>]*>/, '')
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex, follow" />');
  const withTitle = (tpl, title) => (/<title>[^<]*<\/title>/.test(tpl)
    ? tpl.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    : tpl.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <title>${title}</title>`));
  fs.writeFileSync(path.join(DIST, 'spa.html'), withTitle(stripSeo(indexHtml), 'EventSound AV Services'));
  let notFoundHtml = stripSeo(indexHtml);
  if (/<title>[^<]*<\/title>/.test(notFoundHtml)) {
    notFoundHtml = notFoundHtml.replace(/<title>[^<]*<\/title>/, '<title>Page not found | EventSound</title>');
  } else {
    notFoundHtml = notFoundHtml.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n    <title>Page not found | EventSound</title>');
  }
  notFoundHtml = notFoundHtml.replace('<div id="root"></div>', `<div id="root">${buildBodyShell({
    h1: 'Page not found',
    intros: ['The page you were looking for has moved or no longer exists. Use the links below to find LED wall, sound, lighting, staging and conference AV hire across Ireland.'],
    faqs: [],
  })}</div>`);
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundHtml);
  console.log('  ✓ /404.html and /spa.html');

  // Every prerendered page lives at /path/index.html. Add an explicit
  // /path -> /path/ 301 for each one (blog posts and case studies included)
  // so the no-slash form never falls through to the 404 rule.
  const redirectsPath = path.join(DIST, '_redirects');
  if (fs.existsSync(redirectsPath)) {
    const current = fs.readFileSync(redirectsPath, 'utf-8');
    const existingSources = new Set(current.split(/\r?\n/).map(l => l.trim().split(/\s+/)[0]).filter(Boolean));
    const generated = allRoutes
      .map(r => r.path.replace(/\/$/, ''))
      .filter(p => p && !existingSources.has(p))
      .map(p => `${p}  ${p}/  301`);
    if (generated.length) {
      const block = `# --- Generated at build: no-slash prerendered routes -> canonical ---\n${generated.join('\n')}\n\n`;
      const marker = '# --- Client-only routes';
      const next = current.includes(marker) ? current.replace(marker, `${block}${marker}`) : `${block}${current}`;
      fs.writeFileSync(redirectsPath, next);
      console.log(`  ✓ _redirects: ${generated.length} generated trailing-slash redirects`);
    }
  }

  // ── Full-page snapshots ───────────────────────────────────────────────────
  // Replace each hand-built shell with the page as a browser renders it, so
  // non-JS crawlers read everything a visitor sees. Best-effort: on any
  // failure the shell written above stays in place. src/main.tsx keeps the
  // snapshot on screen until the live app is ready (data-prerender="full").
  if (process.env.PRERENDER_SNAPSHOT === 'off') {
    console.log('\nFull-page snapshots: skipped (PRERENDER_SNAPSHOT=off)');
  } else {
    console.log('\nCapturing full-page snapshots…');
    try {
      const { captureRenderedRoutes } = await import('./capture-rendered.mjs');
      const snapshots = await captureRenderedRoutes({ distDir: DIST, routes: [...rootShells.keys()] });
      let applied = 0;
      for (const [routePath, snapshot] of snapshots) {
        const { filePath, shell } = rootShells.get(routePath);
        const marker = `<div id="root">${shell}</div>`;
        const current = fs.readFileSync(filePath, 'utf-8');
        if (!current.includes(marker)) continue;
        let next = current.replace(marker, () => `<div id="root" data-prerender="full">${snapshot.html}</div>`);
        // FAQ schema must describe the FAQs visible in the snapshot. Use the
        // one the page itself generated when it is valid FAQPage JSON-LD.
        if (snapshot.faqSchema) {
          try {
            const parsed = JSON.parse(snapshot.faqSchema);
            if (parsed['@type'] === 'FAQPage' && parsed.mainEntity?.length) {
              const tag = `<script type="application/ld+json" id="faq-schema">${JSON.stringify(parsed)}</script>`;
              next = /<script type="application\/ld\+json" id="faq-schema">[\s\S]*?<\/script>/.test(next)
                ? next.replace(/<script type="application\/ld\+json" id="faq-schema">[\s\S]*?<\/script>/, () => tag)
                : next.replace('</head>', () => `    ${tag}
  </head>`);
            }
          } catch { /* keep the build-time schema */ }
        }
        // The snapshot already shows the whole page, so the app's code is not
        // needed for first paint. Swap the entry script and its preloads for
        // a small loader that waits for the first-screen images.
        const entryTag = next.match(/<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"><\/script>/);
        if (entryTag) {
          const preloadTag = /[ \t]*<link rel="modulepreload" crossorigin href="(\/assets\/[^"]+\.js)">\r?\n?/g;
          const chunks = [...next.matchAll(preloadTag)].map(m => m[1]);
          next = next.replace(preloadTag, '').replace(entryTag[0], () => deferredBootScript(entryTag[1], chunks));
        }
        // Preload the page's main first-screen image. A resized photo
        // (srcset) replaces any build-time preload of the full-size file, or
        // phones would download both.
        const hasImagePreload = /rel="preload" as="image"/.test(next);
        if (snapshot.heroImage && (snapshot.heroSrcset || !hasImagePreload)) {
          const attr = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
          const responsive = snapshot.heroSrcset
            ? ` imagesrcset="${attr(snapshot.heroSrcset)}" imagesizes="${attr(snapshot.heroSizes || '100vw')}"`
            : '';
          next = next
            .replace(/[ \t]*<link rel="preload" as="image"[^>]*>\r?\n?/g, '')
            .replace('</head>', () =>
              `    <link rel="preload" as="image" fetchpriority="high" href="${attr(snapshot.heroImage)}"${responsive}>\n  </head>`);
        }
        fs.writeFileSync(filePath, next);
        applied += 1;
      }
      console.log(`Full-page snapshots applied to ${applied} of ${rootShells.size} routes`);
    } catch (err) {
      console.warn(`Full-page snapshots skipped, static shells kept: ${err.message.split('\n')[0]}`);
    }
  }

  console.log(`\nPre-rendered ${allRoutes.length} routes successfully!`);
}

prerender().catch(err => {
  console.error('Pre-render failed:', err);
  process.exit(1);
});
