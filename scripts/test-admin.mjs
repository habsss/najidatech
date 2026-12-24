// Run after npm run build. The disposable inventory lives under the build directory.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

test("one-time setup, sign-in, password changes and session revocation", async (t) => {
  const dir = mkdtempSync(join(process.cwd(), ".next", "auth-check-"));
  process.env.NAJIDA_DATA_DIR = dir;
  process.env.NODE_ENV = "production";
  const next = (await import("next")).default;
  const app = next({ dev: false, hostname: "127.0.0.1" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    server.close();
    await app.close();
  });
  process.env.PORT = String(server.address().port);
  const origin = "http://127.0.0.1:" + process.env.PORT;
  const url = origin + "/admin";
  assert.equal((await fetch(url)).status, 200);
  const db = new DatabaseSync(join(dir, "inventory.sqlite"), { readOnly: true });
  t.after(() => db.close());
  await import("./prepare-admin.mjs");
  const setup = readFileSync(join(dir, "create-admin.html"), "utf8").match(/#([a-f0-9]{64})"/)[1];
  const username = "TestOwner";
  const password = randomBytes(24).toString("hex") + " ";
  const nextPassword = randomBytes(24).toString("hex");
  const create = { username, setup, newPassword: password, confirmation: password };
  const updated = { password, newPassword: nextPassword, confirmation: nextPassword };

  async function post(op, fields, expected, cookie = "", from = origin) {
    const body = new FormData();
    for (const [k,v] of Object.entries(fields)) body.set(k,v);
    const res = await fetch(url + "/action?op=" + op, {
      method: "POST", headers: { "X-Najida-Admin": "1", origin: from, cookie }, body,
    });
    assert.equal(res.status, expected, op);
    return res.headers.get("set-cookie")?.split(";")[0];
  }

  await post("create", { ...create, setup: "" }, 403);
  await post("create", create, 403, "", "https://example.org");
  await post("create", { ...create, newPassword: "short", confirmation: "short" }, 400);
  await post("create", create, 200);
  await post("create", create, 403);
  const getAccount = () => db.prepare("SELECT salt,password_hash,setup_digest FROM administrator").get();
  const initial = getAccount();
  assert.equal(initial.setup_digest, null);
  assert.equal(initial.salt.length, 16);
  assert.equal(initial.password_hash.length, 64);
  await post("login", { key: "retired" }, 400);
  await post("login", { username: "another", password }, 401);
  await post("login", { username, password: password.trim() }, 401);
  const first = await post("login", { username, password }, 200);
  const second = await post("login", { username, password }, 200);
  await post("password", updated, 401);
  await post("password", { ...updated, confirmation: "different" }, 400, first);
  await post("password", { ...updated, password: "incorrect" }, 401, first);
  await post("password", updated, 200, first);
  assert.notDeepEqual(getAccount().salt, initial.salt);
  assert.notDeepEqual(getAccount().password_hash, initial.password_hash);
  await post("category", {name:"Session check"}, 401, first);
  await post("category", {name:"Session check"}, 401, second);
  await post("login", { username, password }, 401);
  const current = await post("login", { username, password: nextPassword }, 200);
  await post("logout", {}, 200, current);
  await post("password", updated, 401, current);
  for(let i=0;i<4;i++) await post("login", { username, password }, 401);
  await post("login", { username, password }, 429);
});
