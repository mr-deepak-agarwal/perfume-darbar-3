// Order emails: one branded, table-based HTML layout (works in Gmail / Outlook / Apple Mail) plus a plain-text copy.
import { SITE_URL, SUPPORT_EMAIL, WHATSAPP_DISPLAY, waLink } from "./site";
import { PROGRESS, STATUS_LABEL, progressIndex, type Order, type OrderStatus } from "./orderTypes";

const GOLD = "#d7b46a", DEEP = "#082822", EMERALD = "#0e3b33", CREAM = "#f7ece8", INK = "#1e1410", LINE = "#e6d3ca";
const FONT = "Georgia,'Times New Roman',serif", SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const orderUrl = (o: Order) => `${SITE_URL}/order/${o.number}?k=${o.phone.replace(/\D/g, "").slice(-4)}`;

type Copy = { subject: string; pre: string; kicker: string; headline: string; body: string; cta: [string, string]; banner?: string };
function copy(o: Order, e: OrderStatus): Copy {
  const first = o.address.first || "there";
  const track: [string, string] = ["Track your order", o.trackingUrl && e === "shipped" ? o.trackingUrl : orderUrl(o)];
  const cod = o.payment === "cod" ? ` Please keep ${inr(o.total)} ready for cash on delivery.` : "";
  switch (e) {
    case "pending": return { subject: `Order confirmed: ${o.number}`, pre: `Thank you, ${first}. We're getting your order ready.`, kicker: "Order confirmed", headline: `Thank you, ${first}!`, body: "We've received your order and are getting it ready. You'll hear from us again when it's packed and on its way.", cta: track };
    case "packed": return { subject: `Your order ${o.number} is packed`, pre: "Packed and ready to ship.", kicker: "Packed", headline: "Your order is packed", body: "Everything is checked, sealed and ready for the courier. We'll message you the moment it ships.", cta: track };
    case "shipped": return { subject: `Your order ${o.number} is on its way`, pre: "It's on its way to you.", kicker: "Shipped", headline: "Your order is on its way", body: `Your parcel has been handed to ${o.courier || "our courier partner"}.${o.awb ? ` Tracking number: ${o.awb}.` : ""}`, cta: track };
    case "out_for_delivery": return { subject: `Out for delivery: ${o.number}`, pre: "Arriving today. Keep your phone handy.", kicker: "Out for delivery", headline: "Arriving today", body: `Your order is out for delivery. The courier may call you, so please keep your phone handy.${cod}`, cta: track };
    case "delivered": return { subject: "Knock knock! Your order has been delivered", pre: `Order ${o.number} has been delivered.`, kicker: "Delivered", headline: "Your order has been delivered", body: `We hope you love it, ${first}. If anything isn't right, just reply to this email or message us on WhatsApp and we'll sort it out.`, cta: ["Shop again", `${SITE_URL}/shop`], banner: "DELIVERED" };
    case "cancelled": return { subject: `Your order ${o.number} was cancelled`, pre: "Your order has been cancelled.", kicker: "Cancelled", headline: "Your order was cancelled", body: "This order has been cancelled. If you didn't ask for this, or if you've already paid online, reply to this email or message us on WhatsApp and we'll help right away.", cta: ["Browse perfumes", `${SITE_URL}/shop`] };
  }
}

const button = (label: string, href: string) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px auto 4px"><tr><td style="background:${GOLD};border-radius:2px"><a href="${href}" style="display:inline-block;padding:14px 32px;font:600 15px ${SANS};color:${INK};text-decoration:none">${esc(label)}</a></td></tr></table>`;

function progress(e: OrderStatus) {
  if (e === "cancelled") return "";
  const at = progressIndex(e);
  const cells = PROGRESS.map((s, i) => `<td align="center" style="padding:0 3px"><div style="height:5px;border-radius:3px;background:${i <= at ? EMERALD : LINE}"></div><div style="font:${i === at ? "600" : "400"} 11px ${SANS};color:${i === at ? INK : "#8a7d74"};padding-top:7px">${STATUS_LABEL[s]}</div></td>`).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 6px"><tr>${cells}</tr></table>`;
}

