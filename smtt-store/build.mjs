// node build.mjs           -> dist/ for publishing (fails if the name or delivery prices are missing)
// node build.mjs --draft   -> dist/ for local checks only
import { readFileSync as read, writeFileSync, rmSync, cpSync } from "node:fs";
import config from "./data/config.mjs";
import delivery from "./data/delivery.mjs";
import models from "./data/models.mjs";

const draft = process.argv.includes("--draft");
const problems = [];
if (!config.storeName) problems.push("data/config.mjs: storeName is empty");
if (!delivery.length) problems.push("data/delivery.mjs: no delivery prices");
for (const w of delivery) {
  const fees = [w.home, w.desk].filter((x) => x != null);
  if (!w.name || !fees.length || !fees.every(Number.isInteger)) problems.push("bad delivery row: " + JSON.stringify(w));
}
const names = models.flatMap((b) => b.models);
const dup = names.filter((n, i) => names.indexOf(n) !== i);
if (dup.length) problems.push("duplicate models: " + dup);
if (problems.length) {
  console.error(problems.join("\n"));
  if (!draft) process.exit(1);
}

const src = (f) => read(new URL("src/" + f, import.meta.url), "utf8");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const { price, whatsapp, types, colors, pixelId } = config;
const vars = {
  NAME: esc(config.storeName || "[اسم المتجر]"),
  PRICE: price,
  PIXEL: pixelId,
  PHONE: "0" + whatsapp.slice(3),
  OG: host ? `<meta property="og:image" content="https://${host}/og.jpg">` : "",
  CSS: src("style.css").replace(/\n/g, ""),
  PICS: [2, 3, 4, 5, 6, 7].map((n) => `<img src="/case-${n}.webp" width="500" height="500" loading="lazy" alt="غلاف SMTT أسود، صورة ${n}">`).join(""),
  DATA: JSON.stringify({ price, whatsapp, types, colors, delivery, models }).replace(/</g, "\\u003c"),
  JS: src("app.js"),
};
const dist = new URL("dist/", import.meta.url);
rmSync(dist, { recursive: true, force: true });
cpSync(new URL("public/", import.meta.url), dist, { recursive: true });
const html = src("index.html").replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k]);
writeFileSync(new URL("index.html", dist), html);
console.log(`dist/ ready: ${names.length} models, ${delivery.length} wilayas, ${(html.length / 1024).toFixed(0)} KB html`);
