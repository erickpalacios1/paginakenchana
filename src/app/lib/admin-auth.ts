import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "kenchana-admin-session";
const LIFETIME = 60 * 60 * 8;

function adminUsername() {
  return process.env.KENCHANA_ADMIN_USERNAME?.trim() || "admin";
}

function equal(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

function signature(password: string, expires: string) {
  return createHmac("sha256", password).update(`kenchana-admin:${adminUsername()}:${expires}`).digest("hex");
}

export async function isAdmin() {
  const password = process.env.KENCHANA_ADMIN_PASSWORD;
  if (!password) return false;

  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;

  const [expires, signed] = token.split(".");
  return Boolean(signed && Number(expires) > Date.now() && equal(signed, signature(password, expires)));
}

export async function openAdminSession(username: string, input: string) {
  const password = process.env.KENCHANA_ADMIN_PASSWORD;
  if (!password || !equal(username, adminUsername()) || !equal(input, password)) return false;

  const expires = String(Date.now() + LIFETIME * 1000);
  (await cookies()).set(COOKIE, `${expires}.${signature(password, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: LIFETIME,
  });
  return true;
}

export async function closeAdminSession() {
  (await cookies()).delete(COOKIE);
}
