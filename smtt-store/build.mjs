// node build.mjs           -> dist/ for publishing (fails if the name or delivery prices are missing)
// node build.mjs --draft   -> dist/ for local checks only
import { readFileSync as read, writeFileSync, rmSync, cpSync } from "node:fs";
import config from "./data/config.mjs";
import delivery from "./data/delivery.mjs";

const draft = process.argv.includes("--draft");
const problems = [];
if (!config.storeName) problems.push("data/config.mjs: storeName is empty");
if (!delivery.length) problems.push("data/delivery.mjs: no delivery prices");
for (const w of delivery) {
  const fees = [w.home, w.desk].filter((x) => x != null);
  if (!w.name || !fees.length || !fees.every(Number.isInteger)) problems.push("bad delivery row: " + JSON.stringify(w));
}
for (const p of config.products) {
  const names = p.models.flatMap((b) => b.models);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  if (dup.length) problems.push(`duplicate models in ${p.id}: ${dup}`);
  if (!p.name || !Number.isInteger(p.price)) problems.push(`${p.id}: name or price is missing`);
}
if (problems.length) {
  console.error(problems.join("\n"));
  if (!draft) process.exit(1);
}

const src = (f) => read(new URL("src/" + f, import.meta.url), "utf8");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const { whatsapp, pixelId, products } = config;
const pic = (src, alt) => `<img src="${src}" width="500" height="500" loading="lazy" alt="${esc(alt)}">`;
const vars = {
  NAME: esc(config.storeName || "[اسم المتجر]"),
  PRICE: Math.min(...products.map((p) => p.price)),
  CARDS: products.map((p, i) => `<button class="card" type="button" data-p="${i}" aria-pressed="${!i}"><span class="ci"><img src="${p.img}" width="500" height="500" alt="${esc(p.alt)}" fetchpriority="high">${p.tag ? `<b class="tag">${esc(p.tag)}</b>` : ""}</span><span class="cn">${esc(p.name)}</span><span class="cp">${p.price} دج</span><span class="cb">اختار هذا</span></button>`).join(""),
  TABS: products.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${!i}">${esc(p.short)} <small>${p.price} دج</small></button>`).join(""),
  RING: pic("/ring-2.webp", "الغلاف الشفاف بالحلقة في اليد") + pic("/ring-3.webp", "الغلاف الشفاف بالحلقة في العلبة تاعو") + `<video src="/ring.mp4" poster="/ring-4.webp" width="500" height="500" controls muted playsinline preload="none" aria-label="فيديو للغلاف الشفاف بالحلقة"></video>`,
  PIXEL: pixelId,
  PHONE: "0" + whatsapp.slice(3),
  OG: host ? `<meta property="og:image" content="https://${host}/og.jpg">` : "",
  CSS: src("style.css").replace(/\n/g, ""),
  PICS: [2, 3, 4, 5, 6, 7].map((n) => pic(`/case-${n}.webp`, `غلاف SMTT أسود، صورة ${n}`)).join(""),
  DATA: JSON.stringify({ whatsapp, delivery, products: products.map(({ name, price, color, hex, models }) => ({ name, price, color, hex, models })) }).replace(/</g, "\\u003c"),
  JS: src("app.js"),
};
const dist = new URL("dist/", import.meta.url);
rmSync(dist, { recursive: true, force: true });
cpSync(new URL("public/", import.meta.url), dist, { recursive: true });
const html = src("index.html").replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k]);
writeFileSync(new URL("index.html", dist), html);
console.log(`dist/ ready: ${products.map((p) => p.id + " " + p.models.flatMap((b) => b.models).length).join(" + ")} models, ${delivery.length} wilayas, ${(html.length / 1024).toFixed(0)} KB html`);
