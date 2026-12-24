import { db } from "../store";
import { authorized } from "../admin/auth";

export async function GET(request:Request){
  const id=Number(new URL(request.url).searchParams.get("id"));
  if(!Number.isSafeInteger(id)) return new Response(null,{status:404});
  const row=db().prepare("SELECT photo,hidden FROM items WHERE id=?").get(id) as {photo:Uint8Array;hidden:number}|undefined;
  if(!row?.photo || (row.hidden && !await authorized())) return new Response(null,{status:404});
  return new Response(new Uint8Array(row.photo),{headers:{
    "Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"
  }});
}
