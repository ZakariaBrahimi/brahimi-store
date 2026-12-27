import { createHash, timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";

const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"];
const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const hash = (s) => createHash("sha256").update(s).digest();

function allowed(request) {
  const secret = process.env.ADMIN_PASSWORD;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  return Boolean(secret) && timingSafeEqual(hash(given), hash(secret));
}

export async function GET(request) {
  if (!allowed(request)) return json({ error: "password" }, 401);
  const sql = neon(process.env.DATABASE_URL);
  return json(await sql`select * from orders order by created_at desc limit 500`);
}

export async function PATCH(request) {
  if (!allowed(request)) return json({ error: "password" }, 401);
  const { id, status } = await request.json().catch(() => ({}));
  if (!STATUSES.includes(status) || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "body" }, 400);
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`update orders set status = ${status} where id = ${id} returning id`;
  return rows.length ? json({ ok: true }) : json({ error: "missing" }, 404);
}
