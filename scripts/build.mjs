// Builds the static site: wraps each page body in src/pages with the shared
// head, header and footer, and writes the result to public/.
// Usage: node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = join(root, "src", "pages");
const outDir = join(root, "public");
const BUILD = Date.now().toString(36);

const SITE = {
  name: "Professor Title",
  url: "https://professortitle.com",
  phone: "704-467-3031",
  phoneHref: "tel:+17044673031",
  email: "orders@ProfessorTitle.com",
  underwriter: "WFG National Title Insurance Company",
};

const NAV = [
  { key: "home", label: "Home", href: "/" },
  { key: "about", label: "About", href: "/about/" },
  { key: "services", label: "Services", href: "/services/" },
  { key: "resources", label: "Resources / FAQ", href: "/resources/" },
  { key: "contact", label: "Contact", href: "/contact/" },
];

const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "InsuranceAgency",
  "@id": SITE.url + "/#organization",
  name: SITE.name,
  url: SITE.url + "/",
  logo: SITE.url + "/assets/brand/logo-horizontal-960.png",
  image: SITE.url + "/og-image.jpg",
  telephone: "+1-704-467-3031",
  email: SITE.email,
  areaServed: [
    { "@type": "State", name: "North Carolina" },
    { "@type": "State", name: "South Carolina" },
  ],
  knowsAbout: ["Residential title insurance", "Land title", "Commercial title insurance"],
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function head(meta) {
  const canonical = SITE.url + meta.path;
  const schemas = [ORG_SCHEMA, ...(meta.schema || [])];
  const preload = meta.preload
    ? `<link rel="preload" as="image" type="image/webp" imagesrcset="${meta.preload}" imagesizes="100vw" fetchpriority="high">\n`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta name="theme-color" content="#0e213d">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Professor Title">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.url}/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=Manrope:wght@400;500;600;700;800&display=swap">
${preload}<link rel="stylesheet" href="/assets/css/site.css?v=${BUILD}">
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("\n")}
</head>`;
}

function header(meta) {
  const links = NAV.map(
    (n) => `<li><a href="${n.href}"${n.key === meta.nav ? ' aria-current="page"' : ""}>${n.label}</a></li>`
  ).join("\n        ");
  return `<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="utility">
  <div class="wrap">
    <p class="utility__area">Title insurance throughout North &amp; South Carolina</p>
    <p class="utility__links">
      <a class="contact-link" href="${SITE.phoneHref}">${SITE.phone}</a>
      <a class="contact-link utility__email" href="mailto:${SITE.email}">${SITE.email}</a>
    </p>
  </div>
</div>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="Professor Title home">
      <picture>
        <source type="image/webp" srcset="/assets/brand/logo-horizontal-480.webp 480w, /assets/brand/logo-horizontal-960.webp 960w" sizes="200px">
        <img src="/assets/brand/logo-horizontal-480.png" srcset="/assets/brand/logo-horizontal-480.png 480w, /assets/brand/logo-horizontal-960.png 960w" sizes="200px" width="200" height="69" alt="Professor Title">
      </picture>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span></span></button>
    <nav class="nav" id="site-nav" aria-label="Main">
      <ul class="nav__list">
        ${links}
      </ul>
      <a class="btn btn--navy nav__cta" href="/order-title/"${meta.nav === "order" ? ' aria-current="page"' : ""}>Order Title</a>
    </nav>
  </div>
</header>
<main id="main">`;
}

function footer() {
  return `</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-main">
      <div class="footer-brand">
        <a href="/" aria-label="Professor Title home">
          <picture>
            <source type="image/webp" srcset="/assets/brand/logo-horizontal-480.webp 480w, /assets/brand/logo-horizontal-960.webp 960w" sizes="220px">
            <img src="/assets/brand/logo-horizontal-480.png" width="220" height="76" alt="Professor Title" loading="lazy">
          </picture>
        </a>
        <p>Careful title review, clear communication and dependable title insurance for residential, land and commercial transactions throughout North and South Carolina.</p>
      </div>
      <div>
        <p class="footer-title">Company</p>
        <ul class="footer-list">
          <li><a href="/about/">About</a></li>
          <li><a href="/resources/">Resources / FAQ</a></li>
          <li><a href="/contact/">Contact</a></li>
          <li><a href="/order-title/">Order Title</a></li>
        </ul>
      </div>
      <div>
        <p class="footer-title">Services</p>
        <ul class="footer-list">
          <li><a href="/services/residential-title-insurance/">Residential Title Insurance</a></li>
          <li><a href="/services/land-title/">Land Title</a></li>
          <li><a href="/services/commercial-title-insurance/">Commercial Title Insurance</a></li>
        </ul>
      </div>
      <div>
        <p class="footer-title">Contact</p>
        <ul class="footer-list">
          <li><a class="contact-link" href="${SITE.phoneHref}">${SITE.phone}</a></li>
          <li><a class="contact-link" href="mailto:${SITE.email}">${SITE.email}</a></li>
          <li>Serving North Carolina &amp; South Carolina</li>
        </ul>
      </div>
    </div>
    <div class="footer-underwriter">
      <p>Title insurance underwritten by <strong>${SITE.underwriter}</strong>.</p>
    </div>
    <div class="footer-bottom">
      <p>&copy; <span data-year>${new Date().getFullYear()}</span> Professor Title. All rights reserved.</p>
      <p>ProfessorTitle.com</p>
    </div>
  </div>
</footer>
<script src="/assets/js/site.js?v=${BUILD}" defer></script>
</body>
</html>
`;
}

const files = readdirSync(pagesDir).filter((f) => f.endsWith(".html"));
const sitemap = [];

for (const file of files) {
  const raw = readFileSync(join(pagesDir, file), "utf8");
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`Missing <!--meta {...}--> block in ${file}`);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length);
  if (meta.faqSchema) {
    const strip = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&rsquo;|&#39;/g, "'").replace(/\s+/g, " ").trim();
    const items = [...body.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<div class="faq__answer">([\s\S]*?)<\/div>\s*<\/details>/g)];
    meta.schema = [...(meta.schema || []), {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map(([, q, a]) => ({ "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(a) } })),
    }];
  }
  const html = head(meta) + "\n" + header(meta) + "\n" + body.trim() + "\n" + footer();

  const outFile = meta.output
    ? join(outDir, meta.output)
    : join(outDir, meta.path.replace(/^\//, ""), "index.html");
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, html);
  if (!meta.noindex) sitemap.push({ path: meta.path, priority: meta.priority || "0.7" });
  console.log("built", outFile.replace(root + "/", ""));
}

sitemap.sort((a, b) => a.path.localeCompare(b.path));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(outDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((p) => `  <url><loc>${SITE.url}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join("\n")}
</urlset>
`
);
console.log("built public/sitemap.xml");
