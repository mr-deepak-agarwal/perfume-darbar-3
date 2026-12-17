import Link from "next/link";
import { money, variantOf, variantLabel, findProduct } from "@/lib/products";
import { getCatalog } from "@/lib/catalog";
import { dbEnabled, getOrder } from "@/lib/ordersDb";
import { PROGRESS, STATUS_LABEL, progressIndex } from "@/lib/orderTypes";
import { WHATSAPP_DISPLAY, waLink } from "@/lib/site";
export const metadata = { title: "Your order | Perfume Darbar", robots: { index: false } };

// Demo orders, shown only while orders are not being saved (no SUPABASE_SERVICE_ROLE_KEY).
const known: Record<string, { stage: number; date: string; items: { slug: string; v: string }[] }> = {
  PD482913: { stage: 3, date: "28 Sep 2026", items: [{ slug: "smoked-pineapple", v: "p50" }] },
  PD471204: { stage: 2, date: "11 Sep 2026", items: [{ slug: "persian-rose", v: "p30" }, { slug: "deep-sea", v: "p50" }] },
  PD455880: { stage: 3, date: "02 Aug 2026", items: [{ slug: "imperial-oud", v: "p50" }] },
};
const Timeline = ({ at, labels }: { at: number; labels: string[] }) => (
  <ol className="mt-8 grid grid-cols-4 gap-2">{labels.map((s, i) => <li key={s}><div className={`h-1.5 rounded-full ${i <= at ? "bg-plum" : "bg-line"}`} /><p className={`mt-2 text-xs ${i === at ? "font-semibold" : "text-ink/50"}`}>{s}</p></li>)}</ol>
);

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const id = (await params).id;
  const { k } = await searchParams;

  if (dbEnabled()) {
    const o = /^PD\d{4,9}$/.test(id) ? await getOrder(id).catch(() => null) : null;
    const ok = !!o && !!k && o.phone.replace(/\D/g, "").endsWith(k.trim());
    if (!o || !ok) return (
      <div className="mx-auto max-w-md px-5 py-20"><h1 className="text-4xl">Order {id}</h1>
        <p className="mt-3 text-ink/70">{k ? "We couldn't find an order with those details." : "To see this order, enter the last 4 digits of the phone number you used."}</p>
        <form className="mt-6 space-y-4" method="get"><input name="k" required className="field" placeholder="Last 4 digits of your phone" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" aria-label="Last 4 digits of your phone number" /><button className="btn w-full">View order</button></form>
        <p className="mt-6 text-sm text-ink/60">Need help? <a className="underline underline-offset-4" href={waLink(`Hi Perfume Darbar, about my order ${id}`)} target="_blank" rel="noopener noreferrer">WhatsApp {WHATSAPP_DISPLAY}</a></p></div>
    );
    const a = o.address;
    return (<div className="mx-auto max-w-2xl px-5 py-14"><Link href="/track-order" className="text-sm underline underline-offset-4">Track another order</Link>
      <h1 className="mt-4 text-4xl">Order {o.number}</h1><p className="mt-1 text-ink/60">Placed {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · {STATUS_LABEL[o.status]}</p>
      {o.status === "cancelled" ? <p className="mt-8 rounded-xl bg-white p-5 text-sm">This order was cancelled. Questions? <a className="underline underline-offset-4" href={waLink(`Hi Perfume Darbar, about my order ${o.number}`)} target="_blank" rel="noopener noreferrer">WhatsApp us</a>.</p>
        : <Timeline at={progressIndex(o.status)} labels={PROGRESS.map((s) => STATUS_LABEL[s])} />}
      {o.status === "out_for_delivery" && <p className="mt-4 text-sm font-semibold text-plum">Out for delivery today. Please keep your phone handy.</p>}
      {(o.courier || o.awb) && <p className="mt-4 rounded-xl bg-white p-4 text-sm">{o.courier && <>Courier: <strong>{o.courier}</strong><br /></>}{o.awb && <>Tracking number: <strong>{o.awb}</strong><br /></>}{o.trackingUrl && <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline underline-offset-4">Track with the courier</a>}</p>}
      <ul className="mt-8 divide-y divide-line rounded-2xl bg-white">{o.lines.map((l, i) => <li key={i} className="flex justify-between px-5 py-4 text-sm"><span>{l.name} <span className="text-ink/50">· {l.variant} × {l.qty}</span></span><span>{money(l.price * l.qty)}</span></li>)}
        <li className="flex justify-between px-5 py-4 font-semibold"><span>{o.payment === "cod" ? "To pay on delivery" : "Total"}</span><span>{money(o.total)}</span></li></ul>
      <p className="mt-6 text-sm text-ink/70">Delivering to {a.first} {a.last}, {a.line1}, {a.city}, {a.state} {a.pin}</p></div>);
  }

  // ---- demo mode ----
  const o = Object.hasOwn(known, id) ? known[id] : { stage: 1, date: "Today", items: [{ slug: "smoked-pineapple", v: "p50" }] };
  const catalog = await getCatalog();
  const items = o.items.flatMap((i) => { const p = findProduct(catalog, i.slug); return p ? [{ p, v: variantOf(p, i.v) }] : []; });
  return (<div className="mx-auto max-w-2xl px-5 py-14"><Link href="/account" className="text-sm underline underline-offset-4">My account</Link><h1 className="mt-4 text-4xl">Order {id}</h1><p className="mt-1 text-ink/60">Placed {o.date}</p>
    <Timeline at={o.stage} labels={["Order placed", "Packed", "Shipped", "Delivered"]} />
    <ul className="mt-8 divide-y divide-line rounded-2xl bg-white">{items.map(({ p, v }) => <li key={p.slug + v.id} className="flex justify-between px-5 py-4 text-sm"><Link href={`/product/${p.slug}`}>{p.name} <span className="text-ink/50">· {variantLabel(v)}</span></Link><span>{money(v.price)}</span></li>)}</ul></div>);
}
