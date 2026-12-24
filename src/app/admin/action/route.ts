import sharp from "sharp";
import { db } from "../../store";
import { authorized, changePassword, createAccount, localHost, login, logout } from "../auth";

const fail=(error:string,status=400)=>Response.json({error},{status});
const ok=()=>Response.json({ok:true});

async function photo(file:File){
  if(file.size>5*1024*1024) return null;
  try {
    const source=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:20000000,failOn:"warning"});
    const meta=await source.metadata();
    if(!["jpeg","png","webp"].includes(meta.format) || (meta.pages??1)>1) return null;
    return await source.rotate().resize(1200,1200,{fit:"inside",withoutEnlargement:true}).webp({quality:85}).toBuffer();
  } catch { return null; }
}

export async function POST(request:Request){
  const host=await localHost();
  const origin=request.headers.get("origin");
  if(!host || ![ "http://"+host, "https://"+host ].includes(origin??"") ||
    request.headers.get("x-najida-admin")!=="1") return fail("Invalid origin.",403);
  const size=Number(request.headers.get("content-length"));
  if(!size || size>6*1024*1024) return fail("Use a file of 5 MB or less.",413);
  const action=new URL(request.url).searchParams.get("op");
  if(action!=="login" && action!=="create" && !await authorized()) return fail("Session expired. Reload to sign in.",401);
  if(action!=="save" && size>16384) return fail("Form too large.",413);
  const form=await request.formData().catch(()=>null);
  if(!form) return fail("Invalid form.");
  function raw(name:string){
    const value=form?.get(name);
    return typeof value==="string"?value:"";
  }
  const field=(name:string)=>raw(name).trim();
  if(action==="login" || action==="create" || action==="password"){
    const username=field("username");
    const current=raw("password");
    if(action!=="password" && (!username || username.length>64)) return fail("Enter a username of up to 64 characters.");
    if(action!=="create" && (!current || current.length>128)) return fail("Enter your password.");
    const next=raw("newPassword");
    if(action!=="login"){
      if(Array.from(next).length<15 || next.length>128 || !next.trim())
        return fail("Use a password of 15 to 128 characters.");
      if(next!==raw("confirmation")) return fail("The new passwords do not match.");
      if(action==="password" && current===next) return fail("Choose a different password.");
    }
    if(action==="create"){
      const created=await createAccount(raw("setup"),username,next);
      return created?ok():fail("Setup link unavailable. Reopen the latest local setup file or sign in.",403);
    }
    const status=action==="login"
      ?await login(username,current,origin!.startsWith("https:"))
      :await changePassword(current,next);
    if(status===429) return fail("Too many attempts. Wait one minute.",429);
    return status===200?ok():fail(action==="login"?"Incorrect username or password.":"Incorrect current password or expired session.",401);
  }
  if(action==="logout"){ await logout(); return ok(); }

  const sql=db();
  const name=field("name");
  const category=field("category");
  const id=Number(field("id"));
  const revision=Number(field("revision"));
  const stale=()=>fail("This record has changed. Reload before editing.",409);
  try {
    if(action==="remove-category"){
      if(sql.prepare("SELECT 1 FROM items WHERE category=?").get(category))
        return fail("Move all products out of this category first.",409);
      return sql.prepare("DELETE FROM categories WHERE name=?").run(category).changes?ok():stale();
    }
    if(action==="category"){
      if(!name || name.length>40 || name.toLowerCase()==="all") return fail("Choose a category name other than All, up to 40 characters.");
      if(category){
        if(!sql.prepare("UPDATE categories SET name=? WHERE name=?").run(name,category).changes) return stale();
      } else sql.prepare("INSERT INTO categories VALUES(?)").run(name);
      return ok();
    }
    if(action==="delete" || action==="visibility"){
      const statement=action==="delete"?"DELETE FROM items":"UPDATE items SET hidden=1-hidden,revision=revision+1";
      return sql.prepare(statement+" WHERE id=? AND revision=?").run(id,revision).changes?ok():stale();
    }
    if(action!=="save") return fail("Unknown action.");
    const desc=field("desc"), price=field("price"), stock=field("stock");
    if(!name || name.length>100 || !desc || desc.length>1000 || !category)
      return fail("Enter a name, category and description.");
    if(!/^\d{1,7}(\.\d{1,2})?$/.test(price)) return fail("Enter a price with up to two decimal places.");
    if(stock && !/^\d{1,7}$/.test(stock)) return fail("Enter a whole stock count or leave it blank.");
    const file=form.get("photo");
    const upload=file instanceof File && file.size>0;
    const bytes=upload?await photo(file):null;
    if(upload && !bytes) return fail("Use a valid JPEG, PNG or WebP up to 5 MB and 20 megapixels.");
    const values=[name,category,Math.round(Number(price)*100),desc,stock?Number(stock):null,Number(form.has("hidden"))];
    if(!field("id")){
      sql.prepare("INSERT INTO items(name,category,cents,description,stock,hidden,photo) VALUES(?,?,?,?,?,?,?)").run(...values,bytes);
    } else {
      const replace=Number(upload || form.has("remove"));
      const result=sql.prepare(`UPDATE items SET name=?,category=?,cents=?,description=?,stock=?,hidden=?,
        image=CASE WHEN ? THEN NULL ELSE image END, photo=CASE WHEN ? THEN ? ELSE photo END,
        revision=revision+1 WHERE id=? AND revision=?`).run(...values,replace,replace,bytes,id,revision);
      if(!result.changes) return stale();
    }
    return ok();
  } catch(error){
    if(error instanceof Error && error.message.includes("UNIQUE constraint")) return fail("That name already exists.",409);
    if(error instanceof Error && error.message.includes("FOREIGN KEY")) return fail("Check the category and reload.",409);
    return fail("Unable to save. Please retry.",500);
  }
}
