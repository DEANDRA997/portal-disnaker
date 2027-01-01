import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { bolehLapor, hariWib } from "../lib/dokumen";
import Form, { PrintButton } from "./Form";
import "../dokumen.css";

type Entry={id:string;nomor:string;tanggal:string;perihal:string;nama:string};
type Letter=Entry & {tujuan:string;isi:string;tempat:string;jabatan:string;ttd:string};
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}) {
  const user=await getCurrentUser();
  if(!user) redirect("/login");
  const {id}=await searchParams, all=bolehLapor(user.role);
  if(id){
    if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) notFound();
    const [s]=await prisma.$queryRaw<Letter[]>`SELECT id,nomor,to_char(tanggal,'YYYY-MM-DD') AS tanggal,tujuan,perihal,isi,tempat,nama,jabatan,ttd
      FROM disnaker_dokumen.surat WHERE id=${id}::uuid AND (pemilik=${user.id} OR ${all})`;
    if(!s) notFound();
    return <main className="docs"><nav><a href="/surat">← Arsip surat</a><PrintButton/></nav><article className="paper letter">
      <img className="watermark" src="/kota.webp" alt=""/><header><img src="/kota.webp" alt=""/><div>PEMERINTAH KOTA SATU MIMPI<h1>Dinas Industri dan Ketenagakerjaan</h1>Kantor Disnaker · Galileo Park</div></header>
      <dl><dt>Nomor</dt><dd>{s.nomor}</dd><dt>Perihal</dt><dd>{s.perihal}</dd></dl><p>Kepada Yth.<br/><b>{s.tujuan}</b></p>
      <div className="letterBody">{s.isi}</div><section className="signature"><p>{s.tempat}, {new Intl.DateTimeFormat("id-ID",{dateStyle:"long",timeZone:"UTC"}).format(new Date(s.tanggal+"T00:00:00Z"))}</p><strong>{s.jabatan}</strong><img src={s.ttd} alt={"Tanda tangan "+s.nama}/><b>{s.nama}</b></section>
    </article></main>;
  }
  const entries=await prisma.$queryRaw<Entry[]>`SELECT id,nomor,to_char(tanggal,'YYYY-MM-DD') AS tanggal,perihal,nama FROM disnaker_dokumen.surat WHERE pemilik=${user.id} OR ${all} ORDER BY tanggal DESC,dibuat DESC`;
  return <main className="docs"><nav><a href="/dashboard">← Dashboard</a></nav><article className="paper"><header><img src="/kota.webp" alt=""/><div>DISNAKER · SATU MIMPI<h1>Surat keluar</h1></div></header>
    <Form nama={user.name} jabatan={user.role} tanggal={hariWib()}/><h2>Arsip surat</h2>
    {entries.length?<table><thead><tr><th>Nomor surat</th><th>Tanggal</th><th>Perihal</th><th>Penandatangan</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td><a href={"/surat?id="+e.id}>{e.nomor}</a></td><td>{e.tanggal}</td><td>{e.perihal}</td><td>{e.nama}</td></tr>)}</tbody></table>:<p>Belum ada surat dalam arsip ini.</p>}</article></main>;
}