function items(o: Order) {
  const rows = o.lines.map((l) => `<tr><td style="padding:11px 0;border-bottom:1px solid ${LINE};font:14px ${SANS};color:${INK}">${esc(l.name)}<br><span style="color:#8a7d74;font-size:12px">${esc(l.variant)} × ${l.qty}</span></td><td align="right" style="padding:11px 0;border-bottom:1px solid ${LINE};font:14px ${SANS};color:${INK};white-space:nowrap">${inr(l.price * l.qty)}</td></tr>`).join("");
  const tot = (a: string, b: string, bold = false) => `<tr><td style="padding:5px 0;font:${bold ? "600 15px" : "13px"} ${SANS};color:${bold ? INK : "#6b5d54"}">${a}</td><td align="right" style="padding:5px 0;font:${bold ? "600 15px" : "13px"} ${SANS};color:${bold ? INK : "#6b5d54"}">${b}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${rows}
    <tr><td colspan="2" style="padding-top:10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tot("Subtotal", inr(o.subtotal))}${o.prepaidOff ? tot("Online payment offer", "−" + inr(o.prepaidOff)) : ""}${tot("Shipping", o.shipping ? inr(o.shipping) : "Free")}${tot(o.payment === "cod" ? "To pay on delivery" : "Total", inr(o.total), true)}</table></td></tr></table>`;
}

function address(o: Order) {
  const a = o.address;
  return `<p style="margin:0;font:13px/1.6 ${SANS};color:#6b5d54"><strong style="color:${INK}">Delivering to</strong><br>${esc(a.first)} ${esc(a.last)}<br>${esc(a.line1)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pin)}<br>${esc(a.country)}</p>`;
}

export function renderEmail(o: Order, e: OrderStatus): { subject: string; html: string; text: string } {
  const c = copy(o, e);
  const showItems = e === "pending" || e === "cancelled";
  const banner = c.banner ? `<tr><td align="center" style="background:${GOLD};padding:30px 20px"><div style="font:400 44px/1 ${FONT};letter-spacing:6px;color:${DEEP}">${c.banner}</div><div style="font:600 12px ${SANS};letter-spacing:3px;color:${DEEP};padding-top:10px">ORDER ${esc(o.number)}</div></td></tr>` : "";
  const trackBox = e === "shipped" && (o.courier || o.awb) ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;background:${CREAM};border-radius:4px"><tr><td style="padding:14px 18px;font:13px/1.7 ${SANS};color:${INK}">${o.courier ? `<strong>Courier:</strong> ${esc(o.courier)}<br>` : ""}${o.awb ? `<strong>Tracking number:</strong> ${esc(o.awb)}` : ""}</td></tr></table>` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#ece3df"><span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.pre)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece3df"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:6px;overflow:hidden">
<tr><td align="center" style="background:${DEEP};padding:26px 20px"><a href="${SITE_URL}"><img src="${SITE_URL}/brand/email-logo.png" width="230" alt="Perfume Darbar" style="display:block;border:0;height:auto"></a></td></tr>
<tr><td style="height:2px;background:${GOLD};font-size:0;line-height:0">&nbsp;</td></tr>
${banner}
<tr><td style="padding:34px 34px 10px;text-align:center">
<div style="font:600 11px ${SANS};letter-spacing:3px;text-transform:uppercase;color:#a8741f">${esc(c.kicker)}</div>
<h1 style="margin:10px 0 0;font:400 30px/1.2 ${FONT};color:${INK}">${esc(c.headline)}</h1>
<p style="margin:14px 0 0;font:15px/1.65 ${SANS};color:#5d5048">${esc(c.body)}</p>
${trackBox}${progress(e)}${button(c.cta[0], c.cta[1])}
<p style="margin:10px 0 0;font:12px ${SANS};color:#8a7d74">Order ${esc(o.number)}</p>
</td></tr>
${showItems ? `<tr><td style="padding:14px 34px 6px">${items(o)}</td></tr>` : ""}
<tr><td style="padding:18px 34px 26px">${address(o)}</td></tr>
<tr><td align="center" style="background:${CREAM};padding:22px 24px"><p style="margin:0;font:13px/1.7 ${SANS};color:#5d5048">Questions? Chat with us on <a href="${waLink(`Hi Perfume Darbar, about my order ${o.number}`)}" style="color:#a8741f;font-weight:600">WhatsApp ${WHATSAPP_DISPLAY}</a><br>or write to <a href="mailto:${SUPPORT_EMAIL}" style="color:#a8741f">${SUPPORT_EMAIL}</a></p></td></tr>
<tr><td align="center" style="background:${DEEP};padding:16px"><p style="margin:0;font:11px ${SANS};color:#9bb3ad">© ${new Date().getFullYear()} Perfume Darbar. Perfumes, shipped across India.</p></td></tr>
</table></td></tr></table></body></html>`;
  const lines = showItems ? "\n" + o.lines.map((l) => `- ${l.name}, ${l.variant} x ${l.qty}: ${inr(l.price * l.qty)}`).join("\n") + `\nTotal: ${inr(o.total)}\n` : "";
  const text = `${c.headline}\n\n${c.body}\n${lines}\n${c.cta[0]}: ${c.cta[1]}\n\nOrder ${o.number}\nQuestions? WhatsApp ${WHATSAPP_DISPLAY} or ${SUPPORT_EMAIL}\n\nPerfume Darbar`;
  return { subject: c.subject, html, text };
}
