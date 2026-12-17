# Draft 2 changes (from client comments of 13 Nov)
1. Bottles: old dark-label photo mockups removed (archived in design-archive/). Clean cream-label bottles drawn in components/Bottle.tsx using the client's real silhouettes: 30 ml ball-cap jar, 50 ml tall rounded-rectangle, 100 ml square flacon (6/12 ml attar roller is still a stand-in). Real photos: public/products/<slug>.jpg + USE_PRODUCT_PHOTOS=true in lib/site.ts.
2. Copy: "Pure oil" -> "Attar" everywhere (UI, FAQ, blog, schema, seed, backend); hero "Attars and perfumes, made in India"; Goa dropped from marketing copy (legal/manufacturer address kept).
3. Original vs Inspired: built (lib/inspired.ts, ProductImage/Gallery) but EMPTY until client supplies the mapping + images and legal ok.
4. Discounts: struck-through M.R.P + % off (components/Price.tsx). MRP = price x 1.5 placeholder in lib/offers.ts.
5. Size dropdown (6/12 ml attar, 30/50/100 ml perfume, default 50 ml) on product page and cards (components/SizeSelect.tsx).
6. Celeb's Choice page + nav: /celebs-choice, combos in lib/combos.ts (no celebrity names/photos).
7. Order emails/SMS: not built (later, per client). Success page no longer claims an email was sent (NOTIFICATIONS_LIVE in lib/offers.ts).
Re-run supabase/seed.sql (regenerated) so DB variants say "Attar"; the app also maps old "Pure oil" rows automatically.

# Update: 3 sizes only (30 / 50 / 100 ml)
- Only the three bottles the client shared are sold. ATTARS_ENABLED = false in lib/offers.ts hides the 6 / 12 ml variants everywhere (catalog, DB rows, dropdown, cards, cart). Seed regenerated: 3 variants per product.
- Removed: attar band on home, "Attars from" lines, 6 / 12 ml copy (hero, About, FAQ, footer, meta, offers bar, product page).
- Client comment 2 ("Pure Oil" -> "Attar") now has nothing to apply to while attars are off. To bring them back: set ATTARS_ENABLED = true and re-add the copy.
- The blog post "Attar vs eau de parfum" is still there as general reading; retitle or drop it if the client wants no attar mentions.

# Update: realistic product photos
- Replaced the drawn bottles with photo composites built from the client's three real bottle photos (design-source/b30|b50|b100.jpg).
  scripts/photo_plates.py removes the second bottle from each photo; scripts/make_photos.py tints the liquid per scent and applies the label.
  Output: public/products/<slug>-<p30|p50|p100>.webp (300 files, 18 MB). Used on cards, product pages, cart, banners, tiles, collections, About, blog covers, combos, social image.
- To refresh after new photos or a label change: python3 scripts/photo_plates.py && python3 scripts/make_photos.py (needs opencv-python-headless, numpy, pillow).
- Label font is Lora (stand-in); change DISPLAY in make_photos.py to the brand serif.
- components/Bottle.tsx (drawn bottle) is kept only as a fallback if a photo is missing.

# Update: client logo and brand
- Real logo (Perfume_Darbar_Final_Logo.pdf) converted to vector: lib/logo.ts + components/Logo.tsx (mark, wordmark, full, horizontal; colour via currentColor).
- Used in: header (horizontal lockup), footer (stacked), favicon / apple icon (mark on brand emerald), social-share image, and on every bottle label (scripts/make_photos.py, brass on cream).
- Brand files for the client: public/brand/ (SVG + PNG in gold, ink, white).
- Brand gold is now the logo gold #D7B46A (--color-gold in app/globals.css). Palette: gold #D7B46A, emerald #0E3B33 / #082822, label cream #FAF6EE, ink #1E1410.

# Update: WhatsApp, Trending now, Inspired, order emails + WhatsApp updates
- Floating WhatsApp button (+91 75070 60125) on every page; product pages prefill the product name.
- Trending now banner + carousel under the hero (replaces "Popular fragrances").
- Inspired: lib/inspired.ts (empty), /inspired page, nav item and product line appear once rows are added.
- Real checkout: POST /api/orders (server-side pricing, saved to Supabase, email via Resend + WhatsApp Cloud API). New order desk at /admin to move orders through Packed / Shipped / Out for delivery / Delivered; each change notifies the customer.
- Run supabase/migrations_orders_notifications.sql and set the env vars in .env.local.example. Steps in README.
