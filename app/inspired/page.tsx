import ProductCard from "@/components/ProductCard";
import { getCatalog } from "@/lib/catalog";
import { INSPIRED, hasInspired } from "@/lib/inspired";
export const metadata = { title: "Inspired fragrances | Perfume Darbar", description: "Perfume Darbar fragrances inspired by well-known scents, in 30, 50 and 100 ml.", robots: hasInspired() ? undefined : { index: false } };
export default async function Page() {
  const { products } = await getCatalog();
  const list = products.filter((p) => INSPIRED[p.slug]);
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="text-4xl md:text-6xl">Inspired fragrances</h1>
      <p className="mt-3 max-w-2xl text-ink/65">Our own blends inspired by scents people already love. Not the original brand, and not affiliated with it.</p>
      {list.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">{list.map((p) => <ProductCard key={p.slug} p={p} showAdd />)}</div>
      ) : <p className="mt-12 rounded-xl bg-white p-8 text-center text-ink/60">This collection is launching soon.</p>}
    </div>
  );
}
