import { NextResponse } from "next/server";
import { dbEnabled, getOrder, listOrders, updateOrder } from "@/lib/ordersDb";
import { notifyOrder } from "@/lib/notify";
import { STATUSES, type OrderStatus } from "@/lib/orderTypes";

export const runtime = "nodejs";
export const maxDuration = 30;
const deny = (req: Request) => {
  const t = process.env.ADMIN_TOKEN?.trim();
  if (!t) return NextResponse.json({ error: "ADMIN_TOKEN is not set on the server" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${t}`) return NextResponse.json({ error: "Wrong admin token" }, { status: 401 });
  if (!dbEnabled()) return NextResponse.json({ error: "Orders are not being saved: set SUPABASE_SERVICE_ROLE_KEY" }, { status: 503 });
  return null;
};

export async function GET(req: Request) {
  const d = deny(req); if (d) return d;
  try { return NextResponse.json({ orders: await listOrders() }); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "failed" }, { status: 500 }); }
}

// POST { number, status, courier?, awb?, trackingUrl?, notify? }: moves an order to a new status and (by default) emails + WhatsApps the customer.
export async function POST(req: Request) {
  const d = deny(req); if (d) return d;
  const b = await req.json().catch(() => null) as { number?: string; status?: string; courier?: string; awb?: string; trackingUrl?: string; notify?: boolean } | null;
  if (!b?.number || !STATUSES.includes(b.status as OrderStatus)) return NextResponse.json({ error: "number and a valid status are required" }, { status: 400 });
  if (b.trackingUrl && !/^https?:\/\//i.test(b.trackingUrl)) return NextResponse.json({ error: "Tracking link must start with http:// or https://" }, { status: 400 });
  try {
    if (!(await getOrder(b.number))) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    const order = await updateOrder(b.number, { status: b.status as OrderStatus, courier: b.courier?.trim(), awb: b.awb?.trim(), trackingUrl: b.trackingUrl?.trim() });
    const n = b.notify === false || !order ? null : await notifyOrder(order, b.status as OrderStatus);
    return NextResponse.json({ order, notified: n && { email: n.email, whatsapp: n.whatsapp } });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "failed" }, { status: 500 }); }
}
