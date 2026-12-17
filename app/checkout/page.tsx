"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartContext";
import { money, variantOf, variantLabel } from "@/lib/products";
import { useCatalog } from "@/components/CatalogContext";
import { FREE_SHIP, SHIP_FEE, PREPAID_OFF, COD_MAX } from "@/lib/offers";
function F({ l, ...r }: { l: string } & React.InputHTMLAttributes<HTMLInputElement>) { return <label className="block text-sm"><span className="mb-1 block font-semibold">{l}</span><input required className="field" {...r} /></label>; }
export default function Checkout() {
  const { lines, ready, subtotal, clear } = useCart();
  const { getProduct } = useCatalog();
  const router = useRouter();
  const [pay, setPay] = useState("upi");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ship = subtotal >= FREE_SHIP ? 0 : SHIP_FEE;
  // FAQ promises COD only up to ₹10,000, so enforce it here too
  const codOk = subtotal + ship <= COD_MAX;
  const method = pay === "cod" && !codOk ? "upi" : pay;
  const prepaidOff = method === "cod" ? 0 : PREPAID_OFF;
  const total = subtotal - prepaidOff + ship;
  if (!ready) return <div className="mx-auto max-w-xl px-5 py-24 text-center text-ink/50" aria-busy="true">Loading…</div>;
  if (!lines.length) return <div className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="text-4xl">Nothing to check out</h1><Link href="/shop" className="btn mt-6">Shop all perfumes</Link></div>;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; setBusy(true); setErr("");
    const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: g("email"), phone: g("phone"), first: g("first"), last: g("last"), line1: g("line1"), city: g("city"), state: g("state"), pin: g("pin"), country: g("country"), payment: method, whatsappOptIn: f.get("wa") === "on", lines: lines.map((l) => ({ slug: l.slug, v: l.v, qty: l.qty })) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't place your order. Please try again.");
      clear(); router.push(`/checkout/success?order=${data.number}&k=${data.k}&e=${data.email}&w=${data.whatsapp}`);
    } catch (x) { setErr(x instanceof Error ? x.message : "Something went wrong. Please try again."); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="text-5xl">Checkout</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          <section><h2 className="mb-4 text-2xl">Contact</h2><div className="grid gap-4 sm:grid-cols-2"><F l="Email" name="email" type="email" autoComplete="email" /><F l="Phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="[+0-9 ()-]{10,15}" title="Enter a valid phone number" /></div><label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" name="wa" defaultChecked className="mt-1 h-4 w-4 accent-[#0e3b33]" /><span>Send my order updates on WhatsApp too (packed, shipped, delivered). We only message you about your order.</span></label></section>
          <section><h2 className="mb-4 text-2xl">Delivery address</h2><div className="grid gap-4 sm:grid-cols-2"><F l="First name" name="first" autoComplete="given-name" /><F l="Last name" name="last" autoComplete="family-name" /><div className="sm:col-span-2"><F l="Address" name="line1" autoComplete="street-address" /></div><F l="City" name="city" /><F l="State" name="state" /><F l="PIN code" name="pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} title="6-digit PIN code" /><F l="Country" name="country" defaultValue="India" /></div></section>
          <section><h2 className="mb-4 text-2xl">Payment</h2>
            <div className="space-y-3">{[["upi", "UPI (save ₹50)"], ["card", "Credit or debit card (save ₹50)"], ["cod", codOk ? "Cash on delivery" : "Cash on delivery (orders up to ₹10,000 only)"]].map(([v, l]) => <label key={v} className={`flex items-center gap-3 rounded-xl border bg-white p-4 text-sm ${method === v ? "border-ink" : "border-line"} ${v === "cod" && !codOk ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}><input type="radio" name="pay" checked={method === v} disabled={v === "cod" && !codOk} onChange={() => setPay(v)} className="accent-plum" />{l}</label>)}</div>
            {method === "card" && <div className="mt-4 grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><F l="Card number" inputMode="numeric" placeholder="Demo only" /></div><F l="Expiry" placeholder="MM/YY" /><F l="CVV" /></div>}
            {method === "upi" && <div className="mt-4"><F l="UPI ID" placeholder="name@bank" /></div>}
          </section>
        </div>
        <aside className="h-fit rounded-2xl bg-white p-6">
          <h2 className="text-2xl">Your order</h2>
          <ul className="mt-4 space-y-3 text-sm">{lines.map((l) => { const p = getProduct(l.slug)!; const v = variantOf(p, l.v); return <li key={l.slug + l.v} className="flex justify-between gap-3"><span>{p.name} <span className="text-ink/55">· {variantLabel(v)} × {l.qty}</span></span><span>{money(v.price * l.qty)}</span></li>; })}</ul>
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>{prepaidOff > 0 && <div className="flex justify-between text-emerald-700"><dt>Online payment offer</dt><dd>−{money(prepaidOff)}</dd></div>}<div className="flex justify-between"><dt>Shipping</dt><dd>{ship ? money(ship) : "Free"}</dd></div><div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd>{money(total)}</dd></div></dl>
          {err && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button disabled={busy} className="btn mt-6 w-full disabled:opacity-60">{busy ? "Placing your order…" : method === "cod" ? "Place order" : `Pay ${money(total)}`}</button>
        </aside>
      </div>
    </form>
  );
}
