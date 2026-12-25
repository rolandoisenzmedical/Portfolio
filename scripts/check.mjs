#!/usr/bin/env node
// Dependency-free quality gate for the static portfolio.
// Runs in CI and locally: `node scripts/check.mjs`
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const PAGES = ["index.html", "i-senz-medical.html", "404.html", "ledger.html", "habitivity.html", "imosti.html"];
const MEDIA = new Set([".webp", ".png", ".jpg", ".jpeg", ".svg", ".pdf"]);
const errors = [];
const notes = [];

const fail = (message) => errors.push(message);
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const exists = (file) => fs.existsSync(path.join(ROOT, file));

// Resolve a page reference to a repository path.
function resolveRef(ref, fromPage) {
  let clean = ref.split("#")[0].split("?")[0];
  if (!clean || clean.startsWith("mailto:") || clean.startsWith("tel:")) return null;
  if (/^https?:\/\//i.test(clean)) return null;
  if (clean.startsWith("/Portfolio/")) clean = clean.slice("/Portfolio/".length);
  if (clean.startsWith("/")) {
    fail(`${fromPage}: root-absolute reference without project prefix: ${ref}`);
    return null;
  }
  if (clean === "") return "index.html";
  clean = decodeURIComponent(clean);
  if (clean.endsWith("/")) clean += "index.html";
  return clean;
}

// 1. Stylesheet fingerprint must match the content hash used in every page.
const css = fs.readFileSync(path.join(ROOT, "style.css"));
const version = crypto.createHash("sha256").update(css).digest("hex").slice(0, 10);
for (const page of PAGES) {
  const html = read(page);
  const found = /style\.css\?v=([a-f0-9]+)/.exec(html)?.[1];
  if (!found) fail(`${page}: stylesheet has no ?v= cache-busting hash`);
  else if (found !== version) fail(`${page}: style.css?v=${found} is stale, expected ${version}`);
  if (/fonts\.(googleapis|gstatic)\.com/.test(html) || /fonts\.(googleapis|gstatic)\.com/.test(css.toString())) {
    fail("Reference to Google Fonts remains; fonts must be self-hosted");
  }
  if (!/http-equiv="Content-Security-Policy"/.test(html)) fail(`${page}: missing Content-Security-Policy`);
  if (!/default-src 'none'/.test(html)) fail(`${page}: CSP must start from default-src 'none'`);
}
notes.push(`style.css?v=${version}`);

// 2. Per-page structure, accessibility, and link integrity.
const referenced = new Set();
for (const page of PAGES) {
  const html = read(page);
  const label = page;

  if (!/^<!doctype html>/i.test(html)) fail(`${label}: missing HTML5 doctype`);
  if (!/<html lang="en">/.test(html)) fail(`${label}: missing lang on <html>`);
  if (!/<title>[^<]{10,}<\/title>/.test(html)) fail(`${label}: missing or short <title>`);
  if (page !== "404.html") {
    if (!/<meta name="description" content="[^"]{40,}"/.test(html)) fail(`${label}: missing meta description`);
    if (!/<meta name="viewport"/.test(html)) fail(`${label}: missing viewport meta`);
    if (!/<link rel="canonical" href="https:\/\/rolandoisenzmedical\.github\.io\/Portfolio\//.test(html)) {
      fail(`${label}: missing or unexpected canonical URL`);
    }
  } else if (!/<meta name="robots" content="noindex">/.test(html)) {
    fail("404.html: missing noindex");
  }

  const h1s = (html.match(/<h1\b/g) || []).length;
  if (h1s !== 1) fail(`${label}: expected exactly one <h1>, found ${h1s}`);

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicates.length) fail(`${label}: duplicate id(s): ${[...new Set(duplicates)].join(", ")}`);

  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  for (const tag of imgs) if (!/\salt="/.test(tag)) fail(`${label}: <img> without alt: ${tag.slice(0, 90)}`);

  if (/href=""/.test(html)) fail(`${label}: empty href`);

  // Heading order: no skipped levels.
  let previous = 0;
  for (const match of html.matchAll(/<h([1-6])\b/g)) {
    const level = Number(match[1]);
    if (previous && level > previous + 1) fail(`${label}: heading jumps from h${previous} to h${level}`);
    previous = level;
  }

  // Internal links and assets.
  for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const target = resolveRef(match[1], label);
    if (!target) continue;
    if (!exists(target)) fail(`${label}: broken reference ${match[1]}`);
    else referenced.add(target);
  }
  for (const match of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const candidate of match[1].split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      const target = resolveRef(url, label);
      if (!target) continue;
      if (!exists(target)) fail(`${label}: broken srcset entry ${url}`);
      else referenced.add(target);
    }
  }
}

// 3. Fonts referenced by CSS must exist.
for (const match of css.toString().matchAll(/url\("([^"]+)"\)/g)) {
  const target = match[1];
  if (!exists(target)) fail(`style.css: missing asset ${target}`);
  else referenced.add(target);
}

// 4. Manifest.
if (!exists("site.webmanifest")) fail("missing site.webmanifest");
else {
  let manifest;
  try { manifest = JSON.parse(read("site.webmanifest")); } catch { fail("site.webmanifest is not valid JSON"); }
  if (manifest) {
    for (const icon of manifest.icons || []) {
      if (!exists(icon.src)) fail(`site.webmanifest: missing icon ${icon.src}`);
      else referenced.add(icon.src);
    }
  }
}
for (const page of PAGES) {
  if (!/rel="manifest"/.test(read(page))) fail(`${page}: manifest not linked`);
}

// 5. robots.txt and sitemap.xml.
if (!exists("robots.txt")) fail("missing robots.txt");
else {
  const robots = read("robots.txt");
  if (!/^User-agent: \*/m.test(robots)) fail("robots.txt: missing User-agent");
  if (!/^Sitemap: https:\/\/rolandoisenzmedical\.github\.io\/Portfolio\/sitemap\.xml$/m.test(robots)) {
    fail("robots.txt: missing absolute Sitemap line");
  }
}
if (!exists("sitemap.xml")) fail("missing sitemap.xml");
else {
  const sitemap = read("sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length < 2) fail("sitemap.xml: expected both pages");
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sitemap)) fail("sitemap.xml: missing <lastmod>");
}

// 6. Structured data on the home page must be valid JSON.
const indexHtml = read("index.html");
const jsonLd = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(indexHtml)?.[1];
if (!jsonLd) fail("index.html: missing JSON-LD");
else {
  try { JSON.parse(jsonLd); } catch { fail("index.html: JSON-LD is not valid JSON"); }
  const hash = crypto.createHash("sha256").update(jsonLd, "utf8").digest("base64");
  if (!indexHtml.includes(`'sha256-${hash}'`)) fail("index.html: CSP hash does not match JSON-LD block");
}

// 7. No unreferenced media left in the repository.
const allowUnreferenced = new Set(["portfolio-social.jpg", "i-senz-social.jpg"]);
function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(rel);
    else if (MEDIA.has(path.extname(entry.name).toLowerCase()) && !allowUnreferenced.has(rel) && !referenced.has(rel)) {
      fail(`unreferenced media file: ${rel}`);
    }
  }
}
walk("");

// Report.
if (notes.length) console.log(notes.map((n) => `• ${n}`).join("\n"));
if (errors.length) {
  console.error(`\n${errors.length} problem(s) found:\n` + errors.map((e) => `  ✗ ${e}`).join("\n"));
  process.exit(1);
}
console.log(`\n✓ All checks passed (${PAGES.length} pages, ${referenced.size} local references).`);
