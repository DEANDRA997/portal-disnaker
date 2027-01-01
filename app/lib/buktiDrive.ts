import 'server-only'
import { randomUUID } from 'node:crypto'

function setting(name: string) {
  const value = process.env[name]
  if (!value) throw new Error('Konfigurasi Google Drive belum lengkap.')
  return value
}

export async function driveAccess() {
  const reply = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({grant_type:'refresh_token', client_id:setting('DRIVE_CLIENT_ID'),
      client_secret:setting('DRIVE_CLIENT_SECRET'), refresh_token:setting('DRIVE_REFRESH_TOKEN')})
  })
  if (!reply.ok) throw new Error('Otorisasi Drive gagal. Hubungi admin.')
  return String((await reply.json()).access_token)
}
export async function reserveFile(token: string): Promise<string> {
  const r = await fetch('https://www.googleapis.com/drive/v3/files/generateIds?count=1', {
    headers:{Authorization:'Bearer '+token}, cache:'no-store', signal:AbortSignal.timeout(10000)})
  if (!r.ok) throw new Error('Gagal menyiapkan file Drive.')
  return (await r.json()).ids[0]
}
export async function uploadProof(token:string,id:string,bytes:Buffer) {
  const boundary=randomUUID()
  const meta=JSON.stringify({id,name:'Bukti-'+id+'.jpg',mimeType:'image/jpeg',parents:[setting('DRIVE_FOLDER_ID')]})
  const body=Buffer.concat([Buffer.from('--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+meta+
    '\r\n--'+boundary+'\r\nContent-Type: image/jpeg\r\n\r\n'),bytes,Buffer.from('\r\n--'+boundary+'--\r\n')])
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},
    body:new Uint8Array(body), signal:AbortSignal.timeout(20000)})
  // ID diterbitkan Drive, unik di database, dan terikat pada digest gambar yang sama.
  if (!r.ok && r.status!==409) throw new Error('Foto gagal diunggah. Periksa ruang Drive dan coba lagi.')
}
