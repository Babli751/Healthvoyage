import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "hv_admin";
const MAX_AGE = 60 * 60 * 12; // 12h

function secret(): string {
  return process.env.ADMIN_SECRET ?? "insecure-dev-secret";
}

// token = <expiry>.<hmac(expiry)>
function sign(expiry: number): string {
  const sig = createHmac("sha256", secret()).update(String(expiry)).digest("hex");
  return `${expiry}.${sig}`;
}

function verify(token: string | undefined): boolean {
  if (!token) return false;
  const [expStr, sig] = token.split(".");
  if (!expStr || !sig) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = createHmac("sha256", secret()).update(expStr).digest("hex");
  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession() {
  const expiry = Date.now() + MAX_AGE * 1000;
  const store = await cookies();
  store.set(COOKIE, sign(expiry), {
    httpOnly: true,
    sameSite: "lax",
    // Site runs on plain HTTP (no domain/SSL yet). A Secure cookie would NOT be
    // sent over HTTP, so the session appears lost on every navigation. Enable
    // Secure only when COOKIE_SECURE=1 is set (i.e. once HTTPS is in place).
    secure: process.env.COOKIE_SECURE === "1",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function isAuthed(): Promise<boolean> {
  const store = await cookies();
  return verify(store.get(COOKIE)?.value);
}
