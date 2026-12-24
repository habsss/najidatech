import Image from "next/image";
import type { StoreProduct } from "./storefront";
import { chat } from "./data";

export default function Product({product,eager=false}:{eager?:boolean;product:StoreProduct}) {
  const {name,category,image,desc,price}=product;
  return <article className="panel product">
    <div className="photo">
      {image ? <Image unoptimized={image.startsWith("/media?")} src={image} alt={name} loading={eager?"eager":"lazy"} fill sizes="(max-width: 767px) 46vw, 300px" className="object-contain p-3"/> :
        <span className="text-zinc-600 text-center text-sm">Photo unavailable</span>}
    </div>
    <div className="details">
      <span className="label">{category}</span>
      <h3 className="font-semibold leading-tight">{name}</h3>
      <details><summary>View details</summary><p className="pt-2">{desc}</p></details>
      <strong className="mt-auto text-purple-300 text-xl">{price}</strong>
      {product.soldOut ? <span className="btn secondary">Out of stock</span> : <a className="btn secondary" target="_blank" aria-label={"Order "+name+" on WhatsApp"} href={chat+"?text="+encodeURIComponent("Hi Najida Tech, I'm interested in the "+name)}>Order on WhatsApp</a>}
    </div>
  </article>
}
