import Link from "next/link";
import Header from "./header";
import { chat } from "./data";
import "./globals.css";

export const metadata = {
  title: {default: "Najida Tech | Security, Networking & Automation", template: "%s | Najida Tech"},
  description: "CCTV, access control, networking, Wi-Fi, PBX, alarms, gate automation and IT solutions throughout Trinidad & Tobago."
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>
    <Header />
    {children}
    <footer id="contact">
      <div className="wrap flex flex-wrap justify-between gap-8 py-12">
        <div><h2 className="text-2xl font-bold mb-4">Talk to Najida Tech</h2>
          <a className="btn" href={chat} target="_blank">Chat on WhatsApp ↗</a>
        </div>
        <div className="grid gap-2">
          <a href="tel:+18683522817">+1 (868) 352-2817</a>
          <a href="mailto:najidatech@gmail.com">najidatech@gmail.com</a>
          <span>Trinidad &amp; Tobago</span>
        </div>
        <div className="grid gap-2"><Link href="/services">Services</Link><Link href="/products">Products</Link><Link href="/about">About us</Link></div>
      </div>
      <div className="wrap border-t border-white/10 py-6 text-sm text-zinc-400">© 2025 Najida Tech. All rights reserved.</div>
    </footer>
  </body></html>;
}
