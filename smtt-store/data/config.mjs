// Everything the shop owner may change lives here and in the files beside it.
import black from "./models.mjs";
import ring from "./ring-models.mjs";

export default {
  storeName: "Sarih Shop",
  whatsapp: "213563286169", // 0563286169
  pixelId: "1117151633587369", // "ayoub 16"
  // Shown in this order. Each case has its own price and its own list of phones.
  products: [
    { id: "ring", name: "أنتيشوك شفاف بالحلقة", short: "شفاف بالحلقة", tag: "جديد", label: "SMTT transparent anneau", price: 2400, color: "شفاف وأسود", hex: "#8b8890", img: "/ring-1.webp", alt: "غلاف شفاف مطفي بحواف سوداء وحلقة سوداء", models: ring },
    // label: what the parcel slip says.  was: the name open tabs may still send from before there were two cases
    { id: "black", name: "أنتيشوك أسود", was: "أنتيشوك", short: "أسود", label: "SMTT noir", price: 1600, color: "أسود", hex: "#1b1b1d", img: "/case-1.webp", alt: "غلاف SMTT أسود مطفي", models: black },
  ],
};
