"use client";
import { useActionState, useState } from "react";
import { terbitkan } from "./actions";

export function PrintButton() {
  return <button onClick={()=>window.print()}>Cetak / Simpan PDF</button>;
}
export default function Form({nama,jabatan,tanggal}:{nama:string;jabatan:string;tanggal:string}) {
  const [message,action,pending]=useActionState(terbitkan,"");
  const [fileError,setFileError]=useState("");
  return <form className="letterForm" action={action}>
    <h2>Buat surat keluar</h2>
    <label>Nomor surat<input name="nomor" required maxLength={80}/></label>
    <label>Tanggal surat<input name="tanggal" type="date" defaultValue={tanggal} required/></label>
    <label>Tujuan<input name="tujuan" required maxLength={250}/></label>
    <label>Perihal<input name="perihal" required maxLength={250}/></label>
    <label className="wide">Isi surat<textarea name="isi" rows={9} required maxLength={12000}/></label>
    <label>Ditetapkan di<input name="tempat" defaultValue="Galileo" required maxLength={100}/></label>
    <label>Nama penandatangan<input value={nama} readOnly/></label>
    <label>Jabatan penandatangan<input name="jabatan" defaultValue={jabatan} required maxLength={100}/></label>
    <label>Tanda tangan PNG · maks. 300 KB<input name="ttd" type="file" accept="image/png" required onChange={e=>setFileError((e.target.files?.[0]?.size??0)>307200?"Ukuran tanda tangan melebihi 300 KB.":"")}/></label>
    <label className="wide"><span><input type="checkbox" name="setuju" required/> Saya menyetujui isi surat dan penggunaan tanda tangan saya.</span></label>
    {(message||fileError)&&<p className="wide" role="alert">{fileError||message}</p>}
    <button disabled={pending||!!fileError}>{pending?"Menyimpan…":"Terbitkan dan buka surat"}</button>
  </form>;
}
