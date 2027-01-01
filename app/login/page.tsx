'use client'
import {useEffect,useState, type FormEvent} from 'react'
import {User,Lock,Eye,EyeOff,ArrowRight} from 'lucide-react'
import {loginUser} from '../actions'
import { facade as night } from '../lib/gedung'

export default function LoginPage() {
 const [busy,setBusy]=useState(false)
 const [run,setRun]=useState(false)
 const [visible,setVisible]=useState(false)
 const [error,setError]=useState('')
 const [status,setStatus]=useState('Akses diterima')
 useEffect(()=>{
   if(!run)return
   document.getElementById('city')?.scrollIntoView({block:'center'})
   const timers=[
    setTimeout(()=>setStatus('Membuka pintu gudang…'),650),
    setTimeout(()=>setStatus('Memasuki pusat logistik…'),2450),
    setTimeout(()=>window.location.replace('/dashboard'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:4150)
   ]
   return ()=>timers.forEach(clearTimeout)
 },[run])
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(busy)return
  const data=new FormData(event.currentTarget)
  setBusy(true);setError('')
  try{
    const result=await loginUser(String(data.get('username')).trim(),String(data.get('password')))
    if(result.success){setRun(true);return}
    setError(result.message||'Periksa kembali ID dan kata sandi.')
  }catch{setError('Koneksi gagal. Coba lagi.')}
  setBusy(false)
 }
 return <div className={'nocturne'+(run?' run':'')}>
 <div className="dust" aria-hidden>{Array.from({length:44},(_,i)=><i key={i} style={{left:(i*37%99)+'%',animationDelay:-(i%15)+'s',animationDuration:(9+i%11)+'s'}}/>)}</div>
 <a href="/" style={{display:"inline-block",margin:"16px 5vw 0",color:"#efd094"}}>Kembali ke portal warga</a>
 <main><article><div className="intro"><div className="cap kicker">Pusat Logistik Kota</div><h1>Portal <em>Disnaker</em></h1><p>Kelola persediaan, transaksi, dan distribusi barang kota.</p></div>
 <div id="city"><div dangerouslySetInnerHTML={{__html:night}}/></div>
 <div className="row caption">Gedung Disnaker · Satu Mimpi</div></article>
 <aside><form onSubmit={submit}>
 <div className="cap">Akses petugas</div><h2>Selamat datang</h2><p>Masuk dengan akun petugas Disnaker.</p>
 <label htmlFor="user">ID Petugas</label><div className="field"><User/><input id="user" name="username" required autoComplete="username" maxLength={100}/></div>
 <label htmlFor="pw">Kata sandi</label><div className="field"><Lock/><input id="pw" name="password" required autoComplete="current-password" type={visible?'text':'password'} maxLength={1024}/><button id="eye" type="button" aria-label={visible?'Sembunyikan kata sandi':'Tampilkan kata sandi'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
 {error&&<p role="alert" style={{color:'#ffbfae',marginTop:12}}>{error}</p>}
 <button id="enter" disabled={busy}>{busy?'Memeriksa akses…':'Masuk ke portal'} <ArrowRight/></button>
 <p className="note"><a href="https://discord.com/users/882646127541903361" target="_blank" rel="noreferrer">Bantuan lewat Discord</a></p>
 </form></aside></main>
 <footer>Pemerintah Kota Satu Mimpi <small>Disnaker　V3.0</small></footer><div id="status" role="status">{run?status:''}</div>
 <style>{`
.nocturne *{box-sizing:border-box}.nocturne{margin:0;background:#0b111b;color:#faf4e6;font:15px Arial,sans-serif;overflow-x:hidden}.nocturne:before{content:"";position:fixed;inset:0;background:radial-gradient(ellipse at 30% 58%,#374352,transparent 57%),linear-gradient(140deg,#101d30,#090e15 78%);z-index:-2}
.nocturne header,.nocturne footer,.nocturne main,.nocturne .row,.nocturne button,.nocturne .field{display:flex;align-items:center}.nocturne header,.nocturne footer{justify-content:space-between;margin:0 5vw;padding:21px 0;border-bottom:1px solid #e4cea428}.nocturne header img{width:62px;margin:-6px 10px -6px -6px}.nocturne header strong{font:21px Georgia;display:block;margin-top:4px}
.nocturne small,.nocturne .cap{font:bold 10px Arial;letter-spacing:2.2px;text-transform:uppercase;color:#e9c790}.nocturne header .cap{font-size:9px}.nocturne button,.nocturne input{font:inherit;color:inherit;background:none;border:0}.nocturne button{cursor:pointer;justify-content:center;gap:9px}.nocturne button:hover{color:#ffda92}.nocturne button:focus-visible{outline:2px solid #edce92}.nocturne button svg,.nocturne .field svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.nocturne #play{border:1px solid #efd7a452;border-radius:30px;padding:12px 19px;font-size:13px}.nocturne #play svg{color:#f0cc84}
.nocturne main{width:91%;margin:auto;min-height:calc(100svh - 62px);justify-content:space-between;gap:4vw;padding:32px 0}
.nocturne article{width:60%;position:relative;text-align:center;min-width:0}.nocturne h1,.nocturne h2,.nocturne p{margin:0}.nocturne h1{font:normal clamp(50px,6vw,110px)/1.1 Georgia;letter-spacing:-.052em;margin:16px 0 12px}.nocturne em{color:#f4d6a0;font-weight:400}.nocturne p{color:#bac3ce;line-height:1.65;font-size:14px}.nocturne .kicker{display:flex;align-items:center;justify-content:center;gap:17px}.nocturne .kicker:after,.nocturne .kicker:before{content:"";height:1px;width:52px;background:#ccab6f88}
.nocturne #city{position:relative;width:100%;aspect-ratio:1000/510;transform-origin:21% 65%;margin-top:6px}
.nocturne #city>svg{width:100%;display:block;overflow:visible}
 .nocturne.run .door-strip {transform-box:fill-box;transform-origin:center top;animation:doorRise calc(.25s + var(--time)) linear calc(.45s + var(--wait)) forwards}
@keyframes doorRise {80% {transform:translateY(calc(0px - var(--travel)))} to {transform:translateY(calc(-6px - var(--travel))) scaleY(.08)}}
.nocturne #inside{opacity:.15;transition:opacity 1.2s .65s}.nocturne.run #inside{opacity:1}
.nocturne.run #lift{animation:loginDrive 2.5s .9s ease-in-out both}@keyframes loginDrive{from{transform:translateX(-75px)}to{transform:translateX(57px)}}
.nocturne .glow{animation:breathe 4s ease-in-out infinite alternate}.nocturne .glow:nth-child(odd){animation-delay:-2s}@keyframes breathe{from{opacity:.55}to{opacity:1}}
.nocturne #stars circle{animation:breathe 2s infinite alternate}.nocturne .dust{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:-1}.nocturne .dust i{position:absolute;bottom:0;width:2px;height:2px;background:#ffe6ac;box-shadow:0 0 7px #ffbf59;animation:float 12s linear infinite}@keyframes float{0%{opacity:0}30%{opacity:.8}100%{transform:translate(54px,-95vh);opacity:0}}
.nocturne .shine{animation:sweep 8s infinite}@keyframes sweep{0%,20%{transform:translateX(-320px)}75%,100%{transform:translateX(500px)}}
.nocturne .caption{font-size:12px;letter-spacing:1px;color:#dad1bf;gap:10px;justify-content:center}.nocturne .caption:before{content:"";width:6px;height:6px;background:#ffd48a;box-shadow:0 0 10px #ffba44;border-radius:50%;animation:breathe 1s infinite alternate}
.nocturne aside{width:clamp(355px,32vw,470px);flex:none;background:linear-gradient(145deg,#26313df5,#121a24f5 66%);border:1px solid #e7d0a52e;padding:clamp(27px,3vw,55px);border-radius:22px;box-shadow:0 30px 80px #0003;position:relative;overflow:hidden}.nocturne aside:before{content:"";position:absolute;top:0;left:15%;width:70%;height:1px;background:linear-gradient(90deg,transparent,#ffe2a6,transparent)}
.nocturne h2{font:normal 36px Georgia;letter-spacing:-1px;margin:14px 0 8px}.nocturne label{display:block;font-size:13px;margin:25px 0 10px}.nocturne .field{border:1px solid #ffffff26;background:#080e166b;border-radius:9px;height:51px;padding:0 15px;gap:12px;color:#cfb78e}.nocturne .field:focus-within{border-color:#e2c895}.nocturne input{min-width:0;width:100%;font-size:15px;outline:none;color:#eee}.nocturne #eye{padding:7px;color:#c5c9d2}
.nocturne #enter,.nocturne #again{background:linear-gradient(110deg,#c79c59,#ffe4af,#d8af6b,#ffe3aa);background-size:220%;animation:gold 6s infinite alternate;color:#211809;width:100%;height:53px;border-radius:9px;font-weight:bold;margin:28px 0 18px;transition:transform .25s}.nocturne #enter:hover,.nocturne #again:hover{transform:translateY(-3px)}@keyframes gold{to{background-position:100%}}
.nocturne aside .note{font-size:12px;text-align:center;color:#b9c0ca}.nocturne footer{font-size:12px;color:#a9b3c2;border-top:1px solid #ffffff1a;border-bottom:none}.nocturne footer small{letter-spacing:1px}
.nocturne.run #city{animation:zoom 4.3s cubic-bezier(.68,0,.28,1) forwards;z-index:5}
@keyframes zoom{0%{transform:none}38%{transform:translate(15%,0) scale(1.13)}78%{opacity:1}100%{transform:translate(68%,-20%) scale(6);opacity:0}}
.nocturne aside,.nocturne header,.nocturne .intro,.nocturne .caption,.nocturne footer{transition:opacity .5s,transform .6s}
.nocturne.run :is(aside,header,.intro,.caption,footer){opacity:0;transform:translateY(-20px);pointer-events:none}
.nocturne.run{overflow:hidden}
.nocturne #end{position:fixed;inset:0;background:#0d141f;z-index:8;display:grid;place-content:center;text-align:center;opacity:0;visibility:hidden;transition:opacity .65s}
.nocturne #end img{width:110px;margin:auto}.nocturne #end.show{visibility:visible;opacity:1}
.nocturne #status{position:fixed;bottom:7vh;left:50%;transform:translateX(-50%);z-index:7;display:none;width:min(310px,80%);text-align:center;color:white;text-shadow:0 1px 5px black}.nocturne.run #status{display:block}.nocturne #status:after{content:"";display:block;background:#ffd58c;height:2px;margin-top:16px;animation:fill 4.2s linear;transform-origin:left}@keyframes fill{from{transform:scaleX(0)}}
@media(max-width:900px){.nocturne main{flex-direction:column;gap:26px}.nocturne article{width:min(100%,620px)}.nocturne aside{width:min(100%,460px)}.nocturne h1{font-size:clamp(39px,10vw,68px)}.nocturne header strong{font-size:16px}.nocturne header .cap{font-size:8px;letter-spacing:1px}.nocturne header img{width:48px;margin-right:4px}.nocturne #play{font-size:12px;padding:9px;gap:5px}.nocturne header{padding:15px 0}.nocturne .intro p{font-size:12px}.nocturne .caption{font-size:10px}.nocturne .kicker{font-size:9px}.nocturne.run #city{animation-name:mobile}@keyframes mobile{0%{transform:none}40%{transform:translate(29%,0) scale(1.4)}80%{opacity:1}100%{transform:translate(29%,0) scale(6);opacity:0}}}

.nocturne #dash{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:100;background:#101f31}
.nocturne #dash:not([hidden]){animation:arrive .45s ease-out}
@keyframes arrive{from{opacity:0}to{opacity:1}}
@media(min-width:901px){.nocturne article{width:63%}.nocturne main{gap:2.5vw}.nocturne aside{width:31vw}.nocturne #city{margin-top:0}.nocturne h1{font-size:min(6.65vw,12vh)}}
@media(prefers-reduced-motion:reduce){.nocturne *{animation:none!important;transition:none!important}}

.nocturne { isolation: isolate; position: relative; min-height: 100svh; }
.nocturne.run { height: 100svh; }
.nocturne #city > div:first-child svg { width: 100%; display: block; }
.nocturne .delivery { animation: loginVan 24s linear -7s infinite; }
.nocturne .roll { animation: loginTyres 24s linear -7s infinite; }
@keyframes loginVan {
  0% { transform: translateX(-310px); }
  25%, 45% { transform: translateX(92px); }
  100% { transform: translateX(1060px); }
}
@keyframes loginTyres {
  0% { transform: rotate(-1316deg); }
  25%, 45% { transform: rotate(0deg); }
  100% { transform: rotate(3202deg); }
}
@media (prefers-reduced-motion: reduce) {
  .nocturne .delivery { transform: translateX(92px); }
}
`}</style>
 </div>
}
