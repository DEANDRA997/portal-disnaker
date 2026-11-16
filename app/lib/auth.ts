"use server";

import { prisma } from "./lib/prisma";
import {
  clearAuthSession,
  createAuthSession,
  getCurrentUser,
  hashPassword,
  verifyPassword,
  type AuthenticatedUser,
} from "./lib/auth";

const VALID_ROLES = ["STAFF", "WAMEN", "MENTERI", "ADMIN", "WAKIL", "WAKIL MENTERI"];

async function requireAuth(allowedRoles?: string[]): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Sesi tidak valid atau telah berakhir. Silakan login kembali.");
  }

  if (allowedRoles?.length) {
    const userRole = user.role.toUpperCase().trim();
    const isAllowed = allowedRoles.some((role) => role.toUpperCase().trim() === userRole);
    if (!isAllowed) {
      throw new Error("Akses ditolak: akun tidak memiliki izin untuk tindakan ini.");
    }
  }

  return user;
}

export async function getTransactions(limit = 20, skip = 0) {
  try {
    await requireAuth();
    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        take: limit,
        skip,
        orderBy: { createdAt: "desc" },
      }),
      prisma.transaction.count(),
    ]);

    return {
      transactions,
      total,
      hasMore: skip + transactions.length < total,
    };
  } catch (error) {
    console.error("Gagal mengambil data transaksi:", error);
    return { transactions: [], total: 0, hasMore: false };
  }
}

export async function getWarehouseStock() {
  try {
    await requireAuth();
    const stocks = await prisma.warehouseStock.findMany();
    if (stocks.length === 0) return null;

    const stockMap: Record<string, number> = {};
    stocks.forEach((stock) => {
      stockMap[stock.itemName] = stock.quantity;
    });
    return stockMap;
  } catch (error) {
    console.error("Gagal mengambil stok gudang:", error);
    return null;
  }
}

export async function initializeDefaultStock(defaultStock: Record<string, number>) {
  try {
    await requireAuth(["ADMIN"]);
    if (!defaultStock || typeof defaultStock !== "object" || Array.isArray(defaultStock)) {
      return false;
    }

    const entries = Object.entries(defaultStock);
    if (entries.length > 100) return false;

    const operations = entries.map(([itemName, quantity]) => {
      if (!itemName.trim() || !Number.isSafeInteger(quantity) || quantity < 0) {
        throw new Error("Data stok awal tidak valid.");
      }
      return prisma.warehouseStock.upsert({
        where: { itemName: itemName.trim() },
        update: {},
        create: { itemName: itemName.trim(), quantity },
      });
    });

    await prisma.$transaction(operations);
    return true;
  } catch (error) {
    console.error("Gagal menginisialisasi stok:", error);
    return false;
  }
}

export async function saveTransaction(
  data: any,
  cartItems: Array<{ item: string; qty: number; price?: number }>
) {
  try {
    const user = await requireAuth();
    await prisma.$transaction(async (tx) => {
      await tx.transaction.create({
        data: {
          date: data.date,
          time: data.time,
          type: data.type,
          item: data.item,
          actor: data.actor,
          qty: data.qty,
          price: data.price,
          total: data.total,
          gov: data.gov,
          officerCut: data.officerCut,
          // Nama petugas ditentukan server, bukan nilai dari browser.
          petugas: user.name,
        },
      });

      for (const cart of cartItems) {
        const baseName = cart.item.replace("[PROMO] ", "").trim();
        const qtyChange = data.type === "IN" ? cart.qty : -cart.qty;
        await tx.warehouseStock.upsert({
          where: { itemName: baseName },
          update: { quantity: { increment: qtyChange } },
          create: {
            itemName: baseName,
            quantity: qtyChange > 0 ? qtyChange : 0,
          },
        });
      }
    });
    return { success: true };
  } catch (error) {
    console.error("Gagal menyimpan transaksi & stok:", error);
    return { success: false, message: "Transaksi gagal disimpan." };
  }
}

