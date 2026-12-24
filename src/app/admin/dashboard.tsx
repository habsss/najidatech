"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Item } from "../store";

type FormProps={
  op:string; children:React.ReactNode; confirmText?:string; done?:()=>void;
};

// Server HTML must not submit credentials before the JavaScript handler is attached.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function Action({op,children,confirmText,done}:FormProps){
  const ready=useSyncExternalStore(subscribe,clientReady,serverReady);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const router=useRouter();
  const setup=useRef("");
  useEffect(()=>{
    // The private fragment never travels in a URL to the server.
    if(op==="create" && window.location.hash){
      setup.current=window.location.hash.slice(1);
      window.history.replaceState(null,"",window.location.pathname+window.location.search);
    }
  },[op]);
  return <form method="post" onSubmit={async event=>{
    event.preventDefault();
    if(busy || (confirmText && !window.confirm(confirmText))) return;
    const form=event.currentTarget;
    const body=new FormData(form);
    if(op==="create") body.set("setup",setup.current);
    setBusy(true);
    setError("");
    try {
      const result=await fetch("/admin/action?op="+op,{
        method:"POST",headers:{"X-Najida-Admin":"1"},body
      });
      if(!result.ok){
        setError((await result.json()).error);
        return;
      }
      if(op==="login" || op==="logout"){window.location.replace("/admin");return;}
      if(op==="create" || op==="password"){
        form.reset();
        window.location.replace("/admin?updated="+op);
        return;
      }
      if(op==="category" && !body.has("category")) form.reset();
      done?.();
      router.refresh();
    } catch { setError("Unable to connect. Reload to check your changes."); }
    finally { setBusy(false); }
  }}>
    <fieldset disabled={!ready || busy}>{children}</fieldset>
    {error && <p role="alert">{error}</p>}
  </form>
}

function NewPassword({create=false}:{create?:boolean}){
  return <>
    <label>{create?"Password":"New password"}
      <input type="password" name="newPassword" required minLength={15} maxLength={128} autoComplete="new-password" aria-describedby="password-hint"/>
    </label>
    <small id="password-hint">Use 15–128 characters. A phrase of several words works well.</small>
    <label>Confirm {create?"password":"new password"}
      <input type="password" name="confirmation" required maxLength={128} autoComplete="new-password"/>
    </label>
  </>;
}

export function SignIn({create=false,updated}:{create?:boolean;updated?:string}){
  return <section className="panel login">
    <h1 className="text-3xl font-bold">{create?"Create admin account":"Inventory sign in"}</h1>
    {updated==="create" && <p role="status">Account created. Sign in to open your dashboard.</p>}
    {updated==="password" && <p role="status">Password changed. Sign in with your new password.</p>}
    <Action op={create?"create":"login"}>
      <label>Username<input name="username" required maxLength={64} autoComplete="username" autoCapitalize="none" spellCheck={false}/></label>
      {create?<NewPassword create/>:
        <label>Password<input type="password" name="password" required maxLength={128} autoComplete="current-password"/></label>}
      <button className="btn">{create?"Create account":"Sign in"}</button>
    </Action>
  </section>
}

function Identity({item}:{item:Item}){
  return <>
    <input type="hidden" name="id" value={item.id}/>
    <input type="hidden" name="revision" value={item.revision}/>
  </>;
}

function Editor({item,categories,close}:{item?:Item;categories:string[];close:()=>void}){
  return <>
    <div className="toolbar">
      <h2 id="editor-title">{item?"Edit product":"Add product"}</h2>
      <button type="button" onClick={close}>Cancel</button>
    </div>
    <Action op="save" done={close}>
      {item && <Identity item={item}/>}
      <label>Product name<input name="name" defaultValue={item?.name} maxLength={100} required/></label>
      <label>Category<select name="category" required defaultValue={item?.category??""}>
        <option value="" disabled>Select category</option>
        {categories.map(c=><option key={c}>{c}</option>)}
      </select></label>
      <div className="grid grid-cols-2 gap-3">
        <label>Price (TT$)<input name="price" type="number" min="0" max="9999999.99" step="0.01" inputMode="decimal" defaultValue={item?.price.slice(3)} required/></label>
        <label>Stock<input name="stock" type="number" min="0" max="9999999" inputMode="numeric" defaultValue={item?.stock??""} placeholder="Untracked"/></label>
      </div>
      <small>Leave stock blank to accept enquiries without a count. Zero marks the item out of stock.</small>
      <label>Description<textarea name="desc" rows={3} defaultValue={item?.desc} maxLength={1000} required/></label>
      <label>{item?.image?"Replace photo":"Product photo"}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"/></label>
      <small>JPEG, PNG or WebP · up to 5 MB and 20 megapixels</small>
      {item?.image && <label><input type="checkbox" name="remove"/> Remove existing photo</label>}
      <label><input type="checkbox" name="hidden" defaultChecked={!!item?.hidden}/> Hide from storefront</label>
      <button className="btn">Save product</button>
    </Action>
  </>
}

