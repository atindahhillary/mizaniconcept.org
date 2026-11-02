// Starts a Paystack card checkout for a cart. The secret key lives only in the Vercel
// environment variable PAYSTACK_SECRET_KEY; card numbers are typed on Paystack's page, never here.
import { quote } from "./_quote.js";

const SITE = "https://mizaniconcept.org";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return res.status(503).json({ error: "Card payments are not switched on yet." });

  const { ref, email, name, phone, items } = req.body || {};
  if (!/^MZ-\d{6}-[A-Z0-9]{4}$/.test(String(ref)) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email))) {
    return res.status(422).json({ error: "Missing order details." });
  }
  let q;
  try { q = quote(items); } catch (e) { return res.status(422).json({ error: e.message }); }

  try {
    const r = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        amount: q.kes * 100, // Paystack counts in the smallest unit (cents)
        currency: "KES",
        reference: `${ref}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`, // unique per attempt
        callback_url: `${SITE}/checkout`,
        metadata: {
          order_ref: ref,
          custom_fields: [
            { display_name: "Order", variable_name: "order_ref", value: ref },
            { display_name: "Customer", variable_name: "customer", value: `${String(name || "").slice(0, 80)} ${String(phone || "").slice(0, 30)}`.trim() },
            { display_name: "Items", variable_name: "items", value: q.lines.join("; ").slice(0, 400) },
          ],
        },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.status || !j.data?.authorization_url) throw new Error("gateway refused");
    return res.status(200).json({ url: j.data.authorization_url });
  } catch {
    return res.status(502).json({ error: "We could not start the card payment just now." });
  }
}
