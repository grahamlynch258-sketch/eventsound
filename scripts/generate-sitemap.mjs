import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get Supabase credentials from environment
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Static routes with priority
const staticRoutes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/services', priority: '0.8', changefreq: 'monthly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/gallery', priority: '0.6', changefreq: 'monthly' },
  { path: '/case-studies', priority: '0.8', changefreq: 'weekly' },
  { path: '/reviews', priority: '0.6', changefreq: 'monthly' },
  { path: '/faq', priority: '0.5', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/health-and-safety', priority: '0.5', changefreq: 'monthly' },
  { path: '/services/led-video-walls', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/av-production', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/sound-hire', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/lighting-design', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/staging-pipe-drape', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/event-production', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/video-production', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/virtual-events', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/conference-av-hire', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/led-screen-hire', priority: '0.8', changefreq: 'monthly' },
  { path: '/services/musical-theatre', priority: '0.8', changefreq: 'monthly' },
  // Location pages — LED Walls
  { path: '/services/led-walls/dublin', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/led-walls/cork', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/led-walls/galway', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/led-walls/belfast', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/led-walls/limerick', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/led-walls/athlone', priority: '0.7', changefreq: 'monthly' },
  // Location pages — Conference AV
  { path: '/services/conference-av/dublin', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/conference-av/cork', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/conference-av/galway', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/conference-av/belfast', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/conference-av/limerick', priority: '0.7', changefreq: 'monthly' },
  { path: '/services/conference-av/athlone', priority: '0.7', changefreq: 'monthly' },
  ];

// ── lastmod for the static routes, from git ─────────────────────────────────
// Each route maps to the source file(s) that make up the page: the page
// component and, where one exists, the content file only that page uses. The
// newest committer date wins. Shared files (src/content/quickAnswers.ts, the
// header, the footer) are left out on purpose, because one edit there would
// make every page look changed. Where git cannot give a trustworthy date the
// lastmod is left out, never guessed: no git, no history for the file, or a
// shallow clone (which would give every file the same wrong date).
const routeSources = {
  '/': ['src/pages/Index.tsx', 'src/content/home.ts'],
  '/services': ['src/pages/Services.tsx', 'src/content/services.ts'],
  '/about': ['src/pages/About.tsx', 'src/content/about.ts'],
  '/gallery': ['src/pages/Gallery.tsx'],
  '/case-studies': ['src/pages/CaseStudies.tsx'],
  '/reviews': ['src/pages/Reviews.tsx', 'src/content/testimonials.ts'],
  '/faq': ['src/pages/FAQ.tsx', 'src/content/faqs.ts'],
  '/contact': ['src/pages/Contact.tsx'],
  '/health-and-safety': ['src/pages/HealthAndSafety.tsx'],
  '/services/led-video-walls': ['src/pages/v2/LEDVideoWallsV2.tsx'],
  '/services/av-production': ['src/pages/services/AVProduction.tsx'],
  '/services/sound-hire': ['src/pages/services/AudioSystems.tsx'],
  '/services/lighting-design': ['src/pages/services/LightingDesign.tsx'],
  '/services/staging-pipe-drape': ['src/pages/services/StagingPipeDrape.tsx'],
  '/services/event-production': ['src/pages/services/EventProduction.tsx'],
  '/services/video-production': ['src/pages/services/VideoProduction.tsx'],
  '/services/virtual-events': ['src/pages/services/VirtualEvents.tsx'],
  '/services/conference-av-hire': ['src/pages/services/ConferenceAvHire.tsx'],
  '/services/led-screen-hire': ['src/pages/v2/LEDScreenHireV2.tsx'],
  '/services/musical-theatre': ['src/pages/v2/MusicalTheatreV2.tsx'],
  '/services/led-walls/dublin': ['src/pages/locations/DublinLedWalls.tsx'],
  '/services/led-walls/cork': ['src/pages/locations/CorkLedWalls.tsx'],
  '/services/led-walls/galway': ['src/pages/locations/GalwayLedWalls.tsx'],
  '/services/led-walls/belfast': ['src/pages/locations/BelfastLedWalls.tsx'],
  '/services/led-walls/limerick': ['src/pages/locations/LimerickLedWalls.tsx'],
  '/services/led-walls/athlone': ['src/pages/locations/AthaloneLedWalls.tsx'],
  '/services/conference-av/dublin': ['src/pages/locations/DublinConferenceAV.tsx'],
  '/services/conference-av/cork': ['src/pages/locations/CorkConferenceAV.tsx'],
  '/services/conference-av/galway': ['src/pages/locations/GalwayConferenceAV.tsx'],
  '/services/conference-av/belfast': ['src/pages/locations/BelfastConferenceAV.tsx'],
  '/services/conference-av/limerick': ['src/pages/locations/LimerickConferenceAV.tsx'],
  '/services/conference-av/athlone': ['src/pages/locations/AthaloneConferenceAV.tsx'],
};

function git(args) {
  return execFileSync('git', args, {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function gitLastModifiedByRoute() {
  const dates = new Map();
  try {
    if (git(['rev-parse', '--is-shallow-repository']) === 'true') {
      console.warn('Warning: shallow git clone, so static pages get no lastmod');
      return dates;
    }
    for (const [route, files] of Object.entries(routeSources)) {
      let newest = 0;
      for (const file of files) {
        try {
          const iso = git(['log', '-1', '--format=%cI', '--', file]);
          const time = Date.parse(iso);
          if (Number.isFinite(time) && time > newest) newest = time;
        } catch {
          // No history for this file: leave it out of the comparison.
        }
      }
      if (newest) dates.set(route, new Date(newest).toISOString().split('T')[0]);
    }
  } catch {
    console.warn('Warning: git is not available, so static pages get no lastmod');
    return new Map();
  }
  return dates;
}

function canonicalPath(routePath) {
  if (routePath === '/') return '/';
  return routePath.endsWith('/') ? routePath : `${routePath}/`;
}

async function generateSitemap() {
    console.log('Generating sitemap...');

  let caseStudies = [];
  let blogPosts = [];
  let galleryPhotos = [];

  // Only fetch dynamic routes if Supabase env vars are available
  if (supabaseUrl && supabaseAnonKey) {
        try {
                const supabase = createClient(supabaseUrl, supabaseAnonKey);
                const { data, error } = await supabase
                  .from('case_studies')
                  .select('slug, updated_at, featured_image_url')
                  .eq('is_published', true)
                  .eq('noindex', false);

          if (error) {
                    console.warn('Warning: Could not fetch case studies:', error.message);
          } else {
                    caseStudies = data || [];
          }

                // Gallery photos become <image:image> entries on /gallery/.
                const { data: photos, error: galleryError } = await supabase
                  .from('gallery_items')
                  .select('image_url')
                  .eq('is_published', true)
                  .order('sort_order', { ascending: true })
                  .limit(1000);
                if (galleryError) {
                          console.warn('Warning: Could not fetch gallery photos:', galleryError.message);
                } else {
                          galleryPhotos = (photos || []).map(photo => photo.image_url).filter(Boolean);
                }

                const { data: posts, error: blogError } = await supabase
                  .from('blog_posts')
                  .select('slug, updated_at')
                  .eq('status', 'published')
                  .eq('noindex', false)
                  .lte('published_at', new Date().toISOString());

          if (blogError) {
                    // A missing table just means the blog hasn't been set up yet.
                    if (!/find the table/i.test(blogError.message)) {
                              console.warn('Warning: Could not fetch blog posts:', blogError.message);
                    }
          } else {
                    blogPosts = posts || [];
          }
        } catch (err) {
                console.warn('Warning: Supabase fetch failed, continuing with static routes only');
        }
  } else {
        console.warn('Warning: Supabase env vars not set, generating sitemap with static routes only');
  }

  // Build sitemap XML
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';

  const escapeXml = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const imageTags = urls => urls.map(url => `    <image:image>\n      <image:loc>${escapeXml(url)}</image:loc>\n    </image:image>\n`).join('');

  // Add static routes
  const staticLastmod = gitLastModifiedByRoute();
  staticRoutes.forEach(route => {
        xml += '  <url>\n';
        xml += `    <loc>https://eventsound.ie${canonicalPath(route.path)}</loc>\n`;
        if (staticLastmod.has(route.path)) xml += `    <lastmod>${staticLastmod.get(route.path)}</lastmod>\n`;
        xml += `    <changefreq>${route.changefreq}</changefreq>\n`;
        xml += `    <priority>${route.priority}</priority>\n`;
        // Image entries come after the standard tags, the order the sitemap format sets.
        if (route.path === '/gallery') xml += imageTags(galleryPhotos);
        xml += '  </url>\n';
  });

  // Add case study routes
  if (caseStudies.length > 0) {
        caseStudies.forEach(cs => {
                xml += '  <url>\n';
                xml += `    <loc>https://eventsound.ie/case-studies/${cs.slug}/</loc>\n`;
                if (cs.featured_image_url) xml += imageTags([cs.featured_image_url]);
                if (cs.updated_at) {
                          const lastmod = new Date(cs.updated_at).toISOString().split('T')[0];
                          xml += `    <lastmod>${lastmod}</lastmod>\n`;
                }
                xml += '    <changefreq>monthly</changefreq>\n';
                xml += '    <priority>0.7</priority>\n';
                xml += '  </url>\n';
        });
        console.log(`Added ${caseStudies.length} case study URLs to sitemap`);
  } else {
        console.log('No published case studies found (or Supabase not available)');
  }

  // Add blog routes — the /blog listing page only once posts exist
  if (blogPosts.length > 0) {
        xml += '  <url>\n';
        xml += '    <loc>https://eventsound.ie/blog/</loc>\n';
        xml += '    <changefreq>weekly</changefreq>\n';
        xml += '    <priority>0.7</priority>\n';
        xml += '  </url>\n';
        blogPosts.forEach(post => {
                xml += '  <url>\n';
                xml += `    <loc>https://eventsound.ie/blog/${post.slug}/</loc>\n`;
                if (post.updated_at) {
                          const lastmod = new Date(post.updated_at).toISOString().split('T')[0];
                          xml += `    <lastmod>${lastmod}</lastmod>\n`;
                }
                xml += '    <changefreq>monthly</changefreq>\n';
                xml += '    <priority>0.6</priority>\n';
                xml += '  </url>\n';
        });
        console.log(`Added ${blogPosts.length} blog URLs to sitemap`);
  }

  xml += '</urlset>';

  // Write sitemap to public folder
  const publicDir = path.join(__dirname, '..', 'public');
    const sitemapPath = path.join(publicDir, 'sitemap.xml');

  if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(sitemapPath, xml);
    console.log(`Sitemap generated at ${sitemapPath}`);
    console.log(`Total URLs: ${staticRoutes.length + caseStudies.length + (blogPosts.length ? blogPosts.length + 1 : 0)}`);
}

generateSitemap();
