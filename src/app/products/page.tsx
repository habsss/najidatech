import Catalogue from "./catalogue";

import { inventory } from "../store";
import { connection } from "next/server";

export const metadata = {title:"Products"};

export default async function ProductsPage(){
  await connection();
  return <main className="wrap block-section">
    <p className="label">Najida Tech</p>
    <h1 className="title">Products</h1>
    <p className="intro">Browse equipment and tools. Order directly through WhatsApp.</p>
    <Catalogue products={inventory()}/>
  </main>
}
