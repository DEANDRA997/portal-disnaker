import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { hashPassword, verifyPassword } from "./auth";

import { digestToken } from "./sessionToken";
const denied = "ID petugas atau kata sandi salah.";
const locked = "Tiga percobaan gagal. Coba lagi setelah 15 menit.";
const busy = "Login sedang diproses. Coba lagi sebentar.";
type Result = { token: string } | { message: string };
type Tx = Prisma.TransactionClient;

function attemptKey(kind: string, value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Periksa AUTH_SECRET.");
  return createHmac("sha256", secret).update(kind + ":" + value).digest("hex");
}

async function tryLock(tx: Tx, key: string) {
  const [row] = await tx.$queryRaw<{ acquired: boolean }[]>
    `SELECT pg_try_advisory_xact_lock(hashtextextended(${key}, 0)) AS acquired`;
  return row.acquired;
}

export async function authorizeLogin(username: string, password: string): Promise<Result> {
  if (typeof username !== "string" || typeof password !== "string" ||
      username.length > 100 || password.length > 1024) return { message: denied };
  const id = username.trim();
  const keys = [attemptKey("user", id.toLowerCase())];
  if (process.env.VERCEL === "1") {
    const ip = (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim();
    if (!ip) throw new Error("Alamat klien Vercel tidak tersedia.");
    keys.push(attemptKey("ip", ip));
  }

  return prisma.$transaction(async tx => {
    for (const key of keys.sort()) {
      if (!(await tryLock(tx, key))) return { message: busy };
    }
    const list = Prisma.join(keys);
    const [attempt] = await tx.$queryRaw<{ failures: number }[]>
      `SELECT COALESCE(MAX(failures), 0) AS failures FROM disnaker_auth.attempt
       WHERE key IN (${list}) AND expires_at > clock_timestamp()`;
    if (attempt.failures >= 3) return { message: locked };

    const user = id ? await tx.user.findUnique({ where: { username: id } }) : null;
    const check = user && password ? await verifyPassword(password, user.password) : null;
    if (!user || !check?.valid) {
      for (const key of keys) {
        await tx.$executeRaw`INSERT INTO disnaker_auth.attempt AS a (key, failures, expires_at)
          VALUES (${key}, 1, clock_timestamp() + interval '15 minutes')
          ON CONFLICT (key) DO UPDATE SET
            failures = CASE WHEN a.expires_at <= clock_timestamp() THEN 1 ELSE a.failures + 1 END,
            expires_at = clock_timestamp() + interval '15 minutes'`;
      }
      // Housekeeping is bounded per request and uses the expiry index.
      await tx.$executeRaw`DELETE FROM disnaker_auth.attempt WHERE key IN (
        SELECT key FROM disnaker_auth.attempt WHERE expires_at <= clock_timestamp()
        ORDER BY expires_at LIMIT 8 FOR UPDATE SKIP LOCKED)`;
      return { message: attempt.failures >= 2 ? locked : denied };
    }

    await tx.$executeRaw`DELETE FROM disnaker_auth.attempt WHERE key IN (${list})`;
    if (!(await tryLock(tx, "disnaker:session-allocation"))) return { message: busy };
    await tx.$executeRaw`DELETE FROM disnaker_auth.session WHERE expires_at <= clock_timestamp()`;
    const [available] = await tx.$queryRaw<{ slot: number }[]>
      `SELECT s.slot FROM generate_series(1, 10) s(slot)
       LEFT JOIN disnaker_auth.session a ON a.slot = s.slot
       WHERE a.user_id = ${user.id} OR a.slot IS NULL
       ORDER BY (a.user_id IS NOT NULL) DESC, s.slot LIMIT 1`;
    if (!available) return { message: "10 petugas sedang login. Coba lagi setelah ada yang keluar." };
    if (check.needsRehash) {
      await tx.user.updateMany({ where: { id: user.id, password: user.password },
        data: { password: await hashPassword(password) } });
    }
    const token = randomBytes(32).toString("hex");
    await tx.$executeRaw`INSERT INTO disnaker_auth.session (slot,user_id,token_digest,expires_at)
      VALUES (${available.slot}, ${user.id}, ${digestToken(token)}, clock_timestamp() + interval '24 hours')
      ON CONFLICT (slot) DO UPDATE SET token_digest = EXCLUDED.token_digest, expires_at = EXCLUDED.expires_at`;
    return { token };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 10000 });
}
