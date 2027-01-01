"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../lib/auth";
import { prisma } from "../lib/prisma";

export async function terbitkan(_:string, form:FormData):Promise<string> {
  const user=await getCurrentUser();
  if(!user) redirect("/login");
  const fields=["nomor","tanggal","tujuan","perihal","isi","tempat","jabatan"] as const;
  const [nomor,tanggal,tujuan,perihal,isi,tempat,jabatan]=fields.map(k=>String(form.get(k)??"").trim());
  if(![nomor,tanggal,tujuan,perihal,isi,tempat,jabatan].every(Boolean) || nomor.length>80 || tujuan.length>250 || perihal.length>250 || isi.length>12000 || tempat.length>100 || jabatan.length>100)
    return "Lengkapi semua kolom dan periksa panjang isinya.";
  const day=new Date(tanggal+"T00:00:00Z");
  if(!/^20\d\d-\d\d-\d\d$/.test(tanggal)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==tanggal) return "Tanggal surat tidak valid.";
  const file=form.get("ttd");
  if(!(file instanceof File)||file.size<24||file.size>300*1024) return "Pilih gambar tanda tangan PNG hingga 300 KB.";
  const bytes=Buffer.from(await file.arrayBuffer());
  if(bytes.subarray(0,8).toString("hex")!=="89504e470d0a1a0a" || bytes.toString("ascii",12,16)!=="IHDR" || bytes.readUInt32BE(16)>4096 || bytes.readUInt32BE(20)>4096)
    return "Gunakan PNG berukuran maksimal 4096 × 4096 piksel.";
  if(form.get("setuju")!=="on") return "Konfirmasi penggunaan tanda tanganmu.";
  const ttd="data:image/png;base64,"+bytes.toString("base64"), id=randomUUID();
  const saved=await prisma.$executeRaw`INSERT INTO disnaker_dokumen.surat
    (id,nomor,tanggal,tujuan,perihal,isi,tempat,pemilik,nama,jabatan,ttd)
    VALUES (${id}::uuid,${nomor},${tanggal}::date,${tujuan},${perihal},${isi},${tempat},${user.id},${user.name},${jabatan},${ttd})
    ON CONFLICT DO NOTHING`;
  if(!saved) return "Nomor surat sudah dipakai. Periksa arsip atau gunakan nomor lain.";
  redirect("/surat?id="+id);
}
