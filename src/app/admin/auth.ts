import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "../store";

const cookie = "najida_admin";
const lifetime = 8 * 3600;

export async function localHost() {
  const host = (await headers()).get("host") ?? "";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? host : null;
}

// Only high-entropy random tokens use a fast digest. Passwords use scrypt.
function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function derive(password: string, salt: Uint8Array): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, hash) => error ? reject(error) : resolve(hash));
  });
}

export function hasAccount() {
  return Boolean(db().prepare("SELECT 1 FROM administrator WHERE username IS NOT NULL").get());
}

export async function authorized() {
  const token = (await cookies()).get(cookie)?.value;
  return Boolean(token && await localHost() &&
    db().prepare("SELECT 1 FROM sessions WHERE token=? AND expires>?").get(digest(token), Date.now()));
}

export async function createAccount(token: string, username: string, password: string) {
  const sql = db();
  const proof = digest(token);
  if (!sql.prepare("SELECT 1 FROM administrator WHERE username IS NULL AND setup_digest=?").get(proof)) {
    return false;
  }
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  // Consume the link atomically, even if two setup forms are submitted together.
  return sql.prepare(`UPDATE administrator SET username=?, salt=?, password_hash=?, setup_digest=NULL
    WHERE id=1 AND username IS NULL AND setup_digest=?`).run(username, salt, hash, proof).changes === 1;
}

type Account = { username: string; salt: Uint8Array; password_hash: Uint8Array };

async function verify(password: string, username?: string) {
  const sql = db();
  const now = Date.now();
  // Reserve an attempt before doing asynchronous work so parallel requests count too.
  sql.prepare("DELETE FROM failures WHERE at<=?").run(now - 60000);
  const attempt = sql.prepare(`INSERT INTO failures(at) SELECT ?
    WHERE (SELECT count(*) FROM failures)<5 RETURNING rowid`).get(now) as {rowid:number} | undefined;
  if (!attempt) return { status: 429 } as const;
  const account = sql.prepare(
    "SELECT username, salt, password_hash FROM administrator WHERE username IS NOT NULL"
  ).get() as Account | undefined;
  if (!account) return { status: 401 } as const;
  const supplied = await derive(password, account.salt);
  if (!timingSafeEqual(supplied, account.password_hash) ||
      (username !== undefined && username.toLowerCase() !== account.username.toLowerCase())) {
    return { status: 401 } as const;
  }
  sql.prepare("DELETE FROM failures WHERE rowid=? AND at=?").run(attempt.rowid, now);
  return { status: 200, salt: account.salt } as const;
}

export async function login(username: string, password: string, secure: boolean) {
  const result = await verify(password, username);
  if (result.status !== 200) return result.status;
  const sql = db();
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  sql.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
  // A password change during verification must not mint a session for the old password.
  const created = sql.prepare(`INSERT INTO sessions(token,expires)
    SELECT ?,? FROM administrator WHERE salt=?`).run(digest(token), now + lifetime * 1000, result.salt);
  if (!created.changes) return 401;
  (await cookies()).set(cookie, token, {
    httpOnly: true, sameSite: "strict", secure, path: "/", maxAge: lifetime,
  });
  return 200;
}

export async function changePassword(current: string, next: string) {
  const jar = await cookies();
  const token = jar.get(cookie)?.value;
  if (!token) return 401;
  const result = await verify(current);
  if (result.status !== 200) return result.status;
  const salt = randomBytes(16);
  const hash = await derive(next, salt);
  const sql = db();
  sql.exec("BEGIN IMMEDIATE");
  try {
    const updated = sql.prepare(`UPDATE administrator SET salt=?, password_hash=?
      WHERE salt=? AND EXISTS (SELECT 1 FROM sessions WHERE token=? AND expires>?)`)
      .run(salt, hash, result.salt, digest(token), Date.now());
    if (!updated.changes) {
      sql.exec("ROLLBACK");
      return 401;
    }
    sql.exec("DELETE FROM sessions; DELETE FROM failures; COMMIT");
  } catch (error) {
    sql.exec("ROLLBACK");
    throw error;
  }
  jar.delete(cookie);
  return 200;
}

export async function logout() {
  const jar = await cookies();
  db().prepare("DELETE FROM sessions WHERE token=?").run(digest(jar.get(cookie)?.value ?? ""));
  jar.delete(cookie);
}
