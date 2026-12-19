// Public address of the site. Set NEXT_PUBLIC_SITE_URL in Vercel (no trailing slash) until perfumedarbar.com points at this deployment.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://perfumedarbar.com").replace(/\/$/, "");
// Product photos are public/products/<slug>-<p30|p50|p100>.webp (4:5), made by scripts/make_photos.py from the client's
// bottle photos. If one is missing, the drawn bottle (components/Bottle.tsx) is shown instead. image_url in Supabase wins.
export const USE_PRODUCT_PHOTOS = true;

// WhatsApp chat: the number the floating button opens (+91 75070 60125). Digits only, with country code.
export const WHATSAPP_NUMBER = "917507060125";
export const WHATSAPP_DISPLAY = "+91 75070 60125";
export const waLink = (text?: string) => `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const SUPPORT_EMAIL = "care@perfumedarbar.com";
