"use server";

import { getCurrentUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { hariWib, bolehLapor } from "../lib/dokumen";

export async function notaPeriode(periode: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sesi berakhir.");
  if (!/^\d{4}-(0[1-9]|1[0-2])(-([0-2][0-9]|3[01]))?$/.test(periode)) {
    throw new Error("Periode tidak valid.");
  }
  if (!bolehLapor(user.role) && periode !== hariWib()) throw new Error("Akses ditolak.");
  return prisma.transaction.findMany({
    where: { date: periode.length === 10 ? periode : { startsWith: periode + "-" } },
    orderBy: [{ date: "desc" }, { time: "desc" }, { createdAt: "desc" }, { id: "desc" }],
  });
}
