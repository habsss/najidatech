// Build only the customer-facing pages in an empty project. Never copy the
// local server, its environment, or its database into the hosting directory.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const directory = process.env.NAJIDA_DATA_DIR || ".local";
const db = new DatabaseSync(join(directory, "inventory.sqlite"), { readOnly: true });
const rows = db.prepare(`
  SELECT id, name, category, cents, description, stock = 0 AS soldOut,
         image, photo
  FROM items WHERE hidden = 0 ORDER BY id
`).all();
db.close();

mkdirSync("build", {recursive: true});
const stage = mkdtempSync(resolve("build", "storefront-"));
const app = join(stage, "src", "app");
for (const folder of ["about", "products", "services"]) {
  mkdirSync(join(app, folder), {recursive: true});
}
for (const file of [
  "layout.tsx", "page.tsx", "favicon.ico", "globals.css", "header.tsx", "data.ts",
  "services.tsx", "product.tsx", "products/catalogue.tsx", "products/page.tsx",
  "about/page.tsx", "services/page.tsx",
]) {
  copyFileSync(join("src", "app", file), join(app, file));
}
copyFileSync("postcss.config.mjs", join(stage, "postcss.config.mjs"));
copyFileSync("tsconfig.json", join(stage, "tsconfig.json"));
writeFileSync(join(stage, "next.config.mjs"), `
export default {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};
`);
const assets = join(stage, "public");
mkdirSync(join(assets, "products"), { recursive:true });
for (const name of ["logo.png", "logo-icon.png", "mascot-gestures.png"]) {
  copyFileSync(join("public", name), join(assets, name));
}

const catalogue = rows.map(({id, name, category, cents, description, soldOut, image, photo}) => {
  if (photo) {
    image = "/products/upload-" + id + ".webp";
    writeFileSync(join(assets, image), photo);
  } else if (image) {
    if (!/^\/products\/[\w-]+\.(?:jpe?g|webp|png)$/i.test(image)) {
      throw Error("Unexpected product image path for " + id);
    }
    copyFileSync(join("public", image), join(assets, image));
  }
  const price = "TT$" + (cents / 100).toFixed(cents % 100 ? 2 : 0);
  return { id, name, category, price, desc: description, image, soldOut: Boolean(soldOut) };
});
writeFileSync(join(app, "catalogue.json"), JSON.stringify(catalogue));
writeFileSync(join(app, "storefront.ts"), `
import items from "./catalogue.json";
export type StoreProduct = {
  id:number; name:string; category:string; price:string; desc:string; image:string|null; soldOut:boolean;
};
export async function storefront(): Promise<StoreProduct[]> { return items; }
`);

const result = spawnSync(process.execPath, [resolve("node_modules/next/dist/bin/next"), "build"], {
  cwd: stage, stdio: "inherit", env: {...process.env, NEXT_TELEMETRY_DISABLED: "1"},
});
if (result.error) throw result.error;
if (result.status !== 0) throw Error("Storefront build failed.");

const output = join(stage, "out");
for (const file of ["index.html", "products/index.html", "services/index.html", "about/index.html", "404.html"]) {
  if (!existsSync(join(output, file))) throw Error("Missing page: " + file);
}
for (const file of readdirSync(output, {recursive: true, withFileTypes: true})) {
  // The framework's _next/static/media directory contains the favicon. Only
  // the root /media route belongs to the private SQLite image handler.
  if ((file.parentPath === output && file.name === "media") ||
      /^(admin|\.local|\.env.*|node_modules|.*\.(sqlite.*|db|map|pem|key))$/i.test(file.name)) {
    throw Error("Private or unexpected output: " + file.name);
  }
  if (!file.isFile() || !/\.(?:html|js|json|txt)$/.test(file.name)) continue;
  const text = readFileSync(join(file.parentPath, file.name), "utf8");
  if (/inventory\.sqlite|admin-key\.txt|create-admin\.html|najida_admin|setup_digest|password_hash|\/admin\/action|\/media\?id=/.test(text)) {
    throw Error("Private reference in " + file.name);
  }
}
// Netlify serves this file as header rules for a manual static deploy.
writeFileSync(join(output, "_headers"), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`);
mkdirSync("out", {recursive: true});
const target = join("out", "Najida-Tech-" + new Date().toISOString().replace(/[:.]/g,"-"));
renameSync(output, target);
console.log("Static storefront ready:", target, "with", catalogue.length, "products.");
