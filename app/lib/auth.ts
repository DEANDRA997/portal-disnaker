import "server-only";
import { digestToken, sessionSeconds } from "./sessionToken";

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SESSION_COOKIE = "portal_session";

const PASSWORD_KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
  N: 32768,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

export type AuthenticatedUser = {
  id: string;
  username: string;
  name: string;
  role: string;
};

export async function createAuthSession(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });

  // Hapus cookie lama yang sebelumnya dapat dipalsukan.
  cookieStore.delete("userRole");
  cookieStore.delete("userName");
}

export async function clearAuthSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await prisma.$executeRaw`DELETE FROM disnaker_auth.session WHERE token_digest = ${digestToken(token)}`;
  }
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete("userRole");
  cookieStore.delete("userName");
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [user] = await prisma.$queryRaw<AuthenticatedUser[]>
    `SELECT u.id, u.username, u.name, u.role FROM public."User" u
     JOIN disnaker_auth.session s ON s.user_id = u.id
     WHERE s.token_digest = ${digestToken(token)} AND s.expires_at > clock_timestamp()`;
  return user ?? null;
}

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = await derivePassword(password, salt);
  return [
    "scrypt",
    String(SCRYPT_OPTIONS.N),
    String(SCRYPT_OPTIONS.r),
    String(SCRYPT_OPTIONS.p),
    salt.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  storedPassword: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  // Migrasi bertahap untuk akun lama yang password-nya masih plaintext.
  if (!storedPassword.startsWith("scrypt$")) {
    const supplied = Buffer.from(password, "utf8");
    const stored = Buffer.from(storedPassword, "utf8");
    const valid =
      supplied.length === stored.length && timingSafeEqual(supplied, stored);
    return { valid, needsRehash: valid };
  }

  const parts = storedPassword.split("$");
  if (parts.length !== 6) return { valid: false, needsRehash: false };

  const [, n, r, p, saltText, keyText] = parts;
  if (
    Number(n) !== SCRYPT_OPTIONS.N ||
    Number(r) !== SCRYPT_OPTIONS.r ||
    Number(p) !== SCRYPT_OPTIONS.p
  ) {
    return { valid: false, needsRehash: false };
  }

  try {
    const salt = Buffer.from(saltText, "base64url");
    const expectedKey = Buffer.from(keyText, "base64url");
    if (salt.length !== 16 || expectedKey.length !== PASSWORD_KEY_LENGTH) {
      return { valid: false, needsRehash: false };
    }

    const actualKey = await derivePassword(password, salt);
    return {
      valid: timingSafeEqual(actualKey, expectedKey),
      needsRehash: false,
    };
  } catch {
    return { valid: false, needsRehash: false };
  }
}
