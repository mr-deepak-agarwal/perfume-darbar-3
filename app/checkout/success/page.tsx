import Link from "next/link";
import { WHATSAPP_DISPLAY, waLink } from "@/lib/site";
export const metadata = { title: "Order placed | Perfume Darbar", robots: { index: false } };
export default async function Success({ searchParams }: { searchParams: Promise<{ order?: string; k?: string; e?: string; w?: string }> }) {
  const { order, k, e, w } = await searchParams;
  const sent = [e === "sent" && "email", w === "sent" && "WhatsApp"].filter(Boolean).join(" and ");
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-5xl">Order placed</h1>
      <p className="mt-4 text-ink/70">Thank you. Your order <strong>{order}</strong> is confirmed.{sent ? ` We've sent your confirmation by ${sent}, and we'll keep you posted at each step.` : " Confirmation email and WhatsApp messages are not switched on for this store yet."}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href={`/order/${order}${k ? `?k=${k}` : ""}`} className="btn">Track order</Link><Link href="/shop" className="btn btn-ghost">Keep shopping</Link></div>
      <p className="mt-8 text-sm text-ink/60">Need help? <a className="underline underline-offset-4" href={waLink(`Hi Perfume Darbar, about my order ${order}`)} target="_blank" rel="noopener noreferrer">WhatsApp {WHATSAPP_DISPLAY}</a></p>
    </div>
  );
}
