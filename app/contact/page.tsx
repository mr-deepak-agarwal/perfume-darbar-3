"use client";
import { useState } from "react";
import { waLink, WHATSAPP_DISPLAY } from "@/lib/site";
export default function Contact() {
  const [sent, setSent] = useState(false);
  return (<div className="mx-auto grid max-w-5xl gap-12 px-5 py-14 md:grid-cols-2"><div><h1 className="text-5xl">Contact us</h1><p className="mt-4 text-ink/70">Questions about an order or picking a scent? We reply within one working day.</p>
    <dl className="mt-8 space-y-4 text-sm"><div><dt className="font-semibold">Email</dt><dd>care@perfumedarbar.com</dd></div><div><dt className="font-semibold">WhatsApp</dt><dd><a href={waLink("Hi Perfume Darbar, I have a question.")} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{WHATSAPP_DISPLAY}</a> (10am to 7pm, Mon to Sat)</dd></div><div><dt className="font-semibold">Visit us</dt><dd>Ponda, Goa 403401</dd></div></dl></div>
    {sent ? <div className="h-fit rounded-2xl bg-white p-8"><h2 className="text-3xl">Message sent</h2><p className="mt-2 text-ink/70">Thanks. We'll get back to you shortly.</p></div>
      : <form className="space-y-4 rounded-2xl bg-white p-8" onSubmit={(e) => { e.preventDefault(); setSent(true); }}><input required className="field" placeholder="Your name" aria-label="Name" /><input required type="email" className="field" placeholder="Email" aria-label="Email" /><textarea required rows={5} className="field" placeholder="How can we help?" aria-label="Message" /><button className="btn w-full">Send message</button></form>}</div>);
}
