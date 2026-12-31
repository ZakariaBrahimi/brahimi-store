// Phones for the clear case with the ring, from the supplier's sheet (IP170PROMAX read as iPhone 17 Pro Max).
// The same phone must be spelled as in models.mjs, so the order form can offer both cases.
const l = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
export default [
  { brand: "iPhone", alias: "apple", models: l(`iPhone 17 Pro Max, iPhone 17 Pro, iPhone 17, iPhone 16 Pro Max, iPhone 16 Plus, iPhone 15 Pro Max, iPhone 15 Plus, iPhone 15, iPhone 14 Pro Max, iPhone 14 Pro, iPhone 14 Plus, iPhone 13 Pro Max, iPhone 13 Pro, iPhone 13, iPhone 12 Pro, iPhone 12, iPhone 11 Pro Max, iPhone 11 Pro, iPhone 11`) },
  { brand: "Samsung", alias: "galaxy", models: l(`Galaxy S26 Ultra, Galaxy S26+, Galaxy S26, Galaxy S26 FE, Galaxy S25 Ultra, Galaxy S25+, Galaxy S25, Galaxy S25 FE, Galaxy S24 Ultra, Galaxy S24+, Galaxy S24, Galaxy S24 FE, Galaxy S23 Ultra, Galaxy S23+, Galaxy S23, Galaxy S23 FE, Galaxy S22 Ultra, Galaxy S22+, Galaxy S22, Galaxy S21 Ultra, Galaxy S21+, Galaxy S21, Galaxy A57, Galaxy A56, Galaxy A55, Galaxy A17, Galaxy A16`) },
  { brand: "Xiaomi", alias: "mi", models: l(`Xiaomi 17 Pro Max, Xiaomi 17 Pro, Xiaomi 15 Ultra`) },
  { brand: "Honor", alias: "", models: l(`Honor 600 Pro Global, Honor 600 Global`) },
  { brand: "Pixel", alias: "google", models: l(`Pixel 11 Pro XL, Pixel 11 Pro, Pixel 11, Pixel 10 Pro XL, Pixel 10 Pro, Pixel 10, Pixel 10a, Pixel 9 Pro XL, Pixel 9 Pro, Pixel 9, Pixel 9a, Pixel 8, Pixel 8a`) },
  { brand: "OnePlus", alias: "1plus", models: l(`OnePlus 15, OnePlus 13R, OnePlus Ace 6T`) },
];
