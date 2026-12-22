// Zero-dependency static build: wraps each src/pages/*.html in the shared layout
// and writes fully pre-rendered HTML to dist/ (good for SEO and link previews).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const SITE = "https://mizaniconcept.org";
const EMAIL = "info@mizaniconcept.org";
const PHONE = "+254724116694";
const PHONE_DISPLAY = "+254 724 116694";
const OUT = "dist";
// Content hash per asset so browsers fetch new CSS/JS after every change
const ver = (f) => createHash("sha1").update(readFileSync(join("src/assets", f))).digest("hex").slice(0, 8);
const V = { css: ver("site.css"), site: ver("site.js") };

const NAV = [
  ["/about", "About"],
  ["/programs", "Programs"],
  ["/give", "Give"],
  ["/contact", "Contact"],
  ["/contact?as=youth", "Register for a camp", "nav-cta"],
];

const header = (path) => `
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="Mizani Concept home">
      <img src="/assets/img/logo.webp" alt="" width="44" height="44">
      <span>Mizani<small>Concept</small></span>
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav-list" aria-label="Open menu">
      <span></span><span></span><span></span>
    </button>
    <nav class="nav" aria-label="Main">
      <ul id="nav-list">
        ${NAV.map(([href, label, cls]) => `<li${cls ? ` class="${cls}"` : ""}><a href="${href}"${path === href ? ' aria-current="page"' : ""}>${label}</a></li>`).join("")}
      </ul>
    </nav>
    <div class="header-cta">
      <a class="btn btn-ghost-light" href="/contact?as=youth">Register</a>
      <a class="btn btn-sun" href="/give">Donate</a>
    </div>
  </div>
</header>`;

const footer = () => `
<footer class="site-footer">
  <div class="wrap signup">
    <div>
      <h2 class="footer-h">Stories from the field</h2>
      <p>A short email when there is news worth sharing: camps, Period Parties and new programs. No spam.</p>
    </div>
    <form class="signup-form" data-quick-form data-subject="Newsletter signup" data-done="Thank you. You are on the list.">
      <label class="sr-only" for="signup-email">Email address</label>
      <input id="signup-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required>
      <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn btn-sun" type="submit">Subscribe</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </div>
  <div class="wrap footer-grid">
    <div>
      <a class="brand brand-footer" href="/" aria-label="Mizani Concept home"><img src="/assets/img/logo.webp" alt="" width="44" height="44"><span>Mizani<small>Concept</small></span></a>
      <p class="muted">Mizani is Swahili for balance. Since 2017 we have worked with teens, pre-teens and educators across Kenya.</p>
    </div>
    <div>
      <h2 class="footer-h">Explore</h2>
      <ul>
        <li><a href="/about">Who we are</a></li>
        <li><a href="/about#model">Whole person model</a></li>
        <li><a href="/about#four-cs">The 4Cs of regeneration</a></li>
        <li><a href="/programs">Programs</a></li>
        <li><a href="/programs#menstrual-health">Menstrual health</a></li>
        <li><a href="/programs#educators">Teacher training</a></li>
      </ul>
    </div>
    <div>
      <h2 class="footer-h">Get involved</h2>
      <ul>
        <li><a href="/contact?as=youth">Register for a camp</a></li>
        <li><a href="/contact?as=school">Bring Mizani to a school</a></li>
        <li><a href="/give">Donate</a></li>
        <li><a href="/give#partner">Partner with us</a></li>
      </ul>
    </div>
    <div>
      <h2 class="footer-h">Contact</h2>
      <ul>
        <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
        <li><a href="tel:${PHONE}">${PHONE_DISPLAY}</a></li>
        <li><a href="https://wa.me/${PHONE.slice(1)}" rel="noopener">WhatsApp us</a></li>
      </ul>
    </div>
  </div>
  <p class="wrap footer-promise">All wellbeing, student and participant data is anonymous, and photos are shared with informed consent. The dignity and privacy of every young person in our programs is protected unconditionally.</p>
  <div class="wrap footer-base">
    <p>&copy; ${new Date().getFullYear()} Mizani Concept, Kenya. Est. 2017.</p>
    <p><a href="/privacy">Privacy notice</a></p>
  </div>
</footer>
<a class="mobile-give" href="/give">Give $10, fund one term</a>
`;

