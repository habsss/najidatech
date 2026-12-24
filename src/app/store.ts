import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
// @ts-expect-error The project's Node 20 types predate built-in SQLite.
import { DatabaseSync } from "node:sqlite";
import { products as seed } from "./seed";

export type Item = {
  id:number; name:string; category:string; price:string; image:string|null;
  desc:string; stock:number|null; hidden:number; revision:number;
};

type Value = string | number | null | Uint8Array;
interface Database {
  exec(sql:string):void;
  prepare(sql:string):{
    run(...params:Value[]):{changes:number};
    get(...params:Value[]):unknown;
    all(...params:Value[]):unknown[];
  };
}

let instance: Database | undefined;
export function db():Database {
  if(instance) return instance;
  const dir=process.env.NAJIDA_DATA_DIR || join(process.cwd(),".local");
  mkdirSync(dir,{recursive:true,mode:0o700});
  const sql:Database = new DatabaseSync(join(dir,"inventory.sqlite"));
  sql.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; BEGIN IMMEDIATE");
  try {
    const {user_version:version} = sql.prepare("PRAGMA user_version").get() as {user_version:number};
    if(version===0){
      sql.exec(`
        CREATE TABLE categories(name TEXT PRIMARY KEY COLLATE NOCASE);
        CREATE TABLE items(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE COLLATE NOCASE NOT NULL,
          category TEXT NOT NULL REFERENCES categories(name) ON UPDATE CASCADE,
          cents INTEGER NOT NULL CHECK(cents>=0),
          description TEXT NOT NULL, image TEXT, photo BLOB,
          stock INTEGER CHECK(stock>=0), hidden INTEGER NOT NULL DEFAULT 0,
          revision INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
        CREATE TABLE failures(at INTEGER NOT NULL);
        PRAGMA user_version=1;
      `);
      for(const p of seed){
        sql.prepare("INSERT OR IGNORE INTO categories VALUES(?)").run(p.category);
        sql.prepare("INSERT INTO items(name,category,cents,description,image) VALUES(?,?,?,?,?)")
          .run(p.name,p.category,Math.round(Number(p.price.slice(3))*100),p.desc,p.image);
      }
    }
    if(version<2){
      sql.exec(`
        CREATE TABLE administrator (
          id INTEGER PRIMARY KEY CHECK(id=1),
          username TEXT,
          salt BLOB,
          password_hash BLOB,
          setup_digest TEXT
        );
        INSERT INTO administrator(id) VALUES(1);
        DELETE FROM sessions;
        DELETE FROM failures;
        PRAGMA user_version=2;
      `);
    }
    sql.exec("COMMIT");
    instance=sql;
    return sql;
  } catch(error){
    sql.exec("ROLLBACK");
    throw error;
  }
}

export function inventory(includeHidden=false):Item[]{
  const rows=db().prepare(`SELECT id,name,category,cents,description AS desc,
    CASE WHEN photo IS NULL THEN image ELSE '/media?id='||id||'&v='||revision END AS image,
    stock,hidden,revision FROM items WHERE hidden=0 OR ?=1 ORDER BY id`).all(Number(includeHidden)) as (Omit<Item,"price">&{cents:number})[];
  return rows.map(({cents,...item})=>({...item,price:"TT$"+(cents/100).toFixed(cents%100?2:0)}));
}

export function categories(){
  return (db().prepare("SELECT name FROM categories ORDER BY name").all() as {name:string}[]).map(row=>row.name);
}
