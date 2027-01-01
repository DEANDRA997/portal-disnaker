export const bolehLapor = (role: string) =>
  ["MENTERI", "ADMIN", "WAKIL", "WAMEN", "WAKIL MENTERI"].includes(role.trim().toUpperCase());

export function hariWib() {
  return new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date());
}
export function geserBulan(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + offset, 1)).toISOString().slice(0,7);
}
export const angka = (n: number) => n.toLocaleString("id-ID");
export const uang = (n: number) => "$" + angka(n);
