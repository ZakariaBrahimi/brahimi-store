import { neon } from "@neondatabase/serverless";
import { readOrder } from "../lib/order.mjs";
import { push } from "../lib/ecom.mjs";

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
    await sql`insert into orders (id, model, type, color, wilaya, mode, address, name, phone, price, delivery, place, desk)
      values (${o.id}, ${o.model}, ${o.type}, ${o.color}, ${o.wilaya}, ${o.mode}, ${o.address}, ${o.name}, ${o.phone}, ${o.price}, ${o.delivery}, ${o.place}, ${o.desk})
      on conflict (id) do update set model = excluded.model, type = excluded.type, color = excluded.color, wilaya = excluded.wilaya,
        mode = excluded.mode, address = excluded.address, name = excluded.name, phone = excluded.phone, price = excluded.price, delivery = excluded.delivery,
        place = excluded.place, desk = excluded.desk,
        ecom_error = case when orders.tracking is not null and (orders.model, orders.type, orders.wilaya, orders.mode, orders.address, orders.name, orders.phone, orders.place, orders.desk)
          is distinct from (excluded.model, excluded.type, excluded.wilaya, excluded.mode, excluded.address, excluded.name, excluded.phone, excluded.place, excluded.desk)
          then 'الزبون بدّل المعلومات بعد ما تبعث الطلب. صحّحها في E-com.' else orders.ecom_error end
      where orders.status = 'new'`; // same id = the customer retried, maybe after a correction
    const [saved] = await sql`select number, price + delivery as total from orders where id = ${o.id}`;
    // The order is already safe, so a slow E-com never holds the customer: the owner can resend it.
    if (saved) await Promise.race([push(sql, o.id).catch((e) => console.error("push failed", e.message)), new Promise((r) => setTimeout(r, 10000))]);
    return saved ? json(saved) : json({ error: "server" }, 409);
  } catch (e) {
    console.error("order failed", e.message);
    return json({ error: "server" }, 500);
  }
}
