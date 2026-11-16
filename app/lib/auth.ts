import "server-only";

import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SESSION_COOKIE = "portal_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // Pertahankan masa sesi 24 jam.
const PASSWORD_KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
  N: 32768,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

type SessionPayload = {
  sub: string;
  iat: number;
  exp: number;
};

export type AuthenticatedUser = {
  id: string;
  username: string;
  name: string;
  role: string;
};

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "AUTH_SECRET belum dikonfigurasi atau panjangnya kurang dari 32 byte."
    );
  }
  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(value)
    .digest("base64url");
}

function createSessionToken(userId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: userId,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  try {
    if (!token || token.length > 2048) return null;

    const [encodedPayload, providedSignature, ...extra] = token.split(".");
    if (!encodedPayload || !providedSignature || extra.length > 0) return null;

    const expectedSignature = Buffer.from(sign(encodedPayload), "base64url");
    const actualSignature = Buffer.from(providedSignature, "base64url");
    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    const now = Math.floor(Date.now() / 1000);
    if (
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number" ||
      payload.exp <= now ||
      payload.iat > now + 60 ||
      payload.exp - payload.iat > SESSION_TTL_SECONDS
    ) {
      return null;
    }

    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function createAuthSession(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  // Hapus cookie lama yang sebelumnya dapat dipalsukan.
  cookieStore.delete("userRole");
  cookieStore.delete("userName");
}

export async function clearAuthSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete("userRole");
  cookieStore.delete("userName");
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  // Identitas dan role selalu diambil dari database, bukan dari cookie.
  return prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
    },
  });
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