export async function loginUser(username: string, password: string) {
  try {
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password ||
      username.length > 100 ||
      password.length > 1024
    ) {
      return { success: false, message: "ID Petugas atau Kata Sandi salah!" };
    }

    const user = await prisma.user.findUnique({
      where: { username: username.trim() },
    });
    if (!user) {
      return { success: false, message: "ID Petugas atau Kata Sandi salah!" };
    }

    const passwordCheck = await verifyPassword(password, user.password);
    if (!passwordCheck.valid) {
      return { success: false, message: "ID Petugas atau Kata Sandi salah!" };
    }

    if (passwordCheck.needsRehash) {
      await prisma.user.update({
        where: { id: user.id },
        data: { password: await hashPassword(password) },
      });
    }

    await createAuthSession(user.id);
    return { success: true };
  } catch (error) {
    console.error("Gagal melakukan login:", error);
    return {
      success: false,
      message: "Terjadi kesalahan sistem. Periksa konfigurasi autentikasi server.",
    };
  }
}

export async function logoutUser() {
  await clearAuthSession();
  return { success: true };
}

export async function getActiveUser() {
  try {
    return await getCurrentUser();
  } catch (error) {
    console.error("Gagal memverifikasi sesi pengguna:", error);
    return null;
  }
}

export async function getAllUsers() {
  try {
    await requireAuth(["ADMIN"]);
    // Jangan pernah mengirim password/hash password ke browser.
    return await prisma.user.findMany({
      select: { id: true, username: true, name: true, role: true },
      orderBy: { role: "asc" },
    });
  } catch (error) {
    console.error("Gagal mengambil daftar pengguna:", error);
    return [];
  }
}

export async function createUser(data: {
  username: string;
  name: string;
  role: string;
  password: string;
}) {
  try {
    await requireAuth(["ADMIN"]);
    if (
      !data ||
      typeof data.username !== "string" ||
      typeof data.name !== "string" ||
      typeof data.role !== "string" ||
      typeof data.password !== "string"
    ) {
      return { success: false, message: "Data akun tidak valid." };
    }

    const username = data.username.trim();
    const name = data.name.trim();
    const role = data.role.toUpperCase().trim();
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
      return { success: false, message: "Username harus 3–50 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung." };
    }
    if (!name || name.length > 100 || !VALID_ROLES.includes(role)) {
      return { success: false, message: "Nama atau role akun tidak valid." };
    }
    if (data.password.length < 10 || data.password.length > 1024) {
      return { success: false, message: "Kata sandi baru minimal 10 karakter." };
    }

    await prisma.user.create({
      data: {
        username,
        name,
        role,
        password: await hashPassword(data.password),
      },
    });
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error?.code === "P2002"
        ? "Username sudah digunakan."
        : error.message || "Gagal membuat akun.",
    };
  }
}

export async function resetUserPassword(id: string, newPassword: string) {
  try {
    await requireAuth(["ADMIN"]);
    if (typeof id !== "string" || !id || typeof newPassword !== "string" || newPassword.length < 10 || newPassword.length > 1024) {
      return { success: false, message: "ID atau kata sandi baru tidak valid. Minimal 10 karakter." };
    }
    await prisma.user.update({
      where: { id },
      data: { password: await hashPassword(newPassword) },
    });
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Gagal mereset kata sandi.",
    };
  }
}

export async function deleteUser(id: string) {
  try {
    const currentUser = await requireAuth(["ADMIN"]);
    if (typeof id !== "string" || !id) {
      return { success: false, message: "ID pengguna tidak valid." };
    }
    if (id === currentUser.id) {
      return { success: false, message: "Admin tidak dapat menghapus akun yang sedang digunakan." };
    }
    await prisma.user.delete({ where: { id } });
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Gagal menghapus pegawai.",
    };
  }
}

