import config from "../data/config.mjs";
import delivery from "../data/delivery.mjs";

const text = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");

// Accepts 0550..., +213550..., 00213550..., spaces and Arabic digits. Returns 0XXXXXXXXX or "".
export function phoneNumber(v) {
  const digits = String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s().\-]/g, "").replace(/^(\+|00)213/, "0").replace(/^00/, "0");
  return /^0[567]\d{8}$/.test(digits) ? digits : "";
}

// Prices always come from our own data, never from the browser.
export function readOrder(b) {
  if (!b || typeof b !== "object") return { error: "body" };
  const w = delivery.find((x) => x.name === b.wilaya);
  const p = config.products.find((x) => x.name === b.type || (x.was && x.was === b.type));
  const order = {
    id: b.id, model: b.model, type: p?.name, color: p?.color, wilaya: w?.name, mode: b.mode,
    address: b.mode === "home" ? text(b.address, 100) : "",
    place: text(b.place, 100), desk: b.mode === "desk" ? text(b.desk, 20) : "",
    name: text(b.name, 60), phone: phoneNumber(b.phone),
    price: p?.price, delivery: w?.[b.mode],
  };
  const bad = [
    ["id", !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(order.id)],
    ["type", !p],
    ["model", !p?.models.some((x) => x.models.includes(order.model))], // each case fits its own list of phones
    ["wilaya", !w],
    ["mode", !["home", "desk"].includes(order.mode) || !Number.isInteger(order.delivery)],
    ["name", order.name.length < 2],
    ["phone", !order.phone],
    ["address", order.mode === "home" && order.address.length < 3],
  ].find(([, isBad]) => isBad);
  return bad ? { error: bad[0] } : { order };
}
