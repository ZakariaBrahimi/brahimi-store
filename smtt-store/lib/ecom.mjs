// E-com Delivery API v2. The two keys come from the "Développement" page of the owner's account
// and live only in Vercel's environment variables. Without them the shop works as before.
import config from "../data/config.mjs";
import delivery from "../data/delivery.mjs";

const BASE = process.env.ECOM_BASE_URL || "https://ecom-dz.com/api_v2";
const auth = () => ({ "X-API-Key": process.env.ECOM_API_KEY?.trim(), "X-API-Token": process.env.ECOM_API_TOKEN?.trim() });
export const connected = () => Object.values(auth()).every(Boolean);

async function call(method, path, body) {
  let res, data;
  try {
    res = await fetch(BASE + path, { method, headers: { ...auth(), accept: "application/json", "content-type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(9000) });
    data = await res.json();
  } catch { throw new Error(res ? `E-com: HTTP ${res.status}` : "E-com ما جاوبش"); }
  if (res.ok) return data;
  const e = data?.error ?? data?.detail?.error;
  const why = Array.isArray(e?.details) ? e.details.map((d) => `${d.champ}: ${d.raison}`).join(", ") : "";
  throw new Error(`E-com: ${[e?.message ?? "HTTP " + res.status, why].filter(Boolean).join(" - ")}`.slice(0, 300));
}

export async function places(wilaya) {
  const [communes, desks] = await Promise.all([call("GET", "/communes?id_wilaya=" + wilaya), call("GET", "/stopdesks?id_wilaya=" + wilaya)]);
  return {
    communes: communes.filter((c) => c.commune && c.livrable !== false).map((c) => String(c.commune).trim()),
    desks: desks.filter((d) => d.code_stopdesk).map((d) => ({ code: String(d.code_stopdesk).trim(), name: String(d.nom_bureau ?? d.code_stopdesk).trim(), address: String(d.adresse ?? "").trim() })),
  };
}

const ref = (o) => "SARIH-" + o.number;

// A send that timed out may still have worked, so look before sending again.
async function find(o) {
  for (let page = 1; page <= 3; page++) {
    const { items = [] } = await call("GET", `/colis?page=${page}&limit=100`);
    const hit = items.find((x) => x.id_externe === ref(o));
    if (hit) return hit.tracking;
    if (items.length < 100) break;
  }
}

async function create(o) {
  const home = o.mode === "home";
  if (home ? !o.place : !o.desk) throw new Error(home ? "اختار البلدية" : "اختار المكتب");
  const label = config.products.find((p) => p.name === o.type)?.label ?? o.type;
  const out = await call("POST", "/colis", [{
    nom_complet: o.name.slice(0, 60),
    mobile_1: o.phone,
    id_wilaya: parseInt(o.wilaya, 10),
    ...(home ? { stopdesk: 0, commune: o.place } : { stopdesk: 1, code_stopdesk: o.desk }),
    ...(o.address && { adresse: o.address.slice(0, 100) }),
    article: `${o.model} - ${label}`,
    quantite: 1,
    total: o.price + o.delivery, // what the driver collects
    id_externe: ref(o),
    // No "confirmee": the parcel waits in "En Préparation" until the owner validates it.
  }]);
  const line = out?.resultats?.[0]; // a refused parcel also comes back as HTTP 201
  if (!line?.ok || !line.tracking) throw new Error(("E-com: " + (line?.erreur ?? "رفض الطلب")).slice(0, 300));
  return line.tracking;
}

// Sends a saved order once. Never throws: the reason is kept on the order for the owner to see.
export async function push(sql, id) {
  if (!connected()) return;
  const [o] = await sql`update orders set ecom_try = now(), ecom_tries = ecom_tries + 1
    where id = ${id} and tracking is null and status <> 'cancelled' and (ecom_try is null or ecom_try < now() - interval '1 minute') returning *`;
  if (!o) return;
  try {
    const tracking = (o.ecom_tries > 1 && await find(o)) || await create(o);
    await sql`update orders set tracking = ${tracking}, ecom_error = '' where id = ${id}`;
  } catch (e) {
    console.error("ecom failed", o.number, e.message);
    await sql`update orders set ecom_error = ${e.message}, ecom_try = null where id = ${id}`;
  }
}

// For the orders page: are the keys right, and do the shop's delivery prices match the account's?
export async function check() {
  if (!connected()) return { connected: false };
  try {
    const { wilayas } = await call("GET", "/tarifs");
    const diff = delivery.flatMap((w) => {
      const r = wilayas.find((x) => Number(x.wilaya) === parseInt(w.name, 10));
      return r && Number(r.domicile) === w.home && Number(r.stopdesk) === w.desk ? [] : [{ wilaya: w.name, shop: [w.home, w.desk], ecom: r ? [r.domicile, r.stopdesk] : null }];
    });
    return { connected: true, diff };
  } catch (e) { return { connected: true, error: e.message }; }
}
