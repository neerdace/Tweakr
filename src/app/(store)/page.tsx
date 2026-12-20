import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import HeroScene from "@/components/HeroScene";
import { allCategories, featuredProducts, newestProducts } from "@/lib/data";

export default async function Home({ searchParams }: { searchParams: Promise<{ notadmin?: string }> }) {
  const { notadmin } = await searchParams;
  const featured = await featuredProducts(8);
  const newest = await newestProducts(8);
  const cats = await allCategories();

  return (
    <main>
      {notadmin ? <div className="wrap" style={{ paddingTop: 16 }}><div className="alert err" role="alert">That account is not an admin, so the admin panel is closed to it.</div></div> : null}

      <section className="hero">
        <div className="wrap">
          <div>
            <p className="eyebrow">For editors and photographers</p>
            <h1 style={{ marginTop: 12 }}>Assets that make your edit <em>look finished.</em></h1>
            <p className="lead">LUTs, presets, overlays, sound effects and title templates for Premiere Pro, DaVinci Resolve, After Effects and Lightroom. Download the moment you check out.</p>
            <div className="hero-cta">
              <Link className="btn primary" href="/shop">Browse assets</Link>
              <Link className="btn" href="/#categories">See categories</Link>
            </div>
          </div>
          <HeroScene cats={cats.map((c) => ({ slug: c.slug, name: c.name }))} />
        </div>
      </section>

      <section className="block" id="categories" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Asset types</p><h2>Shop by category</h2></div></div>
          <div className="cats">
            {cats.map((c) => (
              <Link key={c.id} className="cat" href={`/shop?cat=${c.slug}`}>
                <strong>{c.name}</strong>
                <span>{c.count} {c.count === 1 ? "asset" : "assets"}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {featured.length ? (
        <section className="block" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="sec-head"><div><p className="eyebrow">Editor picks</p><h2>Most loved right now</h2></div><Link className="btn" href="/shop">View all</Link></div>
            <div className="grid">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      ) : null}

      <section className="block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Just added</p><h2>New arrivals</h2></div><Link className="btn" href="/shop?sort=newest">See what is new</Link></div>
          <div className="grid">{newest.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="perks">
            <div className="perk"><h3>Instant download</h3><p>Your files unlock the moment you check out. No waiting for an email.</p></div>
            <div className="perk"><h3>Download again any time</h3><p>Every order has its own page. Save the link or sign in to find your files later.</p></div>
            <div className="perk"><h3>Made for your software</h3><p>Each asset lists the apps it works with and exactly what is inside.</p></div>
          </div>
        </div>
      </section>
    </main>
  );
}
