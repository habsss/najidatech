import Catalogue from "./catalogue";

export const metadata = {title:"Products"};
export default function ProductsPage(){
  return <main className="wrap block-section">
    <p className="label">Najida Tech</p>
    <h1 className="title">Products</h1>
    <p className="intro">Browse equipment and tools. Order directly through WhatsApp.</p>
    <Catalogue/>
  </main>
}
