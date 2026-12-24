import Catalogue from "./catalogue";

import { storefront } from "../storefront";

export const metadata = {title:"Products"};

export default async function ProductsPage(){
  return <main className="wrap block-section">
    <p className="label">Najida Tech</p>
    <h1 className="title">Products</h1>
    <p className="intro">Browse equipment and tools. Order directly through WhatsApp.</p>
    <Catalogue products={await storefront()}/>
  </main>
}
