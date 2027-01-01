'use client'
import { useEffect, useRef, useState } from 'react'

type Worker = { setParameters:(options:Record<string,string>)=>Promise<unknown>; recognize:(input:HTMLCanvasElement)=>Promise<{data:{text:string}}>; terminate:()=>Promise<void> }
type OCR = { createWorker:(language:string,engine:number,options:object)=>Promise<Worker> }
let library: Promise<OCR> | undefined

function loadOCR(): Promise<OCR> {
  if (!library) library=new Promise<OCR>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='/ocr/tesseract.min.js'
    script.onload=()=>resolve((window as unknown as {Tesseract:OCR}).Tesseract)
    script.onerror=()=>{library=undefined;script.remove();reject(Error('OCR unavailable'))}
    document.head.appendChild(script)
  })
  return library
}
function resize(bitmap: ImageBitmap, longest:number) {
  const scale=Math.min(1,longest/Math.max(bitmap.width,bitmap.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(bitmap.width*scale))
  canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  return canvas
}
// Koordinat relatif terhadap screenshot kartu Satu Mimpi yang memenuhi gambar.
function nikStrip(bitmap:ImageBitmap) {
  const width=Math.max(1,Math.round(bitmap.width*0.415))
  const height=Math.max(1,Math.round(bitmap.height*0.08))
  const scale=Math.min(6,1000/width)
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(width*scale)+32
  canvas.height=Math.ceil(height*scale)+32
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.imageSmoothingQuality='high'
  ctx.filter='grayscale(1) contrast(1.6)'
  ctx.drawImage(bitmap,Math.round(bitmap.width*0.284),Math.round(bitmap.height*0.215),width,height,
    16,16,canvas.width-32,canvas.height-32)
  return canvas
}
function labeledNik(text:string) {
  const lines=text.toUpperCase().split(/\r?\n/)
  for(let i=0;i<lines.length;i++){
    const label=lines[i].match(/\b(?:N[ I1L|]*K|NOMOR\s+INDUK\s+KEPENDUDUKAN)\b[\s:;#=|.-]*(.*)$/)
    if(!label)continue
    const candidate=(label[1].trim()||lines[i+1]||'').match(/^([A-Z0-9-]{3,40})(?:\s|$)/)?.[1]
    if(candidate && /\d/.test(candidate))return candidate
  }
  return ''
}
function jpeg(canvas:HTMLCanvasElement,quality:number):Promise<Blob> {
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('JPEG')), 'image/jpeg',quality))
}
export type Bukti = {id:string; nik:string; foto:Blob|null}
export default function BuktiKtp({value,onChange,disabled,kind}: {kind:"purchase"|"resident"|"order";value:Bukti;onChange:(v:Bukti)=>void;disabled:boolean}) {
  const title=kind==='order'?'Surat pemesanan instansi':'KTP karakter';
  const version=useRef(0)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState('')
  useEffect(()=>()=>{version.current++},[])
  useEffect(()=>{
    if(!value.foto){setPreview('');return}
    const url=URL.createObjectURL(value.foto);setPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[value.foto])
  async function process(file?:File){
    if(!file || disabled)return
    const current=++version.current
    const id=crypto.randomUUID()
    onChange({id,nik:'',foto:null});setBusy(true)
    setMessage('Menyiapkan bukti…')
    let worker:Worker|undefined, bitmap:ImageBitmap|undefined
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>24*1024*1024)
        throw Error('Pilih gambar PNG, JPEG, atau WebP hingga 24 MB.')
      bitmap=await createImageBitmap(file)
      let blob=await jpeg(resize(bitmap,1600),0.81)
      for(const width of [1440,1280,1024,800]){
        if(blob.size<=320*1024)break
        blob=await jpeg(resize(bitmap,width),0.72)
      }
      if(blob.size>320*1024)throw Error('Gambar terlalu padat. Screenshot bagian kartu lebih dekat.')
      if(current!==version.current)return
      if(kind!=='purchase'){
        onChange({id,nik:'',foto:blob})
        setMessage(title+' siap dilampirkan.')
        return
      }
      setMessage('Membaca NIK…')
      let nik=''
      let engineReady=false
      try{
        const ocr=await loadOCR()
        worker=await ocr.createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:location.origin+'/ocr/core',langPath:location.origin+'/ocr/lang'})
        const full=await worker.recognize(resize(bitmap,2400))
        nik=labeledNik(full.data.text)
        if(!nik){
          await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'})
          const line=await worker.recognize(nikStrip(bitmap))
          const candidate=line.data.text.trim().toUpperCase()
          if(/^(?=[A-Z0-9-]*\d)[A-Z0-9]{5,24}$/.test(candidate))nik=candidate
        }
        engineReady=true
      }catch{ /* Pembacaan manual tetap tersedia bila aset OCR gagal. */ }
      if(current===version.current){
        onChange({id,nik,foto:blob})
        setMessage(nik?'Periksa NIK hasil bacaan sebelum menyimpan.':engineReady?'Teks belum jelas. Coba screenshot yang dipotong sebatas kartu, atau isi NIK manual.':'OCR gagal dimuat atau dijalankan. Periksa aset public/ocr atau isi NIK manual.')
      }
    }catch(err){if(current===version.current)setMessage(err instanceof Error?err.message:'Gambar gagal diproses.')}
    finally{bitmap?.close();if(current===version.current)setBusy(false);if(worker)await worker.terminate()}
  }
  return <fieldset disabled={disabled} style={{padding:12,border:'1px solid #8895a655',borderRadius:10}}>
    <legend>{title}</legend>
    <div tabIndex={0} onPaste={event=>{
      const file=Array.from(event.clipboardData.items).find(i=>i.type.startsWith('image/'))?.getAsFile()
      if(file){event.preventDefault();void process(file)}
    }}>Klik di sini lalu tekan Ctrl + V, atau pilih screenshot.
      <input aria-label={"Pilih gambar "+title} type="file" accept="image/png,image/jpeg,image/webp"
        onChange={event=>{void process(event.target.files?.[0]);event.target.value=''}}/>
    </div>
    {preview&&<img src={preview} alt={"Pratinjau "+title} style={{maxHeight:180,maxWidth:'100%',objectFit:'contain'}}/>}
    <small role="status" style={{display:'block',marginBlock:8}}>{message}</small>
    {kind==='purchase'&&<label>NIK warga <input value={value.nik} disabled={busy} maxLength={40} placeholder="Periksa atau isi NIK"
      onChange={event=>onChange({...value,nik:event.target.value.toUpperCase()})}/></label>}
  </fieldset>
}
