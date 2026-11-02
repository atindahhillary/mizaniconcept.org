import test from "node:test";
import assert from "node:assert/strict";
import { quote } from "../api/_quote.js";
import handler from "../api/pay.js";

const res = () => ({ code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const good = { ref: "MZ-261102-AB12", email: "a@example.com", name: "A B", phone: "+254700000000", items: [{ slug: "beaded-converse", option: "42", qty: 2 }, { slug: "friendship-bracelets", qty: 1 }] };

test("quote prices from the product list", () => {
  const q = quote(good.items);
  assert.equal(q.usd, 265); // 2 x $120 + $25
  assert.equal(q.kes, 34450);
});

test("quote rejects bad carts", () => {
  assert.throws(() => quote([]), /empty/);
  assert.throws(() => quote([{ slug: "nope", qty: 1 }]), /no longer available/);
  assert.throws(() => quote([{ slug: "beaded-converse", option: "99", qty: 1 }]), /size/i);
  assert.throws(() => quote([{ slug: "beaded-hat", qty: 0 }]), /quantity/);
  assert.throws(() => quote([{ slug: "african-attire", option: "M", qty: 1 }]), /from/);
  assert.throws(() => quote([{ slug: "fleece-blanket", qty: 1 }]), /name/i);
});

test("no key means card payments are off", async () => {
  delete process.env.PAYSTACK_SECRET_KEY;
  const r = res();
  await handler({ method: "POST", body: good }, r);
  assert.equal(r.code, 503);
});

test("with a key it starts a Paystack session for the server-side amount", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_dummy";
  let sent;
  globalThis.fetch = async (url, o) => { sent = { url, o, body: JSON.parse(o.body) }; return { ok: true, json: async () => ({ status: true, data: { authorization_url: "https://checkout.paystack.com/x" } }) }; };
  const r = res();
  await handler({ method: "POST", body: { ...good, amount: 1 } }, r); // a browser-supplied amount is ignored
  assert.equal(r.code, 200);
  assert.equal(r.body.url, "https://checkout.paystack.com/x");
  assert.equal(sent.body.amount, 3445000);
  assert.equal(sent.body.currency, "KES");
  assert.ok(sent.body.reference.startsWith("MZ-261102-AB12-"));
  assert.equal(sent.o.headers.Authorization, "Bearer sk_test_dummy");
  assert.ok(!JSON.stringify(r.body).includes("sk_test"));
});

test("gateway failure gives a safe message", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_dummy";
  globalThis.fetch = async () => ({ ok: false, json: async () => ({ status: false, message: "secret detail" }) });
  const r = res();
  await handler({ method: "POST", body: good }, r);
  assert.equal(r.code, 502);
  assert.ok(!r.body.error.includes("secret detail"));
});

test("bad order details are rejected", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_dummy";
  const r = res();
  await handler({ method: "POST", body: { ...good, ref: "hack" } }, r);
  assert.equal(r.code, 422);
});
