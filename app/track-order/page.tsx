"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function Track() {
  const r = useRouter(); const [id, setId] = useState(""); const [k, setK] = useState("");
  return (<div className="mx-auto max-w-md px-5 py-20"><h1 className="text-5xl">Track your order</h1><p className="mt-3 text-ink/70">Enter your order number from the confirmation email or WhatsApp message, and the last 4 digits of the phone number on the order.</p>
    <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); r.push(`/order/${id.trim().toUpperCase()}${k.trim() ? `?k=${encodeURIComponent(k.trim())}` : ""}`); }}><input required className="field" placeholder="Order number" aria-label="Order number" value={id} onChange={(e) => setId(e.target.value)} /><input className="field" placeholder="Last 4 digits of your phone" aria-label="Last 4 digits of your phone number" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" value={k} onChange={(e) => setK(e.target.value)} /><button className="btn w-full">Track order</button></form></div>);
}
