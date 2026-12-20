// Crea una pagina guida per ogni categoria (testi in strumenti/guide.mjs, prodotti dall'array `products` di index.html)
// e riscrive sitemap.xml con tutte le pagine.
//
// Da lanciare dalla cartella del sito, dopo aver cambiato prodotti o testi delle guide:
//   node strumenti/aggiorna-seo.mjs && node strumenti/genera-guide.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { GUIDE } from "./guide.mjs";

const SITE = "https://www.lunaria.click/";
const html = readFileSync("index.html", "utf8");

function readArray(name) {
  const match = html.match(new RegExp("const " + name + " = (\\[[\\s\\S]*?\\n    \\]);"));
  if (!match) throw new Error("Non trovo l'array " + name + " in index.html");
  return new Function("return " + match[1])();
}
const products = readArray("products");
const categories = readArray("CATEGORIES");
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

const esc = (v) => String(v ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sized = (url, px) => /^https:\/\/m\.media-amazon\.com\/images\/I\//.test(url)
  ? url.replace(/\._[^/]*_\.(jpg|jpeg|png)$/i, "._AC_SL" + px + "_.$1") : url;
const firstImage = (p) => (p.images || []).map((u) => String(u || "").trim()).find(Boolean) || "";
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// Stessa scheda della home, con i vantaggi già aperti (qui non c'è JavaScript che li apra)
function card(p) {
  const tint = categories.find((c) => c.label === p.category)?.tint;
  const img = firstImage(p);
  const benefits = (p.benefits || []).filter(Boolean).slice(0, 3);
  return [
    `<article class="card is-open" id="p-${esc(p.id)}" data-category="${esc(p.category)}"${tint ? ` style="--tint: ${tint}"` : ""}>`,
    `<div class="card-media">${img ? `<img src="${esc(sized(img, 600))}" alt="${esc(p.title)}" loading="lazy" width="600" height="600" referrerpolicy="no-referrer">` : ""}</div>`,
    `<div class="card-body">`,
    `<p class="card-cat">${esc(p.category)}</p>`,
    `<h3 class="card-title">${esc(p.title)}</h3>`,
    `<div class="card-details"><p class="card-desc">${esc(p.description)}</p>`,
    benefits.length ? `<ul class="card-benefits">${benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "",
    `</div>`,
    p.affiliateUrl ? `<div class="card-actions"><a class="btn btn-affiliate" href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer">Vedi su Amazon</a></div>` : "",
    `</div>`,
    `</article>`,
  ].join("");
}

const today = new Date().toISOString().slice(0, 10);

function page(g) {
  const list = products.filter((p) => p.category === g.label);
  if (!list.length) throw new Error("Nessun prodotto nella categoria " + g.label);
  const url = SITE + g.slug;
  const desc = g.metaDesc.replace("{n}", list.length);
  const others = GUIDE.filter((o) => o.slug !== g.slug);

  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Lunaria", item: SITE },
          { "@type": "ListItem", position: 2, name: g.label, item: url },
        ],
      },
      {
        "@type": "ItemList",
        "@id": url + "#prodotti",
        name: g.label + ": best seller su Amazon.it",
        numberOfItems: list.length,
        itemListElement: list.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.title,
          url: url + "#p-" + p.id,
          ...(firstImage(p) ? { image: sized(firstImage(p), 600) } : {}),
        })),
      },
    ],
  };
  const jsonldTag = `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>`;

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(g.metaTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Lunaria">
  <meta property="og:locale" content="it_IT">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(g.metaTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${SITE}img/og-lunaria.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Lunaria: il tuo benessere, ogni giorno">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#F7F3EE">
  <meta name="color-scheme" content="light only">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  ${jsonldTag}
  <style>${css}</style>
</head>
<body>
  <a class="skip-link" href="#guida">Vai alla guida</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="logo" href="/" aria-label="Lunaria, vai alla home">
        <span class="logo-mark" aria-hidden="true"></span>
        LUNARIA
      </a>
      <nav class="nav" aria-label="Navigazione principale">
        <ul>
          <li><a href="/#prodotti">Prodotti</a></li>
          <li><a href="/#guide">Guide</a></li>
          <li><a href="/#filosofia">La filosofia</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <main id="top">
    <section class="guide-hero">
      <div class="container guide-narrow">
        <nav class="breadcrumb" aria-label="Percorso"><a href="/">Lunaria</a> <span aria-hidden="true">›</span> <span aria-current="page">${esc(g.label)}</span></nav>
        <p class="eyebrow">Guida</p>
        <h1>${esc(g.h1)}</h1>
        <p class="guide-lead">${esc(g.lead)}</p>
      </div>
    </section>

    <section class="guide-body" id="guida" aria-labelledby="guida-title">
      <div class="container guide-narrow">
        <h2 class="section-title" id="guida-title">Come scegliere</h2>
        <ol class="guide-steps">
${g.steps.map(([t, d]) => `          <li><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join("\n")}
        </ol>
        <p class="guide-note">${esc(g.note)}</p>
      </div>
    </section>

    <section class="catalog" id="prodotti" aria-labelledby="catalog-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">La selezione</p>
            <h2 class="section-title" id="catalog-title">${esc(g.label)}: ${list.length} best seller su Amazon.it</h2>
          </div>
        </div>
        <div class="product-grid">
${list.map(card).join("\n")}
        </div>
        <p class="catalog-note">Best seller per donna su Amazon.it, scelti tra prodotti con almeno 4,5 stelle e oltre 100 recensioni. Prezzi e disponibilità si controllano sulla pagina di Amazon.it.</p>
      </div>
    </section>

    <section class="guides" aria-labelledby="altre-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Altre guide</p>
            <h2 class="section-title" id="altre-title">Continua a leggere</h2>
          </div>
        </div>
        <ul class="guide-links">
${others.map((o) => `          <li><a href="/${o.slug}"><strong>${esc(o.label)}</strong><span>${esc(o.blurb)}</span></a></li>`).join("\n")}
        </ul>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="logo" href="/" aria-label="Lunaria, vai alla home">
            <span class="logo-mark" aria-hidden="true"></span>
            LUNARIA
          </a>
          <p class="footer-tagline">Idee selezionate per la cura personale, il comfort e il benessere di ogni giorno.</p>
        </div>
        <div>
          <h3 class="footer-title">Trasparenza</h3>
          <p class="disclosure">In qualità di Affiliato Amazon, ricevo un guadagno dagli acquisti idonei.</p>
          <p class="footer-small">I link portano ad Amazon.it e sono link di affiliazione: se acquisti dopo averli aperti, Lunaria può ricevere una commissione, senza costi aggiuntivi per te.</p>
        </div>
        <div>
          <h3 class="footer-title">Link utili</h3>
          <ul class="footer-links">
            <li><a href="/">Home</a></li>
            <li><a href="/#informazioni">Privacy e cookie policy</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© ${new Date().getFullYear()} Lunaria. Tutti i diritti riservati.</p>
        <p>Amazon e il logo Amazon sono marchi di Amazon.com, Inc. o delle sue società affiliate.</p>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

for (const g of GUIDE) {
  if (!categories.some((c) => c.label === g.label)) throw new Error("Categoria sconosciuta: " + g.label);
  writeFileSync(g.slug + ".html", page(g));
}

// ---------- Sitemap: home + una riga per guida ----------
const urls = [SITE, ...GUIDE.map((g) => SITE + g.slug)];
writeFileSync("sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join("\n") +
  `\n</urlset>\n`);

console.log(`Create ${GUIDE.length} guide e sitemap con ${urls.length} URL (${today}).`);