const layout = (meta, body, path) => {
  const url = SITE + (path === "/" ? "/" : path);
  const title = meta.title;
  const ogImage = SITE + (meta.ogImage || "/og-image.jpg");
  return `<!doctype html>
<html lang="en-KE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${meta.description}">
${meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#1f3a2e">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="${meta.ogType || "website"}">
<meta property="og:site_name" content="Mizani Concept">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Mizani written in sand: Whole young people. Regenerative communities.">
<meta property="og:locale" content="en_KE">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${meta.description}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:image:alt" content="Mizani written in sand: Whole young people. Regenerative communities.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=${V.css}">
${meta.preload ? `<link rel="preload" as="image" href="${meta.preload}"${meta.preloadSrcset ? ` imagesrcset="${meta.preloadSrcset}" imagesizes="100vw"` : ""} fetchpriority="high">` : ""}
${meta.jsonld ? `<script type="application/ld+json">${JSON.stringify(meta.jsonld)}</script>` : ""}
<script src="/assets/site.js?v=${V.site}" defer></script>
</head>
<body class="page-${path === "/" ? "home" : path.slice(1)}">
${header(path)}
<main id="main" tabindex="-1">
${body}
</main>
${footer()}
</body>
</html>
`;
};

const ORG = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "NGO",
      "@id": `${SITE}/#org`,
      name: "Mizani Concept",
      alternateName: "Mizani",
      url: `${SITE}/`,
      logo: `${SITE}/logo.png`,
      image: `${SITE}/og-image.jpg`,
      email: EMAIL,
      telephone: PHONE,
      foundingDate: "2017",
      areaServed: { "@type": "Country", name: "Kenya" },
      address: { "@type": "PostalAddress", addressCountry: "KE" },
      description: "Mizani Concept develops whole young people in Kenya through mentorship camps, holistic wellness sessions and educator capacity building, guided by the 4Cs: Culture, Community, Commerce and Conservation.",
      potentialAction: { "@type": "DonateAction", name: "Donate to Mizani Concept", target: `${SITE}/give`, recipient: { "@id": `${SITE}/#org` } },
    },
    { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "Mizani Concept", inLanguage: "en-KE", publisher: { "@id": `${SITE}/#org` } },
  ],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync("src/assets", join(OUT, "assets"), { recursive: true });
cpSync("src/public", OUT, { recursive: true });

const pages = readdirSync("src/pages").filter((f) => f.endsWith(".html"));
const sitemap = [];
for (const file of pages) {
  const raw = readFileSync(join("src/pages", file), "utf8");
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${file}: missing <!--meta {...} --> header`);
  const meta = JSON.parse(m[1]);
  if (meta.jsonld === "org") meta.jsonld = ORG;
  const name = file.replace(/\.html$/, "");
  const path = name === "index" ? "/" : name === "404" ? "/404" : `/${name}`;
  if (path !== "/" && !meta.noindex) {
    const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: meta.crumb || meta.title.split(" | ")[0], item: SITE + path },
    ] };
    meta.jsonld = meta.jsonld ? [meta.jsonld, crumbs] : crumbs;
  }
  const body = raw.slice(m[0].length);
  writeFileSync(join(OUT, file), layout(meta, body, path));
  if (!meta.noindex) sitemap.push({ loc: SITE + (path === "/" ? "/" : path), updated: meta.updated });
}

writeFileSync(
  join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map((u) => `  <url><loc>${u.loc}</loc>${u.updated ? `<lastmod>${u.updated}</lastmod>` : ""}</url>`)
    .join("\n")}\n</urlset>\n`
);
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages into ${OUT}/`);
