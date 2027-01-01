export const masterKomoditas: Record<string, {
  buyPrice: number; sellInstansi: number; sellWarga: number;
  maxTerima: number; maxJual: number; stokMax: number; minHijau: number;
}> = {
  "Batu Bersih": { buyPrice: 900, sellInstansi: 1000, sellWarga: 1100, maxTerima: 99999, maxJual: 99999, stokMax: 50000, minHijau: 5000 },
  "Recycle Package": { buyPrice: 900, sellInstansi: 1000, sellWarga: 1100, maxTerima: 99999, maxJual: 99999, stokMax: 50000, minHijau: 5000 },
  Baju: { buyPrice: 900, sellInstansi: 1100, sellWarga: 1200, maxTerima: 99999, maxJual: 99999, stokMax: 15000, minHijau: 3000 },
  Kulit: { buyPrice: 800, sellInstansi: 1100, sellWarga: 1200, maxTerima: 99999, maxJual: 99999, stokMax: 5000, minHijau: 3000 },
  Tembaga: { buyPrice: 7500, sellInstansi: 7850, sellWarga: 8000, maxTerima: 99999, maxJual: 99999, stokMax: 10000, minHijau: 500 },
  "Metal Scrap": { buyPrice: 19000, sellInstansi: 22000, sellWarga: 22000, maxTerima: 99999, maxJual: 99999, stokMax: 1000, minHijau: 500 },
  Rubber: { buyPrice: 18000, sellInstansi: 20000, sellWarga: 21000, maxTerima: 99999, maxJual: 99999, stokMax: 1000, minHijau: 500 },
  Anggur: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Strawberry: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  "Strawberry (NEW!!)": { buyPrice: 500, sellInstansi: 600, sellWarga: 700, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Bawang: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  "Bawang (NEW!!)": { buyPrice: 850, sellInstansi: 950, sellWarga: 1050, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Susu: { buyPrice: 700, sellInstansi: 800, sellWarga: 900, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Cabai: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  "Papan Kayu": { buyPrice: 700, sellInstansi: 800, sellWarga: 900, maxTerima: 99999, maxJual: 99999, stokMax: 15000, minHijau: 3000 },
  "Drum Oil": { buyPrice: 700, sellInstansi: 800, sellWarga: 900, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Beras: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Wortel: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Tomat: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Jagung: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  Jeruk: { buyPrice: 800, sellInstansi: 900, sellWarga: 1000, maxTerima: 99999, maxJual: 99999, stokMax: 7500, minHijau: 1000 },
  "Package Ayam": { buyPrice: 1000, sellInstansi: 1100, sellWarga: 1200, maxTerima: 99999, maxJual: 99999, stokMax: 10000, minHijau: 1000 },
};


export const keys=Object.keys(masterKomoditas).filter(k=>k!=="Bawang"&&k!=="Strawberry")
export const display=(k:string)=>k.replace(" (NEW!!)","")
