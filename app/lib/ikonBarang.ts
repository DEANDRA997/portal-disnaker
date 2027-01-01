import { arts } from "./art";

const indeksIkon = new Map<string, number>([
  ["Batu Bersih", 0],
  ["Recycle Package", 1],
  ["Baju", 2],
  ["Kulit", 3],
  ["Tembaga", 4],
  ["Anggur", 5],
  ["Strawberry", 6],
  ["Bawang", 7],
  ["Susu", 8],
  ["Cabai", 9],
  ["Papan Kayu", 10],
  ["Drum Oil", 11],
  ["Beras", 12],
  ["Wortel", 13],
  ["Tomat", 14],
  ["Jagung", 15],
  ["Jeruk", 16],
  ["Rubber", 17],
  ["Metal Scrap", 18],
  ["Package Ayam", 19],
]);
export function ikonBarang(nama: string): string {
  const dasar = nama.replace(/^\[PROMO\]\s*/, "").replace(/\s*\(NEW!!\)$/, "").trim();
  const indeks = indeksIkon.get(dasar);
  return indeks === undefined ? "" : arts[indeks];
}
