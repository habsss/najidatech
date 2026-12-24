import Link from "next/link";
import { services, chat } from "./data";

const paths = [
  "M3 5h14l4 4-5 6L3 10z M9 13v5h-6 M3 15v6",
  "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  "M4 18h16l-2-4V9a6 6 0 0 0-12 0v5z M10 21h4 M2 9q0-4 3-6 M22 9q0-4-3-6",
  "M3 21V4h3v17 M18 21V4h3v17 M6 8h12 M6 18h12 M10 8v10 M14 8v10",
  "M2 8Q12 0 22 8 M5 12Q12 6 19 12 M8 16Q12 12 16 16 M12 20h.1",
  "M4 3h5l2 5-3 3q2 4 6 6l3-3 5 2v4q0 2-3 2Q3 19 2 5z M15 3q6 0 6 6 M15 7q2 0 2 2"
];

export function Services({quotes=false}){
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {services.map(({title,desc},i)=>{
      const content = <>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[i]}/></svg>
        <h3 className="font-semibold text-xl text-white">{title}</h3>
        {quotes && <p className="text-zinc-300">{desc}</p>}
        <span className="mt-auto">{quotes?"Request quote ↗":"Explore →"}</span>
      </>;
      return quotes ? <a id={"service-"+i} className="panel service" key={title} target="_blank" href={chat+"?text="+encodeURIComponent("Hi Najida Tech, I would like a quote for "+title)}>{content}</a>
        : <Link className="panel service" key={title} href={"/services#service-"+i}>{content}</Link>
    })}
  </div>
}
