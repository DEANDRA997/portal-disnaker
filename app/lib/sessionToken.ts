import { createHash } from "node:crypto";

export const sessionSeconds = 24 * 60 * 60;

export function digestToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

