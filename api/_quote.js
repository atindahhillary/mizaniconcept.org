// Price a cart on the server from the product list, never from browser-supplied amounts.
import products from "../src/data/products.json" with { type: "json" };

// shortcut: fixed KES rate, same 130 as src/assets/cart.js; move to a live rate if the gap matters.
export const KES_RATE = 130;
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));

export function quote(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) throw new Error("Your cart is empty or too large.");
  let usd = 0;
  const lines = items.map((i) => {
    const p = bySlug[i?.slug];
    if (!p) throw new Error("An item in your cart is no longer available.");
    const qty = Number(i.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("Please check the quantity of each item.");
    if (p.priceFrom) throw new Error(`${p.name} is priced "from", so we confirm its final price first. Please pay by M-Pesa or bank transfer.`);
    if (p.option && !p.option.values.includes(i.option)) throw new Error(`Please choose a ${p.option.label.toLowerCase()} for ${p.name}.`);
    const name = typeof i.personalise === "string" ? i.personalise.trim() : "";
    if (p.personalise && (!name || name.length > 30)) throw new Error(`Please add the name to embroider on ${p.name}.`);
    usd += p.price * qty;
    return `${qty} x ${p.name}${i.option ? ` (${i.option})` : ""}${name ? ` (Name: ${name})` : ""}`;
  });
  return { usd, kes: Math.round(usd * KES_RATE), lines };
}
