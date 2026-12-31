import { connected, places } from "../lib/ecom.mjs";

// Communes and offices for one wilaya, for the order form. Cached a day so E-com is rarely asked.
export async function GET(request) {
  const w = Number(new URL(request.url).searchParams.get("w"));
  const reply = (body, status, cache) => Response.json(body, { status, headers: { "cache-control": cache } });
  if (!Number.isInteger(w) || w < 1 || w > 58) return reply({ error: "wilaya" }, 400, "no-store");
  if (!connected()) return reply({ communes: [], desks: [] }, 200, "no-store");
  try {
    return reply(await places(w), 200, "public, s-maxage=86400, stale-while-revalidate=604800");
  } catch (e) {
    console.error("places failed", w, e.message);
    return reply({ communes: [], desks: [] }, 502, "no-store");
  }
}
