# Perfume Darbar (Next.js 15, App Router, Tailwind v4)

    npm install && npm run dev    # http://localhost:3000

Deploy the storefront: push to GitHub and import in Vercel. No env vars are needed for the demo.

## What is real and what is fake
- The catalog is the 100-fragrance Perfume Darbar price list (effective 1 Sep 2026): each fragrance as an attar
  (6 ml, 12 ml) and perfume (30, 50, 100 ml). Fragrance names on the site are Perfume Darbar's own public names.
- Still placeholders: reviews, ratings, "sold" counts, account and order pages, free shipping (Rs 3,999), shipping fee
  (Rs 149), prepaid discount (Rs 50), COD limit (Rs 10,000), phone number, returns/FAQ wording. Check `lib/offers.ts`, `lib/content.ts`.
- Cart and wishlist live in the browser's localStorage. Checkout does not charge anyone.
- All imagery (products, gallery views, banners, categories, blog, collections) is generated from the real bottle
  photo, so there are no illustrated placeholders left. Replace any file with real photography using the same name
  (see `public/products/README.txt` and `public/categories/README.txt`). Photos are mockups on the single 50 ml bottle.

## SEO
Domain is set in `lib/site.ts` (https://perfumedarbar.com). `app/sitemap.ts` serves /sitemap.xml and
`app/robots.ts` serves /robots.txt (cart, checkout, account, login, orders and wishlist are not indexed).

## Catalog: Supabase with built-in fallback
The shop loads its products from Supabase when these are set, and from the built-in catalog (`lib/products.ts`,
the same 100 products) when they are not, or when Supabase is unreachable. So the site never goes blank.

1. Create a Supabase project. In the SQL editor run `supabase/schema.sql`, then `supabase/seed.sql`.
   If you ran an older schema before, run `supabase/reset.sql` first (it drops the old tables and orders).
2. Copy `.env.local.example` to `.env.local` (and add the same two values in Vercel > Settings > Environment Variables):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Done. Edit a product's price, name, tag or `is_active` in the Supabase table editor and the site updates within
   about a minute (the catalog is cached for 60 s). Console logs `[catalog] Supabase unavailable` if it falls back.

How it works: `lib/catalog.ts` (server) reads the `products` table through `lib/supabaseClient.ts` (anon key, read-only by
Row Level Security) and the layout hands the result to every page and to client components (`components/CatalogContext.tsx`).
If a refresh fails, the last good data keeps being served.

### Adding a product
Insert a row in Supabase (or add a row in `lib/products.ts` and re-run `npx tsx scripts/make-seed.mts` to regenerate `seed.sql`).
Photo: put `public/products/<slug>.jpg` (4:5, ~1000x1250), or set `image_url` to any full URL (e.g. Supabase Storage).
Each product row has a `variants` jsonb array: `[{id:"o6",kind:"Attar",size:"6 ml",price:150}, ... p100]`.

## Backend API (optional)
`backend/` is a FastAPI service for work that needs the service-role key: order creation with server-side prices.

       cd backend && python -m venv venv && source venv/bin/activate
       pip install -r requirements.txt && cp .env.example .env   # add the service-role key here ONLY
       uvicorn main:app --reload --port 8000
Run the storefront with `API_URL=http://localhost:8000 npm run dev` to proxy `/api/*` to it. Deploy it separately
(Render, Railway, Fly) and set `API_URL` on Vercel. Endpoints: `GET /api/health`, `GET /api/products`,
`GET /api/products/{slug}`, `POST /api/orders`. The storefront no longer needs it: checkout, orders and notifications run as Next.js API routes (see below), so a Vercel-only deploy is enough.


## Orders, email and WhatsApp updates
Checkout posts to `app/api/orders/route.ts`, which re-prices the cart on the server, saves the order (Supabase) and sends the
confirmation by **email (Resend)** and **WhatsApp (Meta Cloud API)**. Every status change afterwards sends the same two messages:
`Order placed` -> `Packed` -> `Shipped` (courier + tracking number + link) -> `Out for delivery` -> `Delivered` (or `Cancelled`).
Code: `lib/notify.ts` (sending), `lib/emailTemplates.ts` (the 6 branded emails), `lib/ordersDb.ts` (storage).

### Set up (about 30 minutes, plus WhatsApp template approval)
1. **Database**: in Supabase run `supabase/migrations_orders_notifications.sql` (adds email, phone, courier, tracking columns and the new statuses).
2. **Vercel env vars** (see `.env.local.example`): `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN`, then the email and WhatsApp keys below. Redeploy.
3. **Email (Resend)**: create an account, add and verify `perfumedarbar.com` (add the DNS records Resend shows), create an API key,
   set `RESEND_API_KEY` and `EMAIL_FROM`. Until the domain is verified Resend only lets its test sender (`onboarding@resend.dev`) email your own address.
4. **WhatsApp**: create a Meta Business account and a WhatsApp Cloud API app. Use a number that is NOT already on the WhatsApp app:
   the chat number +91 75070 60125 can't be used for the API at the same time, so use a second number, or a provider such as
   AiSensy / Interakt / WATI that gives you a Cloud API number. Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
   Create these **Utility** message templates in WhatsApp Manager (English; `{{n}}` are filled in by the site) and wait for approval:

   | Template name | Body |
   |---|---|
   | `pd_order_confirmed` | Hi {{1}}, thank you for your Perfume Darbar order {{2}}. Total {{3}}. Track it here: {{4}} |
   | `pd_order_packed` | Hi {{1}}, your Perfume Darbar order {{2}} is packed and will ship soon. |
   | `pd_order_shipped` | Hi {{1}}, your order {{2}} is on its way with {{3}}. Track it here: {{4}} |
   | `pd_out_for_delivery` | Hi {{1}}, your order {{2}} is out for delivery today. Please keep your phone handy. |
   | `pd_order_delivered` | Hi {{1}}, your order {{2}} has been delivered. We hope you love it! Reply here if you need any help. |
   | `pd_order_cancelled` | Hi {{1}}, your order {{2}} has been cancelled. Reply here if you need any help. |

   Customers must keep the "send updates on WhatsApp" box ticked at checkout (on by default); without it no WhatsApp message is sent.
5. **Daily use**: open `/admin`, enter `ADMIN_TOKEN`, pick the new status for an order, add the courier, tracking number and link when shipping,
   and press **Update and notify**. The customer gets the email and the WhatsApp message straight away, and the order page
   `/order/PDxxxxxx?k=<last 4 phone digits>` shows the live status.

### Not done yet
- **Payments**: there is no payment gateway. UPI and card orders are placed without charging, and the checkout still has demo card/UPI inputs that are NOT sent anywhere. Add Razorpay (or similar) before taking prepaid orders.
- **Courier webhooks**: statuses are changed by hand in `/admin`. A Shiprocket / Delhivery webhook can call the same function later.
- Email wording lives in `lib/emailTemplates.ts` (`copy()`); the "delivered" email is the "Knock knock!" one.

## WhatsApp chat button, Trending now, Inspired
- Floating WhatsApp button on every page (`components/WhatsAppButton.tsx`) opens a chat with +91 75070 60125 (change it in `lib/site.ts`). On a product page the message names the product.
- "Trending now" banner and auto-scrolling carousel under the hero (`components/TrendingNow.tsx`, ranked by the `sold` figure).
- The "Inspired" menu item, `/inspired` page and "Inspired by ..." line are driven by `lib/inspired.ts`. It is empty, so nothing shows until the client supplies the list.
