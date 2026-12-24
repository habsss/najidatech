import { notFound } from "next/navigation";
import { authorized, hasAccount, localHost } from "./auth";
import { inventory, categories } from "../store";
import { Dashboard, SignIn } from "./dashboard";
import "./admin.css";

export const metadata={title:"Inventory",robots:{index:false,follow:false}};

export default async function Admin({searchParams}: {
  searchParams: Promise<{create?:string; updated?:string}>
}){
  if(!await localHost()) notFound();
  const {create,updated}=await searchParams;
  return <main className="wrap admin">
    <p className="label">Najida Tech · Administration</p>
    {await authorized() ? <Dashboard items={inventory(true)} categories={categories()}/> :
      hasAccount() ? <SignIn updated={updated}/> :
      create==="1" ? <SignIn create/> :
      <section className="panel login">
        <h1 className="text-3xl font-bold">Set up your account</h1>
        <p>Open <strong className="setup-file">.local/create-admin.html</strong> in your browser to choose your username and password.</p>
        <p>If the file is missing, run <code>npm run admin:setup</code> from the project folder.</p>
      </section>}
  </main>
}
