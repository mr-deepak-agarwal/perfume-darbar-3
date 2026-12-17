"use client";
import { useState } from "react";
import { STATUSES, STATUS_LABEL, type Order, type OrderStatus } from "@/lib/orderTypes";
import { money } from "@/lib/products";

// Simple order desk: move an order to the next status and the customer is emailed + WhatsApped automatically.
// Protected by ADMIN_TOKEN (set it in Vercel). The token is only kept in this browser tab.
type Res = { ok: boolean; skipped?: string; error?: string };
export default function Admin() {
  const [token, setToken] = useState(""); const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState<Record<string, { status: OrderStatus; courier: string; awb: string; trackingUrl: string }>>({});
  const call = async (init?: RequestInit) => { const r = await fetch("/api/admin/orders", { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `Error ${r.status}`); return d; };
  const load = async () => { setErr(""); try { setOrders((await call()).orders); } catch (e) { setErr(e instanceof Error ? e.message : "failed"); setOrders(null); } };
  const row = (o: Order) => edit[o.number] ?? { status: o.status, courier: o.courier ?? "", awb: o.awb ?? "", trackingUrl: o.trackingUrl ?? "" };
  const set = (o: Order, p: Partial<ReturnType<typeof row>>) => setEdit({ ...edit, [o.number]: { ...row(o), ...p } });
  const save = async (o: Order) => {
    setMsg(""); setErr(""); const e = row(o);
    try {
      const d = await call({ method: "POST", body: JSON.stringify({ number: o.number, ...e }) });
      const f = (r?: Res) => (r?.ok ? "sent" : r?.skipped ? `skipped (${r.skipped})` : `FAILED (${r?.error})`);
      setMsg(`${o.number} is now "${STATUS_LABEL[e.status]}". Email: ${f(d.notified?.email)}. WhatsApp: ${f(d.notified?.whatsapp)}.`);
      await load();
    } catch (x) { setErr(x instanceof Error ? x.message : "failed"); }
  };
  const inp = "rounded border border-line bg-white px-2 py-1.5 text-sm";
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-4xl">Orders</h1>
      {!orders ? (
        <form className="mt-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); load(); }}><input className="field" type="password" placeholder="Admin token" aria-label="Admin token" value={token} onChange={(e) => setToken(e.target.value)} /><button className="btn">Open</button></form>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink/60">Changing the status emails and WhatsApps the customer. {orders.length} recent orders.</p>
          <div className="mt-6 space-y-4">{orders.map((o) => { const e = row(o); return (
            <div key={o.number} className="rounded-xl bg-white p-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">{o.number} · {o.address.first} {o.address.last} · {money(o.total)} · {o.payment.toUpperCase()}</p><p className="text-ink/60">{STATUS_LABEL[o.status]} · {new Date(o.createdAt).toLocaleString("en-IN")}</p></div>
              <p className="mt-1 text-ink/60">{o.email} · {o.phone}{o.whatsappOptIn ? " · WhatsApp ok" : ""}</p>
              <p className="mt-1">{o.lines.map((l) => `${l.name} ${l.variant} × ${l.qty}`).join(", ")}</p>
              <p className="mt-1 text-ink/60">{o.address.line1}, {o.address.city}, {o.address.state} {o.address.pin}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select className={inp} value={e.status} onChange={(ev) => set(o, { status: ev.target.value as OrderStatus })} aria-label="New status">{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
                {e.status === "shipped" && <><input className={inp} placeholder="Courier" value={e.courier} onChange={(ev) => set(o, { courier: ev.target.value })} /><input className={inp} placeholder="Tracking number" value={e.awb} onChange={(ev) => set(o, { awb: ev.target.value })} /><input className={`${inp} w-64`} placeholder="Tracking link (https://...)" value={e.trackingUrl} onChange={(ev) => set(o, { trackingUrl: ev.target.value })} /></>}
                <button className="btn !px-4 !py-2" onClick={() => save(o)}>Update and notify</button>
              </div>
            </div>); })}</div>
        </>
      )}
      {msg && <p role="status" className="mt-6 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
      {err && <p role="alert" className="mt-6 rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p>}
    </div>
  );
}
