import { Services } from "../services";

export const metadata = {title:"Services"};
export default function ServicesPage(){
  return <main className="wrap block-section">
    <p className="label">Residential &amp; commercial</p>
    <h1 className="title">Our services</h1>
    <p className="intro">Choose a service to request a quote for your home or business in Trinidad &amp; Tobago.</p>
    <Services quotes />
  </main>
}
