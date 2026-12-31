const $ = (id) => document.getElementById(id);
const PAGE = 12;
const dz = (n) => n + " دج";
const wa = (text) => "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(text);
const AR = { "ايفون": "iphone", "آيفون": "iphone", "أيفون": "iphone", "سامسونج": "samsung", "سامسونغ": "samsung", "جالاكسي": "galaxy", "غالاكسي": "galaxy", "شاومي": "xiaomi", "شياومي": "xiaomi", "ريدمي": "redmi", "رادمي": "redmi", "بوكو": "poco", "اوبو": "oppo", "أوبو": "oppo", "رينو": "reno", "ريلمي": "realme", "ريالمي": "realme", "هونر": "honor", "اونر": "honor", "أونر": "honor", "فيفو": "vivo", "وان": "one", "ون": "one", "بيكسل": "pixel", "هواوي": "huawei", "موتورولا": "motorola", "موتو": "moto", "نوت": "note", "نوثينغ": "nothing", "برو": "pro", "ماكس": "max", "بلس": "plus", "الترا": "ultra", "ألترا": "ultra", "لايت": "lite", "ميني": "mini" };
const squash = (s) => s.toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9\u0600-\u06ff]/g, "");
const tokens = (s) => s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).split(/\s+/).map((t) => squash(AR[t] || t)).filter(Boolean);

// A token starting with a digit must start a number: "14" is not in "Note 11 4G".
const has = (key, t) => new RegExp((/^\d/.test(t) ? "(^|\\D)" : "") + t).test(key);

for (const p of D.products) p.all = p.models.flatMap((b) => b.models.map((name) => ({ name, brand: b.brand, key: squash(b.brand + b.alias) + name.split("/").map(squash).join("_") })));
let product = D.products[0], brand = "", limit = PAGE, model = null;

function results(p) {
  const t = tokens($("q").value), joined = t.join("");
  const hit = p.all.filter((m) => (!brand || m.brand === brand) && t.every((x) => has(m.key, x)));
  // Exact model first: "s24" should show S24 before S24 Ultra.
  return joined ? hit.map((m, i) => [m, i]).sort((a, b) => b[0].key.endsWith(joined) - a[0].key.endsWith(joined) || a[1] - b[1]).map((x) => x[0]) : hit;
}

