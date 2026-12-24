"use client";
import { useState } from "react";
import Product from "../product";
import type { StoreProduct } from "../storefront";
const amount=(price:string)=>Number(price.slice(3));

export default function Catalogue({products}:{products:StoreProduct[]}){
  const categories=["All",...new Set(products.map(p=>p.category))];
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("All");
  const [sort,setSort]=useState("");
  const results=products.filter(p=>
    (filter==="All"||p.category===filter) &&
    [p.name,p.desc,p.category].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );
  if(sort) results.sort((a,b)=>sort==="name"?a.name.localeCompare(b.name):
    (amount(a.price)-amount(b.price))*(sort==="low"?1:-1));

  return <>
    <div className="flex flex-wrap gap-3">
      <input type="search" className="flex-1 min-w-40" placeholder="Search products…" aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)}/>
      <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="">Featured</option>
        <option value="low">Lowest price</option>
        <option value="high">Highest price</option>
        <option value="name">Name A–Z</option>
      </select>
    </div>
    <div className="filters">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>setFilter(c)}>{c}</button>)}</div>
    <p role="status" className="text-zinc-400 mb-5">{results.length} {results.length===1?"product":"products"}</p>
    <div className="catalogue">{results.map((p,index)=><Product key={p.id} product={p} eager={index<4}/>)}</div>
    {!products.length && <p>No products available right now.</p>}
    {products.length>0 && !results.length && <button className="btn secondary" onClick={()=>{setSearch("");setFilter("All")}}>Clear search and filters</button>}
  </>
}
