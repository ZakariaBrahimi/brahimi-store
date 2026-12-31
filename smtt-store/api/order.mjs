import { neon } from "@neondatabase/serverless";
import { readOrder } from "../lib/order.mjs";

const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 4000) return json({ error: "body" }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "body" }, 400); }
  if (body?.website) return json({ error: "body" }, 400); // hidden field: only bots fill it
  const { order: o, error } = readOrder(body);
  if (error) return json({ error }, 400);
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [{ recent }] = await sql`select count(*)::int as recent from orders where phone = ${o.phone} and created_at > now() - interval '1 hour' and id <> ${o.id}`;
    if (recent >= 5) return json({ error: "many" }, 429);
    await sql`insert into orders (id, model, type, color, wilaya, mode, address, name, phone, price, delivery)
      values (${o.id}, ${o.model}, ${o.type}, ${o.color}, ${o.wilaya}, ${o.mode}, ${o.address}, ${o.name}, ${o.phone}, ${o.price}, ${o.delivery})
      on conflict (id) do update set model = excluded.model, type = excluded.type, color = excluded.color, wilaya = excluded.wilaya,
        mode = excluded.mode, address = excluded.address, name = excluded.name, phone = excluded.phone, price = excluded.price, delivery = excluded.delivery
      where orders.status = 'new'`; // same id = the customer retried, maybe after a correction
    const [saved] = await sql`select number, price + delivery as total from orders where id = ${o.id}`;
    return saved ? json(saved) : json({ error: "server" }, 409);
  } catch (e) {
    console.error("order failed", e.message);
    return json({ error: "server" }, 500);
  }
}
