"use client";
import { useState } from "react";
import { angka, uang, hariWib } from "../lib/dokumen";

type Nota = {date:string;time:string;type:string;actor:string|null;item:string;qty:number;total:number;gov:number;officerCut:number;petugas:string|null};
type Kas = {tanggal:string;jumlah:number;keterangan:string|null;penerima:string|null};

export default function Report({month,rows,before,kas}:{month:string;rows:Nota[];before:number;kas:Kas[]}) {
  const [exportError,setExportError]=useState("");
  const period = new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(month+"-01T00:00:00Z"));
  const groups = ["01–07","08–14","15–21","22–28","29–akhir"].slice(0,Math.ceil(new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate()/7)).map(label=>({label,buy:0,sell:0}));
  const staff = new Map<string,{count:number;qty:number;cut:number}>();
  let buy=0,sell=0,gov=0,cut=0;
  for (const r of rows) {
    const week=groups[Math.floor((Number(r.date.slice(-2))-1)/7)];
    if (r.type==="IN") { buy+=r.total; if(week) week.buy+=r.total; }
    if (r.type==="OUT") { sell+=r.total; if(week) week.sell+=r.total; }
    gov+=r.gov; cut+=r.officerCut;
    const name=r.petugas||"Tanpa nama", s=staff.get(name)||{count:0,qty:0,cut:0};
    s.count++; s.qty+=r.qty; s.cut+=r.officerCut; staff.set(name,s);
  }
  const max=Math.max(1,...groups.flatMap(g=>[g.buy,g.sell]));
  const extra=kas.reduce((n,r)=>n+r.jumlah,0);
  const detail=rows.map(r=>[r.date,r.time,r.type,r.actor,r.item,r.qty,r.total,r.gov,r.officerCut,r.petugas]);
  async function excel() {
    setExportError("");
    try { const {unduhExcel}=await import("./excel"); await unduhExcel(month,groups,detail); }
    catch { setExportError("Excel gagal dibuat. Muat ulang halaman dan coba lagi."); }
  }
  function csv() {
    const cell=(v:string|number|null)=>{
      const t=String(v??"");
      return '"'+(typeof v==="string" && /^\s*[=+@-]|^[\t\r\n]/.test(t)?"'":"")+t.replaceAll('"','""')+'"';
    };
    const data=[["Tanggal","Jam","Jenis","Pihak","Barang","Jumlah unit","Nilai ($)","Kas pemerintah ($)","Komisi ($)","Petugas"],...detail];
    const url=URL.createObjectURL(new Blob(["\uFEFF"+data.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a"); a.href=url; a.download="Nota-Disnaker-"+month+".csv"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main className="docs"><nav><a href="/dashboard">← Dashboard</a><form><label>Bulan laporan <input type="month" name="bulan" defaultValue={month} required/></label><button>Tampilkan</button></form><button onClick={excel}>Excel + grafik</button><button onClick={csv}>Unduh CSV</button><button onClick={()=>window.print()}>Cetak / Simpan PDF</button>{exportError&&<span role="alert">{exportError}</span>}</nav>
    <article className="paper"><header><img src="/kota.webp" alt=""/><div>DISNAKER · SATU MIMPI<h1>Laporan operasional bulanan</h1>{period}</div></header>
    <h2>Evaluasi periode</h2><p>{rows.length ? `Tercatat ${angka(rows.length)} nota dari ${staff.size} petugas. Nilai penjualan ${uang(sell)} dan pembelian ${uang(buy)}.` : "Belum ada nota yang tercatat pada periode ini."} Bulan sebelumnya mencatat {angka(before)} nota. {month===hariWib().slice(0,7) && "Bulan ini masih berjalan."}</p>
    <table><tbody>{[["Kas dari transaksi",gov],["Komisi petugas",cut],["Kas Presiden tercatat",extra],["Perubahan kas pemerintah periode ini",gov+extra]].map(([label,n])=><tr key={label}><th>{label}</th><td>{uang(Number(n))}</td></tr>)}</tbody></table>
    <section className="chart"><h2>Nilai transaksi per pekan</h2><p>Panjang batang memakai skala yang sama. Nilai dalam dolar kota.</p>
    {groups.map(g=><div className="week" key={g.label}><b>Tgl {g.label}</b>{([["Pembelian",g.buy],["Penjualan",g.sell]] as const).map(([label,n])=><div className="bar" key={label}><small>{label}</small><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width={100*n/max} height="8" fill={label==="Pembelian"?"#926625":"#19685c"}/></svg><strong>{uang(n)}</strong></div>)}</div>)}</section>
    <h2>Aktivitas petugas</h2><table><thead><tr>{["Petugas","Nota","Unit","Komisi"].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{[...staff].sort((a,b)=>b[1].count-a[1].count).map(([n,s])=><tr key={n}><td>{n}</td><td>{angka(s.count)}</td><td>{angka(s.qty)}</td><td>{uang(s.cut)}</td></tr>)}</tbody></table>
    <h2>Catatan kas Presiden</h2>{kas.length?<table><thead><tr>{["Tanggal","Penerima","Keterangan","Jumlah"].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{kas.map((k,i)=><tr key={i}><td>{k.tanggal}</td><td>{k.penerima}</td><td>{k.keterangan}</td><td>{uang(k.jumlah)}</td></tr>)}</tbody></table>:<p>Tidak ada catatan kas pada periode ini.</p>}
    <h2>Lampiran nota · {angka(rows.length)}</h2><table><thead><tr>{["Tanggal / jam","Jenis / pihak","Rincian barang","Unit","Nilai","Petugas"].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td>{r.date}<br/>{r.time}</td><td>{r.type==="IN"?"Beli":"Jual"}<br/>{r.actor}</td><td>{r.item}</td><td>{angka(r.qty)}</td><td>{uang(r.total)}</td><td>{r.petugas}</td></tr>)}</tbody></table>
    </article></main>;
}