function el(tag, props, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
function dot(hex) {
  const d = el("i", { className: "dot" });
  d.style.background = hex;
  return d;
}

function render() {
  const r = results(product);
  $("list").replaceChildren(...r.slice(0, limit).map((m) => {
    const b = el("button", { type: "button", className: "btn", onclick: () => openOrder(m) }, "اطلب");
    b.setAttribute("aria-label", "اطلب " + m.name);
    return el("li", { className: "m" },
      el("div", {},
        el("h3", {}, el("bdi", { dir: "ltr" }, m.name)),
        el("p", {}, el("span", { className: "ok" }, "متوفر"), el("span", {}, dot(product.hex), product.color), el("span", {}, dz(product.price)))),
      b);
  }));
  $("count").textContent = r.length ? "عدد الموديلات المتوفرة: " + r.length : "هذا الموديل ما كاينش في " + product.name + ".";
  $("more").hidden = r.length <= limit;
  const q = $("q").value.trim();
  // A phone missing here may exist for the other case: say so instead of losing the customer.
  const next = D.products.find((p) => p !== product), here = new Set(r.map((m) => m.name));
  const extra = q || brand ? results(next).filter((m) => !here.has(m.name)).length : 0;
  $("other").hidden = !extra;
  $("other").textContent = `شوف ${next.name} بـ ${dz(next.price)} (موديلات أخرى: ${extra})`;
  $("other").onclick = () => { choose(next); $("models").scrollIntoView(); };
  $("miss").href = wa("السلام عليكم، ما لقيتش موديل تليفوني في الموقع." + (q ? "\nالموديل: " + q : "\nالموديل: ") + "\nكاين " + product.name + " ليه؟");
}

function choose(p) {
  product = p;
  limit = PAGE;
  const brands = p.models.map((b) => b.brand);
  if (!brands.includes(brand)) brand = "";
  const chips = ["", ...brands].map((name) => {
    const b = el("button", { type: "button", onclick: () => {
      brand = name; limit = PAGE;
      chips.forEach((c) => c.setAttribute("aria-pressed", c === b));
      render();
    } }, name || "الكل");
    b.setAttribute("aria-pressed", name === brand);
    return b;
  });
  $("brands").replaceChildren(...chips);
  for (const b of document.querySelectorAll("[data-p]")) b.setAttribute("aria-pressed", D.products[b.dataset.p] === p);
  render();
}
for (const b of document.querySelectorAll("[data-p]")) b.onclick = () => {
  choose(D.products[b.dataset.p]);
  if (b.className === "card") $("models").scrollIntoView();
};
$("q").oninput = () => { $("q").dir = /^\s*[a-z0-9]/i.test($("q").value) ? "ltr" : "rtl"; limit = PAGE; render(); };
$("more").onclick = () => { limit += 24; render(); };

// Order sheet
// crypto.randomUUID is missing on older phones.
function newId() {
  const h = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
}
const radios = (box, name, items) => box.replaceChildren(...items.map((it, i) =>
  el("label", {}, el("input", { type: "radio", name, value: it.value, checked: it.on ?? i === 0, onchange: update }), el("span", {}, ...it.label))));
const picked = (name) => document.querySelector(`input[name=${name}]:checked`)?.value;
const MODES = { home: "للدار", desk: "للمكتب" };

const item = () => D.products.find((p) => p.name === picked("type"));
$("wil").append(el("option", { value: "" }, "اختار ولايتك"), ...D.delivery.map((w, i) => el("option", { value: i }, w.name)));

// E-com's communes and offices for the chosen wilaya. Without them the form asks as free text.
const known = {}, NONE = { communes: [], desks: [] };
let spot = NONE, loading = null;
async function loadPlaces(w) {
  const n = parseInt(w.name, 10);
  try {
    if (!known[n]) {
      const res = await fetch("/api/places?w=" + n, { signal: AbortSignal.timeout?.(10000) });
      if (res.ok) known[n] = await res.json();
    }
  } catch { /* the order can still be placed */ }
  if (D.delivery[$("wil").value] === w) { spot = known[n] ?? NONE; showModes(w); }
}
const chosen = () => {
  const mode = picked("mode"), i = $("place").value;
  if (i === "") return { place: "", desk: "" };
  return mode === "desk" ? { place: spot.desks[i].name, desk: spot.desks[i].code } : { place: spot.communes[i], desk: "" };
};
function showPlaces() {
  const desk = picked("mode") === "desk", list = !picked("mode") ? [] : desk ? spot.desks.map((d) => d.name) : spot.communes;
  $("placeL").textContent = desk ? "المكتب اللي تجيب منو" : "البلدية";
  $("placeF").hidden = !list.length;
  $("addrL").textContent = spot.communes.length ? "العنوان" : "البلدية والعنوان";
  $("place").replaceChildren(el("option", { value: "" }, desk ? "اختار المكتب" : "اختار البلدية"), ...list.map((name, i) => el("option", { value: i }, name)));
  if (list.length === 1) $("place").value = "0";
  flag("place", false);
  update();
}
$("place").onchange = () => { flag("place", false); update(); };

let orderId = null, sending = false;
function openOrder(m) {
  model = m;
  orderId = newId();
  $("form").hidden = false;
  $("done").hidden = true;
  $("fail").hidden = true;
  // Every case that exists for this phone, with the one being browsed already chosen.
  radios($("types"), "type", D.products.filter((p) => p.all.some((x) => x.name === m.name))
    .map((p) => ({ value: p.name, on: p === product, label: [p.name, el("b", {}, dz(p.price))] })));
  $("dm").replaceChildren(el("bdi", { dir: "ltr" }, m.name));
  $("err").hidden = true;
  $("wil").removeAttribute("aria-invalid");
  update();
  $("dlg").showModal();
}
function pickWilaya() {
  const w = D.delivery[$("wil").value];
  spot = NONE;
  showModes(w);
  loading = w ? loadPlaces(w) : null;
}
function showModes(w) {
  const any = spot.communes.length || spot.desks.length, before = picked("mode");
  // Offer only what E-com serves there.
  const modes = w ? Object.keys(MODES).filter((k) => w[k] != null && (!any || (k === "home" ? spot.communes : spot.desks).length)) : [];
  radios($("modes"), "mode", modes.map((k, i) => ({ value: k, on: modes.includes(before) ? k === before : !i, label: [MODES[k] + " " + dz(w[k])] })));
  for (const r of $("modes").querySelectorAll("input")) r.onchange = showPlaces;
  $("modeF").hidden = !modes.length;
  if (w) { $("err").hidden = true; $("wil").removeAttribute("aria-invalid"); }
  showPlaces();
}
function update() {
  if (!model) return;
  const w = $("wil").value === "" ? null : D.delivery[$("wil").value];
  const mode = picked("mode"), p = item();
  const fee = w ? w[mode] : null;
  $("addrF").hidden = mode !== "home";
  const at = chosen(), hint = mode === "desk" && at.desk ? spot.desks[$("place").value].address : "";
  $("placeH").textContent = hint;
  $("placeH").hidden = !hint;
  $("del").textContent = w ? dz(fee) : "اختار الولاية";
  $("item").textContent = dz(p.price);
  $("tot").textContent = w ? dz(p.price + fee) : "–";
  // LRM keeps a trailing "+" on the right side of the model name in an RTL chat.
  $("send").href = w ? wa([
    "السلام عليكم، حاب نطلب:",
    "الموديل: \u200e" + model.name + "\u200e",
    "الغلاف: " + p.name + " SMTT",
    "اللون: " + p.color,
    "السعر: " + dz(p.price),
    "الولاية: " + w.name,
    ...(at.place ? [(mode === "desk" ? "المكتب: " : "البلدية: ") + at.place] : []),
    "التوصيل " + MODES[mode] + ": " + dz(fee),
    "المجموع: " + dz(p.price + fee),
    "الدفع عند الاستلام",
  ].join("\n")) : "#";
}
$("wil").onchange = pickWilaya;
function flag(id, bad) {
  $(id === "wil" ? "err" : id + "-e").hidden = !bad;
  if (bad) $(id).setAttribute("aria-invalid", "true"); else $(id).removeAttribute("aria-invalid");
  return bad;
}
$("send").onclick = (e) => {
  if (flag("wil", $("wil").value === "")) { e.preventDefault(); $("wil").focus(); return; }
  fbq("track", "Contact", { content_name: model.name, content_category: picked("type") });
  // Order prepared for WhatsApp, which does not report whether the message was then sent.
  fbq("track", "Lead", { content_name: model.name, content_category: picked("type"), value: item().price, currency: "DZD" });
};

const phoneOk = (v) => /^0[567]\d{8}$/.test(v.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s().\-]/g, "").replace(/^(\+|00)213/, "0").replace(/^00/, "0"));
const bad = {
  wil: () => $("wil").value === "",
  place: () => !$("placeF").hidden && $("place").value === "",
  name: () => $("name").value.trim().length < 2,
  phone: () => !phoneOk($("phone").value),
  address: () => picked("mode") === "home" && $("address").value.trim().length < 3,
};
for (const id of ["name", "phone", "address"]) $(id).oninput = () => { if ($(id).hasAttribute("aria-invalid")) flag(id, bad[id]()); };

