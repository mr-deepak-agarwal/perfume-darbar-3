// Server-only order storage (Supabase, service-role key). Never import this from a client component.
// Without SUPABASE_SERVICE_ROLE_KEY the store still works (orders are emailed but not saved).
import { createClient } from "@supabase/supabase-js";
import type { Order, OrderStatus } from "./orderTypes";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
export const dbEnabled = () => !!(url() && key());
const db = () => createClient(url()!, key()!, { auth: { persistSession: false } });

const SELECT = "id, order_number, status, payment_method, shipping_address, subtotal, prepaid_discount, shipping_fee, total, created_at, customer_email, customer_phone, whatsapp_optin, courier, awb, tracking_url, order_items(product_name, variant_id, variant_label, quantity, unit_price, products(slug))";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(r: any): Order {
  return {
    number: r.order_number, status: r.status, email: r.customer_email ?? "", phone: r.customer_phone ?? "", whatsappOptIn: !!r.whatsapp_optin,
    payment: r.payment_method, address: r.shipping_address, subtotal: r.subtotal, prepaidOff: r.prepaid_discount, shipping: r.shipping_fee, total: r.total,
    courier: r.courier ?? undefined, awb: r.awb ?? undefined, trackingUrl: r.tracking_url ?? undefined, createdAt: r.created_at,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lines: (r.order_items ?? []).map((i: any) => ({ slug: i.products?.slug ?? "", name: i.product_name, variantId: i.variant_id, variant: i.variant_label, qty: i.quantity, price: i.unit_price })),
  };
}

export async function createOrder(o: Omit<Order, "number" | "createdAt" | "status">): Promise<Order> {
  const c = db();
  const slugs = [...new Set(o.lines.map((l) => l.slug))];
  const { data: prods, error: pe } = await c.from("products").select("id, slug").in("slug", slugs);
  if (pe) throw new Error(`products lookup failed: ${pe.message}`);
  const idOf = new Map((prods ?? []).map((p) => [p.slug as string, p.id as string]));
  if (slugs.some((s) => !idOf.has(s))) throw new Error("A product in this order is not in the database. Run supabase/seed.sql.");
  const { data: row, error } = await c.from("orders").insert({
    status: "pending", payment_method: o.payment, shipping_address: o.address, subtotal: o.subtotal, prepaid_discount: o.prepaidOff, shipping_fee: o.shipping, total: o.total,
    customer_email: o.email, customer_phone: o.phone, whatsapp_optin: o.whatsappOptIn,
  }).select("id, order_number, created_at").single();
  if (error || !row) throw new Error(`order insert failed: ${error?.message}`);
  const { error: ie } = await c.from("order_items").insert(o.lines.map((l) => ({ order_id: row.id, product_id: idOf.get(l.slug), product_name: l.name, variant_id: l.variantId, variant_label: l.variant, quantity: l.qty, unit_price: l.price })));
  if (ie) { await c.from("orders").delete().eq("id", row.id); throw new Error(`order items insert failed: ${ie.message}`); }
  return { ...o, number: row.order_number, status: "pending", createdAt: row.created_at };
}

export async function getOrder(number: string): Promise<Order | null> {
  const { data, error } = await db().from("orders").select(SELECT).eq("order_number", number).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data) : null;
}
export async function listOrders(limit = 60): Promise<Order[]> {
  const { data, error } = await db().from("orders").select(SELECT).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map(fromRow);
}
export async function updateOrder(number: string, p: { status: OrderStatus; courier?: string; awb?: string; trackingUrl?: string }): Promise<Order | null> {
  const patch: Record<string, unknown> = { status: p.status, status_updated_at: new Date().toISOString() };
  if (p.courier !== undefined) patch.courier = p.courier || null;
  if (p.awb !== undefined) patch.awb = p.awb || null;
  if (p.trackingUrl !== undefined) patch.tracking_url = p.trackingUrl || null;
  const { error } = await db().from("orders").update(patch).eq("order_number", number);
  if (error) throw new Error(error.message);
  return getOrder(number);
}
