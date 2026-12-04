// Tiny static site builder with no dependencies.
// Run:  node build.mjs      Output goes to dist/, ready to upload to any static host.
//
// Each file in pages/ starts with a comment like
//   <!-- title: About us | description: One sentence for search engines -->
// and holds only that page's main content. This script wraps it in the shared
// header and footer below, so the menu and contact details live in one place.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, "dist");

const NAV = [
  ["index.html", "Home"],
  ["about.html", "About us"],
  ["sessions-fees.html", "Sessions and fees"],
  ["team.html", "Our team"],
  ["parents.html", "Parents"],
  ["support-us.html", "Support us"],
  ["contact.html", "Contact"],
];

const SITE = {
  name: "Lilypad Pre-School",
  phone: "07808 146785",
  phone2: "01489 896699",
  email: "preschoollilypad@gmail.com",
};

function layout(file, meta, body) {
  const nav = NAV.map(
    ([href, label]) =>
      `<li><a href="${href}"${href === file ? ' aria-current="page"' : ""}>${label}</a></li>`
  ).join("\n          ");
  const title = file === "index.html" ? `${SITE.name}, Bishop's Waltham` : `${meta.title} | ${SITE.name}`;
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${meta.description || ""}">
  <!-- Prototype only: keeps search engines away. Remove this line at launch. -->
  <meta name="robots" content="noindex, nofollow">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Fredoka:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/styles.css">
</head>
<body>
  <a class="skip" href="#main">Skip to main content</a>
  <p class="proto-bar">Prototype for the committee to review. This is not the live website.</p>
  <header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="index.html">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text">Lilypad <span>Pre-School</span></span>
      </a>
      <p class="header-contact">
        <a href="tel:${SITE.phone.replace(/ /g, "")}">${SITE.phone}</a>
        <a href="mailto:${SITE.email}">${SITE.email}</a>
      </p>
    </div>
    <nav class="site-nav" aria-label="Main">
      <div class="wrap">
        <ul>
          ${nav}
        </ul>
      </div>
    </nav>
  </header>

  <main id="main">
${body}
  </main>

  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <h2>Lilypad at the School</h2>
        <p>c/o Bishop's Waltham Infant School<br>Oak Road, Bishop's Waltham<br>Hampshire SO32 1EP</p>
      </div>
      <div>
        <h2>Lilypad in the Park</h2>
        <p>Hoe Road Pavilion<br>Hoe Road, Bishop's Waltham<br>Hampshire SO32 1DU</p>
      </div>
      <div>
        <h2>Get in touch</h2>
        <p><a href="tel:${SITE.phone.replace(/ /g, "")}">${SITE.phone}</a><br>
        <a href="tel:${SITE.phone2.replace(/ /g, "")}">${SITE.phone2}</a><br>
        <a href="mailto:${SITE.email}">${SITE.email}</a></p>
      </div>
      <div>
        <h2>Useful links</h2>
        <p><a href="https://reports.ofsted.gov.uk/provider/16/EY338740">Our Ofsted page</a><br>
        <a href="parents.html#policies">Policies</a><br>
        <a href="support-us.html">Support us</a></p>
      </div>
    </div>
    <div class="wrap footer-base">
      <p>Lilypad Pre-School is a registered charity run by a committee of parent and carer volunteers. <span class="todo-inline">Charity number to add</span></p>
    </div>
  </footer>
</body>
</html>
`;
}

// ---- Content that admins edit through Pages CMS (see .pages.yml) ----
// Pages use {{name}} where one of these blocks should appear.

const data = (name) => JSON.parse(readFileSync(join(root, "content", name + ".json"), "utf8"));
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Uploaded files are saved as "/documents/x.pdf". Drop the leading slash so the
// link also works when the site lives in a sub-folder, as it does on the preview.
const href = (p) => esc(/^https?:/.test(p) ? p : String(p).replace(/^\/+/, ""));

const notice = data("notice");
const fees = data("fees");
const newsletters = data("newsletters").newsletters || [];

const BLOCKS = {
  notice:
    notice.show && notice.title
      ? `<aside class="notice" aria-label="Notice"><div class="wrap"><p><strong>${esc(notice.title)}</strong> ${esc(notice.message).replace(/\n/g, "<br>")}</p></div></aside>`
      : "",
  fees_effective: esc(fees.effective),
  fees_rows: (fees.fees || [])
    .map((f) => `<tr><td>${esc(f.item)}${f.note ? `<small>${esc(f.note)}</small>` : ""}</td><td class="num">${esc(f.price)}</td></tr>`)
    .join("\n                "),
  uniform_rows: (fees.uniform || [])
    .map((u) => `<tr><td>${esc(u.item)}</td><td class="num">${esc(u.price)}</td></tr>`)
    .join("\n                "),
  newsletters: newsletters
    .filter((n) => n.title && (n.file || n.link))
    .map((n) => `<li><a href="${href(n.file || n.link)}">${esc(n.title)}</a></li>`)
    .join("\n          "),
};

const fill = (html) =>
  html.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (!(key in BLOCKS)) throw new Error(`Unknown block ${m}`);
    return BLOCKS[key];
  });

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, "static"), out, { recursive: true });

for (const file of readdirSync(join(root, "pages")).filter((f) => f.endsWith(".html"))) {
  const raw = readFileSync(join(root, "pages", file), "utf8");
  const m = raw.match(/^<!--([\s\S]*?)-->/);
  const meta = {};
  if (m) for (const part of m[1].split("|")) {
    const i = part.indexOf(":");
    if (i > 0) meta[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  const body = fill(raw.replace(/^<!--[\s\S]*?-->\s*/, ""));
  writeFileSync(join(out, file), layout(file, meta, body));
  console.log("built", file);
}
