// Order notifications: email via Resend + WhatsApp via the Meta WhatsApp Cloud API. Server-only.
// Each channel is skipped (not failed) when its env vars are missing, so the store works without them.
import { renderEmail } from "./emailTemplates";
import { SITE_URL } from "./site";
import type { Order, OrderStatus } from "./orderTypes";

export type Result = { ok: boolean; skipped?: string; error?: string; id?: string };
export const emailEnabled = () => !!process.env.RESEND_API_KEY?.trim();
export const whatsappEnabled = () => !!(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
const timeout = () => AbortSignal.timeout(9000);

export async function sendEmail(p: { to: string; subject: string; html: string; text: string; bcc?: string }): Promise<Result> {
  if (!emailEnabled()) return { ok: false, skipped: "RESEND_API_KEY not set" };
  try {
    const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
      method: "POST", signal: timeout(),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Perfume Darbar <onboarding@resend.dev>", to: [p.to], subject: p.subject, html: p.html, text: p.text, reply_to: process.env.EMAIL_REPLY_TO ?? "care@perfumedarbar.com", ...(p.bcc ? { bcc: [p.bcc] } : {}) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: `Resend ${res.status}: ${body?.message ?? JSON.stringify(body)}` };
    return { ok: true, id: body.id };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

// Indian mobile numbers to E.164 digits (no +): 9876543210 -> 919876543210
export function toWhatsAppNumber(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "91" + d;
  return /^\d{11,15}$/.test(d) ? d : null;
}

// WhatsApp message templates must be created and approved in Meta Business Manager (names + wording in README).
const WA_TEMPLATE: Record<OrderStatus, string> = { pending: "pd_order_confirmed", packed: "pd_order_packed", shipped: "pd_order_shipped", out_for_delivery: "pd_out_for_delivery", delivered: "pd_order_delivered", cancelled: "pd_order_cancelled" };
const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
export const trackUrl = (o: Order) => `${SITE_URL}/order/${o.number}?k=${o.phone.replace(/\D/g, "").slice(-4)}`;

function waParams(o: Order, e: OrderStatus): string[] {
  const first = o.address.first || "there";
  switch (e) {
    case "pending": return [first, o.number, rupees(o.total), trackUrl(o)];
    case "shipped": return [first, o.number, o.courier || "our courier partner", o.trackingUrl || trackUrl(o)];
    default: return [first, o.number];
  }
}
export async function sendWhatsApp(o: Order, e: OrderStatus): Promise<Result> {
  if (!whatsappEnabled()) return { ok: false, skipped: "WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID not set" };
  if (!o.whatsappOptIn) return { ok: false, skipped: "customer did not opt in to WhatsApp" };
  const to = toWhatsAppNumber(o.phone);
  if (!to) return { ok: false, error: `invalid phone: ${o.phone}` };
  try {
    const base = process.env.WHATSAPP_API_BASE ?? "https://graph.facebook.com/v21.0";
    const res = await fetch(`${base}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST", signal: timeout(),
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template: { name: WA_TEMPLATE[e], language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" }, components: [{ type: "body", parameters: waParams(o, e).map((text) => ({ type: "text", text })) }] } }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: `WhatsApp ${res.status}: ${body?.error?.message ?? JSON.stringify(body)}` };
    return { ok: true, id: body?.messages?.[0]?.id };
  } catch (err) { return { ok: false, error: err instanceof Error ? err.message : String(err) }; }
}

// Send the email and the WhatsApp message for an order event, in parallel. Never throws.
export async function notifyOrder(o: Order, e: OrderStatus): Promise<{ email: Result; whatsapp: Result }> {
  const mail = renderEmail(o, e);
  const [email, whatsapp] = await Promise.all([
    o.email ? sendEmail({ to: o.email, ...mail, bcc: e === "pending" ? process.env.OWNER_EMAIL : undefined }) : Promise.resolve<Result>({ ok: false, skipped: "no email" }),
    sendWhatsApp(o, e),
  ]);
  if (!email.ok && !email.skipped) console.error(`[notify] email ${o.number} ${e}:`, email.error);
  if (!whatsapp.ok && !whatsapp.skipped) console.error(`[notify] whatsapp ${o.number} ${e}:`, whatsapp.error);
  return { email, whatsapp };
}
