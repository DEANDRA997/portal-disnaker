'use server'
import { createHash, createHmac } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from './lib/prisma'
import { getCurrentUser } from './lib/auth'
import { masterKomoditas } from './lib/catalog'
import { driveAccess, reserveFile, uploadProof } from './lib/buktiDrive'

import { allActors } from "./lib/pembeliKasir"

type Line = {item:string; qty:number; price:number}
type Prior = {nota:string; barang:string; jumlah:number; petugas:string; jam:string}
type Result = {kind:'saved'} | {kind:'review'; history:Prior[]; ticket:string} | {kind:'error'; message:string}
type Proof = {petugas:string; digest:string; drive_id:string; nota:string|null}

async function prior(tx: Prisma.TransactionClient,nik:string,items:string[]) {
  return tx.$queryRaw<Prior[]>`SELECT nota,barang,jumlah,petugas,to_char(waktu AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS jam
    FROM kasir.setoran WHERE nik=${nik} AND barang IN (${Prisma.join(items)})
    AND waktu >= (date_trunc('day', clock_timestamp() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta')
    ORDER BY waktu,nota,barang`
}

export async function simpanSetoran(form:FormData):Promise<Result> {
  const user=await getCurrentUser()
  if(!user) return {kind:'error',message:'Silakan login kembali.'}
  const type = form.get('type')
  const actor = String(form.get('actor') || '')
  if ((type!=='IN' && type!=='OUT') || !allActors.includes(actor) || (type==='IN' && actor!==allActors[0]))
    return {kind:'error',message:'Jenis transaksi atau pembeli tidak valid.'}
  const docType = type==='OUT' && actor!==allActors[0] ? 'SURAT_PEMESANAN' : 'KTP'
  const nik=String(form.get('nik')||'').trim().toUpperCase()
  const id=String(form.get('id')||'')
  const file=form.get('foto')
  const date=String(form.get('date')||'')
  if((type==='IN' && !/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(nik))||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||
    !file||typeof file==='string'||file.size>320*1024||file.size<4)
    return {kind:'error',message:'Periksa tanggal, lampiran, dan NIK untuk pembelian.'}
  try {
    const lines:Line[]=JSON.parse(String(form.get('lines')))
    if(!Array.isArray(lines)||!lines.length||lines.length>100) throw Error('invalid')
    const amounts=new Map<string,number>()
    let total=0,qty=0
    for(const l of lines){
      const name=l.item.replace(/^\[PROMO\] /,'').trim()
      if(!Object.hasOwn(masterKomoditas,name)||!Number.isSafeInteger(l.qty)||l.qty<1||l.qty>999999||
        !Number.isSafeInteger(l.price)||l.price<1||l.price>100000000) throw Error('invalid')
      amounts.set(name,(amounts.get(name)||0)+l.qty)
      total+=l.qty*l.price;qty+=l.qty
    }
    if(!Number.isSafeInteger(total)) throw Error('invalid')
    const bytes=Buffer.from(await file.arrayBuffer())
    if(bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9) throw Error('invalid')
    const digest=createHash('sha256').update(bytes).update(JSON.stringify([type,actor,nik,date,lines])).digest('hex')
    const read=()=>prisma.$queryRaw<Proof[]>`SELECT * FROM kasir.bukti WHERE id=${id}::uuid`
    let [proof]=await read()
    const matches=(p:Proof)=>p.petugas===user.id&&p.digest===digest
    if(proof && !matches(proof)) return {kind:'error',message:'Isi nota berubah. Pilih ulang screenshot untuk membuat nota baru.'}
    if(proof?.nota) return {kind:'saved'}
    const check=(history:Prior[]):Result|null=>{
      if(!history.length) return null
      const ticket=createHmac('sha256',process.env.AUTH_SECRET!).update(JSON.stringify([user.id,id,digest,history])).digest('hex')
      return ticket===form.get('ticket')?null:{kind:'review',history,ticket}
    }
    const items=[...amounts.keys()].sort()
    const warning=type==='IN'?check(await prior(prisma,nik,items)):null
    if(warning) return warning
    const token=await driveAccess()
    if(!proof){
      const driveId=await reserveFile(token)
      await prisma.$executeRaw`INSERT INTO kasir.bukti(id,petugas,digest,drive_id,jenis)
        VALUES(${id}::uuid,${user.id},${digest},${driveId},${docType}) ON CONFLICT(id) DO NOTHING`
      ;[proof]=await read()
      if(!proof||!matches(proof)) throw Error('invalid')
    }
    await uploadProof(token,proof.drive_id,bytes)
    return await prisma.$transaction(async(tx):Promise<Result>=>{
      const [row]=await tx.$queryRaw<Proof[]>`SELECT * FROM kasir.bukti WHERE id=${id}::uuid FOR UPDATE`
      if(row.nota) return {kind:'saved'}
      if(type==='IN'){
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'setoran:'+nik},0))`
      const latest=check(await prior(tx,nik,items))
      if(latest) return latest
      }
      const time=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}).format(new Date())
      const nota=await tx.transaction.create({data:{date,time,type,actor,qty,total,gov:type==='IN'?-total:total*0.8,
        price:lines[0].price,officerCut:type==='IN'?0:total*0.2,petugas:user.name,item:lines.map(l=>l.qty+'x '+l.item).join(', ')}})
      for(const barang of items){
        const jumlah=amounts.get(barang)!
        if(type==='OUT'){
          const changed=await tx.warehouseStock.updateMany({where:{itemName:barang,quantity:{gte:jumlah}},
            data:{quantity:{decrement:jumlah}}})
          if(changed.count!==1) throw new Error('Stok tidak cukup: '+barang)
          continue
        }
        await tx.warehouseStock.upsert({where:{itemName:barang},update:{quantity:{increment:jumlah}},create:{itemName:barang,quantity:jumlah}})
        await tx.$executeRaw`INSERT INTO kasir.setoran(nota,nik,barang,jumlah,petugas)
          VALUES(${nota.id},${nik},${barang},${jumlah},${user.name})`
      }
      await tx.$executeRaw`UPDATE kasir.bukti SET nota=${nota.id} WHERE id=${id}::uuid`
      return {kind:'saved'}
    },{isolationLevel:Prisma.TransactionIsolationLevel.ReadCommitted})
  } catch (err) {
    if(err instanceof Error && err.message.startsWith('Stok tidak cukup:'))return {kind:'error',message:err.message}
    return {kind:'error',message:'Nota belum terkonfirmasi. Periksa data, koneksi Drive dan database. Coba lagi dengan nota yang sama.'}
  }
}
