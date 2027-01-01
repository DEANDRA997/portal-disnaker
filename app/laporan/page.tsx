import { redirect } from "next/navigation";
import { getCurrentUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { bolehLapor, hariWib, geserBulan } from "../lib/dokumen";
import Report from "./Report";
import "../dokumen.css";

export default async function Page({searchParams}: {searchParams: Promise<{bulan?: string}>}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehLapor(user.role)) redirect("/dashboard");
  const input = (await searchParams).bulan;
  const month = input && /^20\d{2}-(0[1-9]|1[0-2])$/.test(input) ? input : hariWib().slice(0,7);
  const start = month + "-01", end = geserBulan(month,1) + "-01";
  const [rows, before, kas] = await prisma.$transaction([
    prisma.transaction.findMany({where:{date:{gte:start,lt:end}}, orderBy:[{date:"asc"},{time:"asc"},{id:"asc"}],
      select:{date:true,time:true,type:true,actor:true,item:true,qty:true,total:true,gov:true,officerCut:true,petugas:true}}),
    prisma.transaction.count({where:{date:{gte:geserBulan(month,-1)+"-01",lt:start}}}),
    prisma.kasNegara.findMany({where:{tanggal:{gte:start,lt:end}},orderBy:{tanggal:"asc"},select:{tanggal:true,jumlah:true,keterangan:true,penerima:true}})
  ],{isolationLevel:"RepeatableRead"});
  return <Report month={month} rows={rows} before={before} kas={kas} />;
}
