// "Inspired" fragrances (client reference: attardarbar.com "Inspired Fragrance", xlncperfumery.com inspired collection).
// slug -> { brand, name, image? }  e.g.  "imperial-oud": { brand: "Maison", name: "Original Name" }
// While this is EMPTY nothing about "inspired" shows on the site (no nav link, no badges). Add rows and the
// "Inspired" menu item, /inspired page, "Inspired by ..." line and (if `image` is set) the original-vs-ours picture appear.
// The mapping has to come from the client. Check naming third-party brands with a trademark lawyer first.
export type Inspired = { brand: string; name: string; image?: string };
export const INSPIRED: Record<string, Inspired> = {
  // "imperial-oud": { brand: "Brand", name: "Original name", image: "/inspired/imperial-oud.jpg" },
};
export const inspiredOf = (slug: string) => INSPIRED[slug];
export const hasInspired = () => Object.keys(INSPIRED).length > 0;
