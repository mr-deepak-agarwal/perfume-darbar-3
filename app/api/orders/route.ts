import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { getCatalog } from "@/lib/catalog";
import { findProduct, variantLabel } from "@/lib/products";
import { FREE_SHIP, SHIP_FEE, PREPAID_OFF, COD_MAX } from "@/lib/offers";
import { createOrder, dbEnabled } from "@/lib/ordersDb";
import { notifyOrder } from "@/lib/notify";
import type { Order, OrderLine } from "@/lib/orderTypes";

export const runtime = "nodejs";
export const maxDuration = 30;
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status = 422) => NextResponse.json({ error }, { status });

// POST /api/orders: prices the cart on the server (never trusts browser prices), saves the order, sends email + WhatsApp.
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return fail("Invalid request", 400); }
  const email = str(b.email, 160).toLowerCase(), phone = str(b.phone, 20);
  const address = { first: str(b.first, 80), last: str(b.last, 80), line1: str(b.line1), city: str(b.city, 80), state: str(b.state, 80), pin: str(b.pin, 6), country: str(b.country, 60) || "India" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address");
  if (!/^[+0-9 ()-]{10,15}$/.test(phone)) return fail("Enter a valid phone number");
  if (!address.first || !address.last || address.line1.length < 3 || !address.city || !address.state || !/^\d{6}$/.test(address.pin)) return fail("Please complete the delivery address");
  const payment = b.payment === "cod" || b.payment === "card" ? b.payment : "upi";
  const raw = Array.isArray(b.lines) ? b.lines.slice(0, 50) : [];
  if (!raw.length) return fail("Your cart is empty");

  const catalog = await getCatalog();
  const lines: OrderLine[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const p = findProduct(catalog, str(r.slug, 120));
    const v = p?.variants.find((x) => x.id === r.v);
    const qty = Number(r.qty);
    if (!p || !v) return fail("An item in your cart is no longer available");
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) return fail("Invalid quantity");
    lines.push({ slug: p.slug, name: p.name, variantId: v.id, variant: variantLabel(v), qty, price: v.price });
  }
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const shipping = subtotal >= FREE_SHIP ? 0 : SHIP_FEE;
  if (payment === "cod" && subtotal + shipping > COD_MAX) return fail(`Cash on delivery is available up to ₹${COD_MAX.toLocaleString("en-IN")} only`);
  const prepaidOff = payment === "cod" ? 0 : PREPAID_OFF;
  const base = { email, phone, whatsappOptIn: b.whatsappOptIn === true, payment, address, lines, subtotal, prepaidOff, shipping, total: Math.max(subtotal - prepaidOff + shipping, 0) } as Omit<Order, "number" | "createdAt" | "status">;

  let order: Order;
  try {
    order = dbEnabled() ? await createOrder(base) : { ...base, number: "PD" + randomInt(100000, 999999), status: "pending", createdAt: new Date().toISOString() };
  } catch (e) {
    console.error("[orders] create failed:", e instanceof Error ? e.message : e);
    return fail("We couldn't save your order. Please try again or message us on WhatsApp.", 500);
  }
  const n = await notifyOrder(order, "pending");
  return NextResponse.json({ number: order.number, k: phone.replace(/\D/g, "").slice(-4), email: n.email.ok ? "sent" : "off", whatsapp: n.whatsapp.ok ? "sent" : "off", saved: dbEnabled() });
}
