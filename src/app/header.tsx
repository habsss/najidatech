"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { chat } from "./data";

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return <header onKeyDown={e => {
    if(e.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); }
  }} onBlur={e => {if(!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}>
    <div className="wrap flex items-center justify-between gap-2 h-17 md:h-20">
      <Link href="/" className="brand" onClick={()=>setOpen(false)}>
        <Image src="/logo-icon.png" alt="" width={54} height={40} className="h-auto" loading="eager" />NAJIDA<span>TECH</span>
      </Link>
      <button ref={toggle} className="md:hidden order-last size-11 text-2xl" aria-controls="navigation" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"×":"☰"}</button>
      <nav id="navigation" className={open?"flex":"hidden md:flex"}>
        {["Home","Services","Products","About","Contact"].map(label=>{
          const href=label==="Home"?"/":label==="Contact"?"/#contact":"/"+label.toLowerCase();
          return <Link key={label} href={href} aria-current={path===href?"page":undefined} onClick={()=>setOpen(false)}>{label}</Link>
        })}
      </nav>
      <a className="btn secondary ml-auto md:ml-0" href={chat} target="_blank" onClick={()=>setOpen(false)}>WhatsApp ↗</a>
    </div>
  </header>
}