$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (sending) return;
  sending = true;
  await loading; // the commune list may still be on its way
  sending = false;
  const wrong = Object.keys(bad).filter((id) => flag(id, bad[id]()));
  if (wrong.length) { $(wrong[0]).focus(); return; }
  const m = model, id = orderId, type = picked("type"), price = item().price;
  const order = {
    id, model: m.name, type, wilaya: D.delivery[$("wil").value].name, mode: picked("mode"),
    name: $("name").value, phone: $("phone").value, address: $("address").value, ...chosen(), website: $("website").value,
  };
  sending = true;
  $("submit").disabled = true;
  $("submit").textContent = "راه يتسجّل...";
  $("fail").hidden = true;
  let r = {};
  try {
    const res = await fetch("/api/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(order), signal: AbortSignal.timeout?.(20000) });
    r = await res.json();
  } catch { /* offline or timed out: handled below, and the same id makes a retry safe */ }
  sending = false;
  $("submit").disabled = false;
  $("submit").textContent = "أكّد الطلب";
  if (!r.number) {
    $("fail").textContent = r.error === "many" ? "درت بزاف طلبات بهذا الرقم. كلّمنا في واتساب." : "ما قدرناش نأكدو الطلب، شوف الكونيكسيون وعاود اضغط. ما يتسجلش مرتين.";
    $("fail").hidden = false;
    return;
  }
  // Only a saved order counts as a purchase. eventID stops Meta counting it twice.
  fbq("track", "Purchase", { content_name: m.name, content_category: type, content_type: "product", value: price, currency: "DZD" }, { eventID: id });
  $("d-n").textContent = r.number;
  $("d-m").replaceChildren(el("bdi", { dir: "ltr" }, m.name));
  $("d-t").textContent = type;
  $("d-p").textContent = order.phone;
  $("d-s").textContent = dz(r.total);
  $("d-w").href = wa("السلام عليكم، بخصوص الطلب رقم " + r.number);
  $("form").hidden = true;
  $("done").hidden = false;
  $("dlg").scrollTop = 0;
  $("done").focus();
};
$("ok").onclick = () => $("dlg").close();
$("d-w").onclick = () => fbq("track", "Contact", { content_name: "after order" });
$("miss").onclick = () => fbq("track", "Contact", { content_name: "ما لقيتش موديلي" });
$("foot").href = wa("السلام عليكم");
$("foot").onclick = () => fbq("track", "Contact", { content_name: "footer" });
$("x").onclick = () => $("dlg").close();
$("dlg").onclick = (e) => { if (e.target === $("dlg")) $("dlg").close(); };
choose(product);
