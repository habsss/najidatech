import "server-only";
import { connection } from "next/server";
import { inventory } from "./store";

// The public build uses a static snapshot with the same display fields.
export async function storefront() {
  await connection();
  return inventory().map(({id, name, desc, category, price, image, stock}) => ({
    id, name, desc, category, price, image, soldOut: stock === 0,
  }));
}

export type StoreProduct = Awaited<ReturnType<typeof storefront>>[number];
