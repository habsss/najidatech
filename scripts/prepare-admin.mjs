import { createHash, randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Only the local operator can issue a setup link. The website can't issue one.
const dir = process.env.NAJIDA_DATA_DIR || ".local";
const file = join(dir, "inventory.sqlite");
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid port.");
if (!existsSync(file)) throw Error("Open /admin locally before preparing the account.");
const sql = new DatabaseSync(file);
try {
  sql.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
  const token = randomBytes(32).toString("hex");
  const digest = createHash("sha256").update(token).digest("hex");
  const result = sql.prepare(
    "UPDATE administrator SET setup_digest=? WHERE id=1 AND username IS NULL"
  ).run(digest);
  if (!result.changes) throw Error("An administrator already exists. Change the password in the dashboard.");

  const output = join(dir, "create-admin.html");
  writeFileSync(output, `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
<title>Najida Tech · First sign-in</title>
<style>
body{background:#100e16;color:white;font:18px system-ui;text-align:center;padding:12vh 1rem}
a{display:inline-block;background:#7e22ce;color:white;padding:1rem;border-radius:12px;text-decoration:none}
</style>
<h1>Najida Tech</h1>
<p>Choose your username and password on this computer.</p>
<a href="http://localhost:${port}/admin?create=1#${token}">Create admin account →</a>
<p>This private link works once. Keep it on this computer.</p>
</html>`, {mode:0o600});
  sql.exec("COMMIT");
  console.log("Open " + output + " in your browser.");
} finally {
  sql.close();
}