export function Dashboard({items,categories}:{items:Item[];categories:string[]}){
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("All");
  const [editing,setEditing]=useState<Item|null>();
  const dialog=useRef<HTMLDialogElement>(null);
  function edit(item?:Item){
    setEditing(item??null);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  }
  const matches=items.filter(p=>
    (filter==="All" || (filter==="Hidden"?p.hidden:filter==="Out of stock"?p.stock===0:!p.hidden)) &&
    (p.name+" "+p.category).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="toolbar">
      <h1 className="title">Inventory</h1>
      <Action op="logout"><button className="btn secondary">Sign out</button></Action>
    </div>
    <details className="panel security">
      <summary>Change password</summary>
      <Action op="password">
        <label>Current password<input type="password" name="password" required maxLength={128} autoComplete="current-password"/></label>
        <NewPassword/>
        <small>Saving signs you out of all sessions, including this one.</small>
        <button className="btn">Save new password</button>
      </Action>
    </details>
    <div className="metrics">
      {[["All",items.length],["Visible",items.filter(p=>!p.hidden).length],["Hidden",items.filter(p=>p.hidden).length],["Out of stock",items.filter(p=>p.stock===0).length]].map(([label,count])=>
        <button className="panel" key={label} aria-pressed={filter===label} onClick={()=>setFilter(String(label))}>
          <strong>{count}</strong>{label}
        </button>)}
    </div>
    <details className="panel manage">
      <summary>Manage categories ({categories.length})</summary>
      <Action op="category">
        <input name="name" aria-label="New category" placeholder="New category" required maxLength={40}/>
        <button className="btn">Add</button>
      </Action>
      {categories.map(category=><div className="category-row" key={category}>
        <Action op="category">
          <input type="hidden" name="category" value={category}/>
          <input name="name" defaultValue={category} aria-label={"Rename "+category} required maxLength={40}/>
          <button>Rename</button>
        </Action>
        <Action op="remove-category" confirmText={"Delete category "+category+"?"}>
          <input type="hidden" name="category" value={category}/>
          <button className="danger" aria-label={"Delete "+category}>Delete</button>
        </Action>
      </div>)}
    </details>
    <div className="toolbar">
      <input type="search" aria-label="Find products" placeholder="Search products or categories" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button className="btn" disabled={!categories.length} onClick={()=>edit()}>+ Add product</button>
    </div>
    {!categories.length && <p>Create a category first.</p>}
    {!matches.length && <p>No matching products.</p>}
    {matches.map(item=><article className="panel row" key={item.id}>
      <div className="thumb">{item.image?<Image src={item.image} unoptimized alt="" fill className="object-contain"/>:"No photo"}</div>
      <div className="min-w-0">
        <span className="text-purple-300">{item.category} · {item.hidden?"Hidden":"Visible"}</span>
        <h2>{item.name}</h2>
        <p>{item.price} · {item.stock===null?"Stock untracked":item.stock===0?"Out of stock":item.stock+" in stock"}</p>
      </div>
      <div className="actions">
        <button className="btn secondary" onClick={()=>edit(item)}>Edit</button>
        <Action op="visibility"><Identity item={item}/><button>{item.hidden?"Show":"Hide"}</button></Action>
        <Action op="delete" confirmText={"Permanently delete "+item.name+" and any uploaded photo?"}>
          <Identity item={item}/><button className="danger">Delete</button>
        </Action>
      </div>
    </article>)}
    <dialog ref={dialog} aria-labelledby="editor-title" onClose={()=>setEditing(undefined)}>
      {editing!==undefined && <Editor item={editing??undefined} categories={categories} close={()=>dialog.current?.close()}/>}
    </dialog>
  </>
}