export async function getKasNegara() {
  try {
    await requireAuth();
    return await prisma.kasNegara.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Gagal mengambil Kas Negara:", error);
    return [];
  }
}

export async function addKasNegara(data: {
  tanggal: string;
  jumlah: number;
  keterangan: string;
  penerima: string;
}) {
  try {
    const user = await requireAuth(["MENTERI", "ADMIN"]);
    if (
      !data ||
      typeof data.tanggal !== "string" ||
      typeof data.keterangan !== "string" ||
      typeof data.jumlah !== "number" ||
      !Number.isFinite(data.jumlah) ||
      data.jumlah <= 0
    ) {
      return { success: false, message: "Data kas tidak valid." };
    }

    await prisma.kasNegara.create({
      data: {
        tanggal: data.tanggal,
        jumlah: data.jumlah,
        keterangan: data.keterangan.trim().slice(0, 500),
        penerima: user.name,
      },
    });
    return { success: true };
  } catch (error) {
    console.error("Gagal mencatat Kas Presiden:", error);
    return { success: false, message: "Gagal mencatat Kas Presiden." };
  }
}

export async function updateTransaction(
  id: string,
  updatedData: { date: string; time: string; actor: string }
) {
  try {
    const user = await requireAuth();
    const oldTrx = await prisma.transaction.findUnique({ where: { id } });
    if (!oldTrx) return { success: false, message: "Transaksi tidak ditemukan." };

    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id },
        data: {
          date: updatedData.date,
          time: updatedData.time,
          actor: updatedData.actor,
        },
      });
      await tx.auditLog.create({
        data: {
          action: "EDIT_TRANSAKSI",
          details: `Mengedit transaksi ID ${id} (${oldTrx.item}). Pihak: ${oldTrx.actor} -> ${updatedData.actor}. Tanggal: ${oldTrx.date} -> ${updatedData.date}.`,
          executor: user.name,
          role: user.role,
        },
      });
    });
    return { success: true, message: "Transaksi berhasil diperbarui" };
  } catch (error) {
    console.error("Gagal memperbarui transaksi:", error);
    return { success: false, message: "Gagal memperbarui transaksi di database." };
  }
}

export async function deleteTransaction(id: string) {
  try {
    const user = await requireAuth();
    const trx = await prisma.transaction.findUnique({ where: { id } });
    if (!trx) return { success: false, message: "Transaksi tidak ditemukan" };

    await prisma.$transaction(async (tx) => {
      const items = trx.item.split(", ");
      for (const itemStr of items) {
        const firstXIndex = itemStr.indexOf("x ");
        if (firstXIndex === -1) continue;

        const qty = parseInt(itemStr.substring(0, firstXIndex), 10);
        if (!Number.isSafeInteger(qty) || qty <= 0) continue;
        const rawItemName = itemStr.substring(firstXIndex + 2);
        const cleanItemName = rawItemName.replace("[PROMO] ", "").trim();
        const isOut = trx.type === "OUT";
        await tx.warehouseStock.upsert({
          where: { itemName: cleanItemName },
          update: {
            quantity: isOut ? { increment: qty } : { decrement: qty },
          },
          create: {
            itemName: cleanItemName,
            quantity: isOut ? qty : -qty,
          },
        });
      }

      await tx.transaction.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          action: "HAPUS_TRANSAKSI",
          details: `Menghapus transaksi senilai $${trx.total}. Barang: ${trx.item}. Pihak Terkait: ${trx.actor}. Diinput awal oleh: ${trx.petugas}`,
          executor: user.name,
          role: user.role,
        },
      });
    });

    return { success: true, message: "Transaksi dihapus." };
  } catch (error) {
    console.error("Gagal menghapus transaksi:", error);
    return { success: false, message: "Gagal menghapus dan memulihkan stok di database." };
  }
}

export async function getAuditLogs() {
  try {
    await requireAuth(["ADMIN"]);
    return await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  } catch (error) {
    console.error("Gagal mengambil audit log:", error);
    return [];
  }
}
