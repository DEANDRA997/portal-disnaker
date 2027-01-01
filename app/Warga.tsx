'use client'
import {useState,useRef} from 'react'
import {masterKomoditas as catalog,keys,display} from './lib/catalog'
import { ikonBarang } from "./lib/ikonBarang";
import {facade} from './lib/art'
import history from './lib/riwayat.json'

const types=['Penerimaan Disnaker','Harga jual warga','Harga jual instansi']
const states=['Semua','EMPTY','OPEN','HOLD']
const money=(n:number)=>'$'+n.toLocaleString('id-ID')
const price=(key:string)=>{const x=catalog[key];return [x.buyPrice,x.sellWarga,x.sellInstansi]}
const art=(key:string)=><span style={{display:'inline-flex'}} dangerouslySetInnerHTML={{__html:ikonBarang(key)}}/>
function Trend({item,mode}:{item:string,mode:number}){
 const previous=(history as Record<string,number[][]>)[item]
 const points=previous?.slice(-6).map(row=>row[mode])||[]
 if(!points.length||points.some(n=>!Number.isFinite(n)||n<=0))return <small>Riwayat harga belum tersedia</small>
 const now=price(item)[mode]
 points.push(now)
 const diff=(now/points[0]-1)*100,low=Math.min(...points),high=Math.max(...points)
 return <span className={'spread trend '+(diff>0?'up':diff<0?'down':'flat')}>
 {diff===0?'Tetap':(diff>0?'↗ Naik ':'↘ Turun ')+Math.abs(diff).toLocaleString('id-ID',{maximumFractionDigits:2})+'%'} sejak catatan awal
 <svg width="90" height="30" viewBox="0 0 90 30"><polyline stroke="currentColor" fill="none" strokeWidth={2} points={points.map((v,i)=>[2+i*86/(points.length-1),high===low?15:27-24*(v-low)/(high-low)].join(',')).join(' ')}/></svg></span>
}
export default function Warga({status}:{status:Record<string,string>}){
 const [mode,setMode]=useState(0),[filter,setFilter]=useState('Semua'),[q,setQ]=useState(''),[selected,setSelected]=useState(keys[0]),[qty,setQty]=useState('1')
 const modal=useRef<HTMLDialogElement>(null)
 const state=(k:string)=>status[k]||'BELUM ADA DATA'
 const rank=(k:string)=>states.includes(state(k))?states.indexOf(state(k)):4
 const list=keys.filter(k=>(filter==='Semua'||state(k)===filter)&&display(k).toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>rank(a)-rank(b))
 const urgent=keys.filter(k=>state(k)==='EMPTY')
 function show(k:string){setSelected(k);setQty('1');modal.current?.showModal()}
 const num=Number(qty)
 const note=(k:string)=>!status[k]?'Konfirmasi ke petugas':mode?(state(k)==='EMPTY'?'Stok habis':'Stok tersedia'):state(k)==='HOLD'?'Setoran ditunda':state(k)==='EMPTY'?'Prioritas setoran':'Setoran dibuka'
 return <div className="warga">
 <div className="top"><div className="lim">
 <header><div className="brand row"><img src="/kota.webp" alt=""/><div>DISNAKER<small>SATU MIMPI</small></div></div><a className="entry" href="/login">Login petugas　→</a></header>
 <div className="hero"><div className="copy"><div className="cap">PORTAL WARGA</div><h1>Kebutuhan <em>Disnaker</em></h1><p>Cek barang yang bisa kamu setorkan dan bandingkan harga sebelum datang ke gudang.</p>
 {!!urgent.length&&<div className="prio">Prioritas {urgent.map(k=><button key={k} onClick={()=>show(k)}>{art(k)}{display(k)}</button>)}</div>}</div>
 <div className="scene" dangerouslySetInnerHTML={{__html:facade}}/></div></div></div>
 <main className="lim"><div id="lead"><div><h2>Daftar harga barang</h2><small>{types[mode]} per unit · {list.length} barang</small></div>
 <div className="tools"><input type="search" aria-label="Cari barang" placeholder="Cari barang…" value={q} onChange={e=>setQ(e.target.value)}/><select aria-label="Jenis harga" value={mode} onChange={e=>setMode(Number(e.target.value))}><option value={0}>Setor ke Disnaker</option><option value={1}>Beli sebagai warga</option><option value={2}>Beli sebagai instansi</option></select></div></div>
 <div className="filters">{states.map(s=><button key={s} className={filter===s?'active':''} onClick={()=>setFilter(s)}>{s}　{keys.filter(k=>s==='Semua'||s===state(k)).length}</button>)}</div>
 <div id="grid">{list.map(k=><button key={k} className="product" onClick={()=>show(k)}>
 <span className="spread"><span className="name">{art(k)}{display(k)}</span><span className={'badge '+state(k)}>{state(k)}</span></span>
 <span className="price spread"><strong>{money(price(k)[mode])}</strong></span>
 <Trend item={k} mode={mode}/><span className="foot spread">{note(k)}<b>Lihat harga →</b></span></button>)}
 {!list.length&&<button onClick={()=>{setQ('');setFilter('Semua')}}>Tidak ditemukan · Tampilkan semua</button>}</div>
 <p className="explain"><b>OPEN</b> menerima setoran. <b>HOLD</b> sementara tidak menerima setoran. <b>EMPTY</b> stok habis dan setoran diprioritaskan.</p>
 <footer><small>Pemerintah Kota Satu Mimpi · Disnaker V3</small><a href="/login">Login petugas →</a></footer></main>
 <dialog ref={modal}><div className="spread"><div className="name">{art(selected)}{display(selected)}</div><button aria-label="Tutup" style={{fontSize:26}} onClick={()=>modal.current?.close()}>×</button></div>
 <p>{note(selected)}</p>
 {types.map((t,i)=><div key={t} className="spread">{t}<b>{money(price(selected)[i])}</b></div>)}
 <div id="chart"><Trend item={selected} mode={mode}/></div><label htmlFor="qty">Jumlah barang · {types[mode]}</label><input id="qty" type="number" min={1} max={99999} step={1} value={qty} onChange={e=>setQty(e.target.value)}/>
 <div className="spread">Estimasi nilai<strong id="estimate">{Number.isSafeInteger(num)&&num>0&&num<=99999?money(num*price(selected)[mode]):'Masukkan 1–99.999 unit'}</strong></div><small>Perhitungan ini tidak membuat transaksi.</small></dialog>
 </div>
}
