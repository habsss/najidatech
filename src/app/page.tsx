import Link from "next/link";
import { chat } from "./data";
import { Services } from "./services";
import Product from "./product";

import { connection } from "next/server";
import { inventory } from "./store";

export default async function Home() {
  await connection();
  const items=inventory();
  const preferred=[1,3,6,4];
  const featured=[...preferred.flatMap(id=>items.filter(p=>p.id===id)),...items.filter(p=>!preferred.includes(p.id))].slice(0,4);
  return <main>
    <section className="hero">
      <div className="wrap stage">
        <div className="relative z-10">
          <p className="label">Security • Networking • Automation</p>
          <h1>Protect.<br/>Connect.<br/><span>Automate.</span></h1>
          <p className="intro">CCTV, reliable Wi-Fi and automated gates for homes and businesses across Trinidad &amp; Tobago.</p>
          <div className="flex flex-wrap gap-3">
            <a className="btn" href={chat+"?text=Hi%20Najida%20Tech%2C%20I%20would%20like%20a%20quote."} target="_blank">Request a quote ↗</a>
            <Link className="btn secondary" href="/products">Browse products →</Link>
          </div>
        </div>
        <div className="art">
          <div className="mascot" role="img" aria-label="Najida Tech mascot">
            <div className="folded" />
            <div className="presenting">
              <div className="presenter" />
              <div className="forearm" />
            </div>
          </div>
        </div>
      </div>
    </section>
    <div className="stats">
      <div className="wrap grid grid-cols-2 md:grid-cols-4 gap-y-6">
        {[["10+","Years of experience"],["100+","Projects completed"],["T&T","Nationwide service"],["After-sales","Customer support"]].map(([value,label])=>
          <div key={value}><strong>{value}</strong>{label}</div>
        )}
      </div>
    </div>
    <section className="wrap block-section">
      <div className="heading"><h2>Our services</h2><Link href="/services">All services →</Link></div>
      <Services/>
    </section>
    {featured.length>0 && <section className="wrap block-section border-y border-white/10">
      <div className="heading"><h2>Featured products</h2><Link href="/products">All products →</Link></div>
      <div className="catalogue">{featured.map(p=><Product key={p.id} product={p}/>)}</div>
    </section>}
    <section className="wrap block-section">
      <p className="label">Local expertise</p>
      <h2 className="title">Why choose Najida Tech?</h2>
      <p className="intro">From the first site visit to installation and after-sales support, we help you choose equipment that fits your property and keep it working.</p>
      <Link className="text-purple-300" href="/about">More about us →</Link>
    </section>
  </main>
}
