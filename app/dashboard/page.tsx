"use client";

import { notaPeriode } from "./notaPeriode";
import { hariWib } from "../lib/dokumen";
import BuktiKtp, { type Bukti } from './BuktiKtp';
import { simpanSetoran } from '../setoran';
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight, Mountain,Recycle,Shirt,Layers,Coins,Grape,Cherry,Sprout,Milk,Flame,Trees,Fuel,Wheat,Carrot,Apple,Leaf,Citrus,CircleDot,Settings,Drumstick,Activity, AlertTriangle, ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine,
  Banknote, Boxes, CalendarDays, CheckCircle2, ChevronDown, Clock3, Download,
  Edit3, FileText, Filter, KeyRound, LayoutDashboard, LoaderCircle, LogOut,
  Menu, Moon, Package, Plus, Search, ShieldAlert, ShieldCheck, Sun, Trash2, TrendingUp,
  UserPlus, Wallet, Warehouse, X, XCircle, MessageCircle, ExternalLink,
} from "lucide-react";
import {
  getTransactions, getWarehouseStock, getActiveUser, logoutUser,
  getAllUsers, createUser, resetUserPassword, deleteUser, getKasNegara,
  addKasNegara, updateTransaction, deleteTransaction, getAuditLogs,
} from "../actions";

type RoleUser = { name: string; role: string };
type CartItem = { item: string; qty: number; price: number };
type SummaryTab = "HARI_INI" | "BULAN_INI" | "CUSTOM";

function Counter({value}:{value:number}){
 const ref=React.useRef<HTMLSpanElement>(null)
 useEffect(()=>{const node=ref.current;if(!node||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let frame:number,start=performance.now();function step(t:number){let k=Math.min(1,Math.max(0,(t-start)/620));node!.textContent=number(Math.round(value*(1-(1-k)**4)));if(k<1)frame=requestAnimationFrame(step)}
 frame=requestAnimationFrame(step);return ()=>cancelAnimationFrame(frame)},[value])
 return <span ref={ref}>{number(value)}</span>
}
import {masterKomoditas} from "../lib/catalog"
import { ikonBarang } from "../lib/ikonBarang";
import {facade} from "../lib/art"
import { allActors } from "../lib/pembeliKasir";
const formatDisplayName = (text: string) => {
  if (!text) return text;
  return text
    .split("Bawang (NEW!!)").join("__BWG_NEW__")
    .split("Strawberry (NEW!!)").join("__STR_NEW__")
    .split("Bawang").join("Bawang (Old)")
    .split("Strawberry").join("Strawberry (Old)")
    .split("__BWG_NEW__").join("Bawang")
    .split("__STR_NEW__").join("Strawberry");
};

const money = (value: number) => `$${Number(value || 0).toLocaleString("en-US")}`;
const number = (value: number) => Number(value || 0).toLocaleString("id-ID");

const panelClass = "rounded-2xl border border-emerald-900/10 bg-white shadow-[0_14px_40px_rgba(4,35,31,.06)] dark:border-emerald-300/10 dark:bg-[#262522]/90 dark:shadow-[0_18px_55px_rgba(0,0,0,.22)]";
const inputClass = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-emerald-100/10 dark:bg-[#191817] dark:text-emerald-50 dark:placeholder:text-emerald-100/30 dark:focus:border-emerald-400";

const DISCORD_SUPPORT_URL = "https://discord.com/users/882646127541903361"; 

export default function DashboardPage() {
  const router = useRouter();
  const todayStr = hariWib();

  const [isMounted, setIsMounted] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [revision, setRevision] = useState(0);
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [activeUser, setActiveUser] = useState<RoleUser | null>(null);

  const [transactions, setTransactions] = useState<any[]>([]);
  const [warehouseStock, setWarehouseStock] = useState<Record<string, number>>({});
  const [usersList, setUsersList] = useState<any[]>([]);
  const [kasPresidenList, setKasPresidenList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);


  const [summaryTab, setSummaryTab] = useState<SummaryTab>("HARI_INI");
  const [filterDate, setFilterDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTrx, setEditingTrx] = useState<any | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [inputDate, setInputDate] = useState(todayStr);
  const [trxType, setTrxType] = useState<"OUT" | "IN">("OUT");
  const [itemName, setItemName] = useState("Anggur");
  const [actorName, setActorName] = useState("Warga (General)");
  const [quantity, setQuantity] = useState<number | "">("");
  const [pricePerUnit, setPricePerUnit] = useState<number | "">(1000);
  const [isPromo, setIsPromo] = useState(false);
  const [proofVersion, setProofVersion] = useState(0);
  const [proof, setProof] = useState<Bukti>({id:'', nik:'', foto:null});
  const [review, setReview] = useState<Extract<Awaited<ReturnType<typeof simpanSetoran>>, {kind:'review'}> | null>(null);
  const [acceptRepeat, setAcceptRepeat] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("STAFF");
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [inputKasDate, setInputKasDate] = useState(todayStr);
  const [nominalPresiden, setNominalPresiden] = useState<number | "">("");
  const [ketPresiden, setKetPresiden] = useState("");
  const [isSavingKas, setIsSavingKas] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);

    let cancelled = false;
    async function loadInitialData() {
      try {
        const user = await getActiveUser();
        if (!user?.role || !user?.name) {
          router.replace("/login");
          return;
        }
        if (cancelled) return;
        setActiveUser(user);

        const [trxResult, stockResult, kasResult] = await Promise.all([
          getTransactions(20, 0), getWarehouseStock(), getKasNegara(),
        ]);
        if (cancelled) return;
        setTransactions(trxResult.transactions || []);
        
        setWarehouseStock(stockResult || {});
        setKasPresidenList(kasResult || []);

        if (user.role.toUpperCase().trim() === "ADMIN") {
          const [users, logs] = await Promise.all([getAllUsers(), getAuditLogs()]);
          if (cancelled) return;
          setUsersList(users || []);
          setAuditLogs(logs || []);
        }
      } catch (error) {
        console.error("Gagal memuat dashboard:", error);
        if (!cancelled) setNotice({ type: "error", text: "Sebagian data dashboard gagal dimuat. Coba segarkan halaman." });
      } finally {
        if (!cancelled) {
          setIsMounted(true);
        }
      }
    }

    loadInitialData();
    return () => { cancelled = true; };
  }, [router]);

  useEffect(() => {
    if (isPromo) return;
    const regulation = masterKomoditas[itemName];
    if (!regulation) return;
    if (trxType === "IN") setPricePerUnit(regulation.buyPrice);
    else setPricePerUnit(actorName === "Warga (General)" ? regulation.sellWarga : regulation.sellInstansi);
  }, [itemName, trxType, actorName, isPromo]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const safeRole = activeUser?.role?.toUpperCase().trim() || "";
  const isAdmin = safeRole === "ADMIN";
  const isPetinggi = ["MENTERI", "WAMEN", "WAKIL MENTERI", "WAKIL", "ADMIN"].includes(safeRole);
  const isMenteriOrAdmin = safeRole === "MENTERI" || isAdmin;

  const currentMonthStr = todayStr.substring(0, 7);
  const period = summaryTab === "HARI_INI" ? todayStr : summaryTab === "BULAN_INI" ? currentMonthStr : filterDate;
  const showPeriod = activeSection === "ledger" || activeSection === "finance";
  const periodKey = [period, revision, activeUser?.name].join("|");
  const [result, setResult] = useState<{key:string; rows:Awaited<ReturnType<typeof notaPeriode>>; failed:boolean} | null>(null);
  useEffect(() => {
    if (!showPeriod || !period || !activeUser) return;
    let active = true;
    setVisibleCount(20);
    notaPeriode(period).then(rows => {
      if (active) setResult({key:periodKey, rows, failed:false});
    }).catch(() => {
      if (active) setResult({key:periodKey, rows:[], failed:true});
    });
    return () => { active = false; };
  }, [showPeriod, period, periodKey, activeUser]);
  const periodMessage = !period ? "Pilih tanggal transaksi." : result?.key !== periodKey ? "Memuat nota…" : result.failed ? "Gagal membaca nota." : "";
  const filteredTransactions = result?.key === periodKey ? result.rows : [];

  const filteredKas = useMemo(() => kasPresidenList.filter((kas) => {
    if (summaryTab === "HARI_INI") return kas.tanggal === todayStr;
    if (summaryTab === "BULAN_INI") return String(kas.tanggal || "").startsWith(currentMonthStr);
    if (summaryTab === "CUSTOM") return kas.tanggal === filterDate;
    return true;
  }), [kasPresidenList, summaryTab, todayStr, currentMonthStr, filterDate]);

  const tableTransactions = useMemo(() => filteredTransactions.filter((trx) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    if(query==="in"||query==="out")return trx.type.toLowerCase()===query;return String(trx.actor || "").toLowerCase().includes(query)
      || formatDisplayName(String(trx.item || "")).toLowerCase().includes(query)
      || String(trx.type || "").toLowerCase().includes(query);
  }), [filteredTransactions, searchQuery]);

  const summaryKasGov = filteredTransactions.reduce((sum, trx) => sum + Number(trx.gov || 0), 0);
  const summaryKasPresiden = filteredKas.reduce((sum, kas) => sum + Number(kas.jumlah || 0), 0);
  const totalKasPemerintah = summaryKasGov + summaryKasPresiden;
  const summaryKomisi = filteredTransactions.reduce((sum, trx) => sum + Number(trx.officerCut || 0), 0);
  const summaryBarangIn = filteredTransactions.filter((trx) => trx.type === "IN").reduce((sum, trx) => sum + Number(trx.qty || 0), 0);
  const summaryBarangOut = filteredTransactions.filter((trx) => trx.type === "OUT").reduce((sum, trx) => sum + Number(trx.qty || 0), 0);
  const totalStockItems = Object.values(warehouseStock).reduce<number>((sum, qty) => sum + Number(qty || 0), 0);
  const [filter,setFilter]=useState(0),[query,setQuery]=useState(''),[selected,setSelected]=useState('')
  const labels=['Semua','Kritis','Perhatian','Stabil','Kapasitas penuh']
  const items=Object.entries(masterKomoditas).filter(([key])=>!['Bawang','Strawberry'].includes(key)).map(([item,r])=>{
    const qty=warehouseStock[item]||0
    return {item,qty,tone:qty<r.minHijau/2?1:qty>=r.stokMax?4:qty>=r.minHijau?3:2,percent:Math.min(100,100*qty/r.stokMax)}
  })
  const shown=items.filter(x=>(!filter||filter===x.tone)&&formatDisplayName(x.item).toLowerCase().includes(query.trim().toLowerCase()))
  const sel=masterKomoditas[selected]
  const crisisCount=items.filter(x=>x.tone===1).length


  const showNotice = (type: "success" | "error", text: string) => setNotice({ type, text });

  const scrollToSection = (section: string) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo(0,0);
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem("theme", nextTheme);
  };

  const refreshData = async () => {
    try {
      const currentLimit = Math.max(20, transactions.length);
      const [trxResult, stockResult, kasResult] = await Promise.all([
        getTransactions(currentLimit, 0), getWarehouseStock(), getKasNegara(),
      ]);
      setTransactions(trxResult.transactions || []);
      setRevision(n => n + 1);
      setWarehouseStock(stockResult || {});
      setKasPresidenList(kasResult || []);
      if (isAdmin) setAuditLogs((await getAuditLogs()) || []);
    } catch (error) {
      console.error("Gagal memperbarui data:", error);
      showNotice("error", "Gagal memperbarui data dashboard.");
    }
  };

  function resetProof() {
    setProofVersion(v=>v+1);
    setProof({id:'',nik:'',foto:null});
    setReview(null);
    setAcceptRepeat(false);
  }
  const handleTypeChange = (nextType: string) => {
    if (nextType !== "IN" && nextType !== "OUT") return;
    if(nextType!==trxType)resetProof();
    setTrxType(nextType);
    if (nextType === "IN") setActorName("Warga (General)");
  };

  const handleAddToCart = () => {
    if (!Number.isSafeInteger(quantity) || !quantity || Number(quantity) <= 0 || pricePerUnit === "" || Number(pricePerUnit) <= 0) {
      showNotice("error", "Jumlah dan harga harus lebih besar dari nol.");
      return;
    }
    const qty = Number(quantity);
    const regulation = masterKomoditas[itemName];
    if (!isPromo && regulation) {
      if (trxType === "IN" && qty > regulation.maxTerima) {
        showNotice("error", `Maksimal penerimaan ${number(regulation.maxTerima)} pcs per transaksi.`);
        return;
      }
      if (trxType === "OUT" && qty > regulation.maxJual) {
        showNotice("error", `Maksimal penjualan ${number(regulation.maxJual)} pcs per KTP.`);
        return;
      }
    }
    const targetName = isPromo ? `[PROMO] ${itemName}` : itemName;
    setCartItems((previous) => [...previous, { item: targetName, qty, price: Number(pricePerUnit) }]);
    setQuantity("");
    showNotice("success", `${formatDisplayName(targetName)} ditambahkan ke nota.`);
  };

  const handleRemoveFromCart = (index: number) => setCartItems((previous) => previous.filter((_, itemIndex) => itemIndex !== index));

  const handleSaveTransaction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cartItems.length === 0) {
      showNotice("error", "Nota masih kosong. Tambahkan barang terlebih dahulu.");
      return;
    }
    if (trxType === "OUT") {
      for (const cart of cartItems) {
        const baseName = cart.item.replace("[PROMO] ", "").trim();
        const currentStock = warehouseStock[baseName] || 0;
        if (currentStock < cart.qty) {
          showNotice("error", `Stok ${formatDisplayName(baseName)} tidak cukup. Tersedia ${number(currentStock)} pcs.`);
          return;
        }
      }
    }

    if(isSaving)return;
    setIsSaving(true);
    try {
      if(!proof.foto || (trxType==='IN' && !proof.nik.trim())) throw Error('Lengkapi bukti transaksi dulu.');
      const form=new FormData();
      form.set('id',proof.id);
      form.set('nik',trxType==='IN'?proof.nik:'');
      form.set('foto',proof.foto,'bukti');
      form.set('type',trxType);
      form.set('actor',trxType==='IN'?'Warga (General)':actorName);
      form.set('lines',JSON.stringify(cartItems));form.set('date',inputDate);
      if(review && acceptRepeat)form.set('ticket',review.ticket);
      const result=await simpanSetoran(form);
      if(result.kind==='review'){setReview(result);setAcceptRepeat(false);return}
      if(result.kind==='error')throw Error(result.message);
      resetProof();
      setCartItems([]);
      setIsPromo(false);
      setQuantity("");
      await refreshData();
      showNotice("success", "Nota tersimpan. Stok diperbarui.");
    } catch (error) {
      console.error("Gagal menyimpan transaksi:", error);
      showNotice("error", error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan transaksi.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTransaction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTrx) return;
    setIsUpdating(true);
    try {
      const result = await updateTransaction(editingTrx.id, {
        date: editingTrx.date, time: editingTrx.time, actor: editingTrx.actor,
      });
      if (!result.success) throw new Error(result.message || "Gagal memperbarui transaksi.");
      setEditingTrx(null);
      await refreshData();
      showNotice("success", "Data transaksi berhasil diperbarui.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal memperbarui transaksi.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!window.confirm("Yakin ingin menghapus transaksi ini? Stok barang terkait akan dipulihkan.")) return;
    try {
      const result = await deleteTransaction(id);
      if (!result.success) throw new Error(result.message || "Gagal menghapus transaksi.");
      await refreshData();
      showNotice("success", "Transaksi dihapus dan stok telah disesuaikan.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal menghapus transaksi.");
    }
  };

  const handleSaveKas = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!nominalPresiden || Number(nominalPresiden) <= 0) {
      showNotice("error", "Nominal kas harus lebih besar dari nol.");
      return;
    }
    setIsSavingKas(true);
    try {
      const result = await addKasNegara({
        tanggal: inputKasDate,
        jumlah: Number(nominalPresiden),
        keterangan: ketPresiden || "Suntikan Dana Presiden",
        penerima: activeUser?.name || "Menteri",
      });
      if (!result.success) throw new Error(result.message || "Gagal mencatat kas.");
      setNominalPresiden("");
      setKetPresiden("");
      await refreshData();
      showNotice("success", "Suntikan kas berhasil dicatat.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal mencatat kas.");
    } finally {
      setIsSavingKas(false);
    }
  };

  const handleCreateUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingUser(true);
    try {
      const result = await createUser({ username: newUsername, name: newName, password: newPassword, role: newRole });
      if (!result.success) throw new Error(result.message || "Gagal membuat akun.");
      setNewUsername(""); setNewName(""); setNewPassword(""); setNewRole("STAFF");
      setUsersList((await getAllUsers()) || []);
      showNotice("success", "Akun pegawai berhasil dibuat.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal membuat akun.");
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleResetPassword = async (id: string, name: string) => {
    const newPassword = window.prompt(`Masukkan kata sandi baru untuk ${name} (minimal 7 karakter):`);
    if (!newPassword) return;
    try {
      const result = await resetUserPassword(id, newPassword);
      if (!result.success) throw new Error(result.message || "Gagal mereset kata sandi.");
      showNotice("success", `Kata sandi ${name} berhasil diubah.`);
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal mereset kata sandi.");
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin mencabut akses ${name}? Akun tersebut tidak dapat masuk kembali.`)) return;
    try {
      const result = await deleteUser(id);
      if (!result.success) throw new Error(result.message || "Gagal menghapus akun.");
      setUsersList((await getAllUsers()) || []);
      showNotice("success", `Akses ${name} berhasil dicabut.`);
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Gagal menghapus akun.");
    }
  };

  const handleLogout = async () => {
    if (!window.confirm("Keluar dari Portal Disnaker sekarang?")) return;
    try {
      await logoutUser();
      window.location.replace("/");
    } catch (error) {
      console.error("Gagal logout:", error);
      showNotice("error", "Gagal mengakhiri sesi. Silakan coba kembali.");
    }
  };

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      showNotice("error", "Tidak ada transaksi pada periode yang dipilih.");
      return;
    }
    const headers = ["Tanggal", "Waktu", "Tipe Transaksi", "Pihak Terkait", "Rincian Barang", "Total Barang", "Nilai Transaksi ($)", "Kas Pemerintah ($)", "Komisi Petugas ($)", "Nama Petugas"];
    const rows = filteredTransactions.map((trx) => {
      const safe = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      return [trx.date, trx.time, trx.type === "IN" ? "Barang Masuk (Beli)" : "Barang Keluar (Jual)", safe(trx.actor), safe(formatDisplayName(trx.item)), trx.qty, trx.total, trx.gov, trx.officerCut, safe(trx.petugas || "Sistem")].join(",");
    });
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_Disnaker_${summaryTab}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showNotice("success", "Laporan CSV berhasil disiapkan.");
  };
const [mini,setMini]=useState(false),[find,setFind]=useState('')
const todayQty=(t:string)=>transactions.filter(r=>r.type===t&&r.date===todayStr).reduce((a,r)=>a+r.qty,0)
const [profile,setProfile]=useState(false)
const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'}).format(new Date()))
const greeting=hour<4||hour>=18?'malam':hour<11?'pagi':hour<15?'siang':'sore'
const [sceneMode,setSceneMode]=useState(0)
const night=sceneMode===0?greeting==='malam':sceneMode===1
const [compact,setCompact]=useState(false)

function pic(item:string){return <span className='product' dangerouslySetInnerHTML={{__html:ikonBarang(item)}}/>}
  const navItems = [
    { id: "overview", label: "Ikhtisar", icon: LayoutDashboard },
    { id: "inventory", label: "Stok Gudang", icon: Warehouse },
    { id: "finance", label: "Keuangan", icon: Wallet },
    { id: "transactions", label: "Kasir", icon: ArrowLeftRight },
    { id:"ledger", label:"Buku Besar", icon:FileText }, ...(isAdmin ? [{ id: "administration", label: "Administrasi", icon: ShieldCheck }] : []),
  ];

  if (!isMounted || !activeUser) {
    return (
      <div className="min-h-screen bg-[#191817] text-emerald-50 flex items-center justify-center gap-4">
        <LoaderCircle className="h-7 w-7 animate-spin text-emerald-400" />
        <div>
          <p className="text-sm font-bold tracking-[.18em]">MEMUAT PORTAL DISNAKER</p>
          <p className="mt-1 text-xs text-emerald-100/45">Memverifikasi sesi dan menyiapkan data gudang...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={theme === "dark" ? "panelRoot dark" : "panelRoot"}><div className={'work '+(compact?'compact ':'')+(mini?'mini ':'')+(mobileMenuOpen?'opened ':'')}>
 {mobileMenuOpen&&<button className="scrim" aria-label="Tutup menu" onClick={()=>setMobileMenuOpen(false)}/>}
 <aside><div className="identity"><img src="/kota.webp" alt=""/><div>DISNAKER<small>SATU MIMPI</small></div></div>
 <nav>{navItems.map(({id,label,icon:Icon})=><button title={label} key={id} aria-current={activeSection===id?'page':undefined} onClick={()=>scrollToSection(id)}><Icon size={19}/><span>{label}</span>{id==='inventory'&&crisisCount>0&&<b>{crisisCount}</b>}{id==='transactions'&&cartItems.length>0&&<b>{cartItems.length}</b>}</button>)}</nav>
 <div className="bottom">{isPetinggi && <a href="/laporan"><TrendingUp size={19}/><span>Laporan bulanan</span></a>}<a href="/surat"><FileText size={19}/><span>Surat keluar</span></a><a title="Bantuan Discord" href={DISCORD_SUPPORT_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={19}/><span>Bantuan Discord</span></a><button title="Keluar dari portal" onClick={handleLogout}><LogOut size={19}/><span>Keluar</span></button></div>
 </aside>
 <main><header><button title="Buka atau ringkas menu" onClick={()=>window.innerWidth<=900?setMobileMenuOpen(!mobileMenuOpen):setMini(!mini)}><Menu size={20}/></button><strong>{navItems.find(n=>n.id===activeSection)?.label}</strong><small>{activeUser.role}</small><div className="date">{new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div><button title="Ganti tema" onClick={toggleTheme}>{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}</button><button className="avatar" title="Profil petugas" aria-label="Profil petugas" onClick={()=>setProfile(true)}>{activeUser.name.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase()}</button>
{profile&&<dialog className="detail staff" ref={d=>{if(d&&!d.open)d.showModal()}} onClose={()=>setProfile(false)}><button aria-label="Tutup" onClick={()=>setProfile(false)}><X size={18}/></button><img src="/kota.webp" alt=""/><small>PEMERINTAH KOTA SATU MIMPI</small><h2>{activeUser.name}</h2><p>{activeUser.role} · Divisi Logistik</p><dl><div><dt>Nota hari ini</dt><dd>{transactions.filter(t=>t.date===todayStr&&t.petugas===activeUser.name).length}</dd></div><div><dt>Komisi hari ini</dt><dd>{money(transactions.filter(t=>t.date===todayStr&&t.petugas===activeUser.name).reduce((a,t)=>a+t.officerCut,0))}</dd></div></dl></dialog>}</header>
             {notice && (
              <div role="status" className={`fixed right-4 top-20 z-[70] flex max-w-[min(420px,calc(100vw-2rem))] items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-xl ${notice.type === "success" ? "border-emerald-400/30 bg-emerald-950/95 text-emerald-100" : "border-rose-400/30 bg-rose-950/95 text-rose-100"}`}>
                {notice.type === "success" ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-rose-300" />}
                <span>{notice.text}</span>
                <button onClick={() => setNotice(null)} className="ml-2 opacity-60 hover:opacity-100"><X size={14} /></button>
              </div>
            )}
 <div key={activeSection} className="desk">
 {activeSection==='overview'&&<>
 <section className={'welcome '+(night?'evening':sceneMode===2||hour>=16&&sceneMode===0?'sunset':'daybreak')}><div className="copy"><small>DIVISI LOGISTIK　 /　 SATU MIMPI</small><h1>Selamat {greeting},<br/><em>{activeUser.name}.</em></h1><button className="act" onClick={()=>scrollToSection('transactions')}><Plus size={17}/>Transaksi baru</button></div>
 <button className={'venue '+(night?'lit':'')} title="Ganti suasana gedung" onClick={()=>setSceneMode((sceneMode+1)%4)}><div dangerouslySetInnerHTML={{__html:facade}}/><span>{night?<Moon size={14}/>:<Sun size={14}/>}{['Otomatis · WIB','Malam','Senja','Siang'][sceneMode]}</span></button></section>
 <div className="metrics">{([[Boxes,'Total stok',totalStockItems,'inventory'],[ArrowDownToLine,'Masuk hari ini',todayQty('IN'),'ledger'],[ArrowUpFromLine,'Keluar hari ini',todayQty('OUT'),'ledger'],[AlertTriangle,'Stok kritis',crisisCount,'inventory']] as const).map(([Icon,name,value,id],i)=><button key={name} onClick={()=>{setQuery('');setFilter(i===3?1:0);setSummaryTab('HARI_INI');setSearchQuery(i===1?"IN":i===2?"OUT":"");scrollToSection(id)}}><i><Icon size={19}/></i><div>{name}<strong><Counter value={value}/></strong></div></button>)}</div>
 <div className="twoup"><div className="sheet"><div className="cap"><h2>Prioritas gudang</h2><button onClick={()=>{setQuery('');setFilter(0);scrollToSection('inventory')}}>Semua stok <ChevronRight size={15}/></button></div>
 {items.filter(i=>i.tone<3).sort((a,b)=>a.tone-b.tone).slice(0,5).map(r=><button className={'record tone'+r.tone} key={r.item} onClick={()=>{setFilter(0);setQuery('');setSelected(r.item);scrollToSection('inventory')}}><i>{pic(r.item)}</i><div>{formatDisplayName(r.item)}<small>Kurang {number(masterKomoditas[r.item].minHijau-r.qty)} unit agar stabil</small></div><b>{labels[r.tone]}</b><ChevronRight size={15}/></button>)}
 {!items.some(r=>r.tone<3)&&<p>Semua stok mencapai batas stabil.</p>}<button className="checkall" onClick={()=>{setQuery("");setFilter(1);scrollToSection("inventory")}}><AlertTriangle size={15}/> Periksa stok kritis ({crisisCount}) <ChevronRight size={15}/></button></div>
 <div className="sheet"><div className="cap"><h2>Nota terbaru</h2><button onClick={()=>{setSearchQuery('');setSummaryTab('BULAN_INI');scrollToSection('ledger')}}>Buku besar <ChevronRight size={15}/></button></div>
 {transactions.slice(0,4).map(t=><button key={t.id} className={'record '+(t.type==='IN'?'tone3':'tone4')} onClick={()=>{setSearchQuery(t.item);setFilterDate(t.date);setSummaryTab('CUSTOM');scrollToSection('ledger')}}><i>{t.type==='IN'?<ArrowDownToLine size={17}/>:<ArrowUpFromLine size={17}/>}</i><div>{formatDisplayName(t.item)}<small>{t.time} · {t.type==='IN'?'Pembelian':'Penjualan'}</small></div><strong>{money(t.total)}</strong></button>)}
 {!transactions.length&&<p>Belum ada nota.</p>}</div></div></>}
 {activeSection==='inventory'&&<><section id="inventory" className="scroll-mt-24">
 <div className="inv-head">
   <div><h2>Kestabilan persediaan</h2><p>Stok gudang · {items.length} barang aktif dari {Object.keys(masterKomoditas).length} terdaftar</p></div>
   <button className="density" onClick={()=>setCompact(!compact)}><LayoutDashboard size={15}/>{compact?"Tampilan lengkap":"Ringkas"}</button><label className="lookup"><Search size={17}/><input type="search" aria-label="Cari barang" placeholder="Cari barang…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 </div>
 <div className="inv-filters">{labels.map((s,k)=><button key={s} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k>0&&<i className={'tone'+k}/>}{s} <span>{items.filter(x=>!k||x.tone===k).length}</span></button>)}</div>
 <div className="inv-grid">{shown.map(({item,qty,tone,percent})=><button className={'tile tone'+tone} key={item} onClick={()=>setSelected(item)}>
  <span className="tile-name">{pic(item)}{formatDisplayName(item)}{tone===1&&<AlertTriangle size={16}/>}</span>
  <strong>{number(qty)}</strong>
  <span className="gauge"><i style={{width:percent+'%'}}/></span>
  <span className="tile-label"><span>{labels[tone]}</span>{Math.round(percent)}%</span>
 </button>)}</div>
 {!shown.length&&<div className="blank">Tidak ada barang yang cocok. <button onClick={()=>{setFilter(0);setQuery('')}}>Tampilkan semua</button></div>}
 {selected&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setSelected('')} className="detail">
 <div className="flex items-center justify-between"><h2>{pic(selected)}{formatDisplayName(selected)}</h2><button aria-label="Tutup" onClick={()=>setSelected('')}><X size={20}/></button></div>
 <p>{labels[items.find(x=>x.item===selected)!.tone]} · {number(warehouseStock[selected]||0)} unit tersedia</p>
 <dl>{[['Batas stabil',number(sel.minHijau)],['Kapasitas',number(sel.stokMax)],['Harga penerimaan',money(sel.buyPrice)],['Harga jual warga',money(sel.sellWarga)],['Harga jual instansi',money(sel.sellInstansi)]].map(([a,b])=><div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
 <button className="act" onClick={()=>{setSelected('');setFind("");setItemName(selected);setQuantity('');if(!cartItems.length){if(trxType!=='IN')resetProof();setIsPromo(false);setTrxType('IN');setActorName('Warga (General)')}scrollToSection('transactions')}}>Lanjut ke kasir <ArrowLeftRight size={16}/></button></dialog>}
</section>
</>}
 {activeSection==='finance'&&<>            <section id="finance" className="scroll-mt-24">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div><p className="text-[9px] font-black uppercase tracking-[.2em] text-emerald-700 dark:text-emerald-300/65">Laporan berkala</p><h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white sm:text-2xl">Ringkasan Keuangan</h2><p className="mt-1 text-xs text-slate-500 dark:text-emerald-100/40">{periodMessage || "Perhitungan berdasarkan periode laporan yang dipilih."}{result?.failed && <button onClick={()=>setRevision(n=>n+1)}> Coba lagi</button>}</p></div>
                <div className="flex flex-wrap items-center gap-2">
                  {(["HARI_INI", "BULAN_INI"] as SummaryTab[]).map((tab) => (tab === "HARI_INI" || isPetinggi) && <button key={tab} onClick={() => setSummaryTab(tab)} className={`rounded-xl px-3.5 py-2.5 text-[10px] font-extrabold transition ${summaryTab === tab ? "bg-emerald-700 text-white shadow-lg shadow-emerald-950/15" : "border border-slate-200 bg-white text-slate-500 hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/5 dark:text-emerald-100/55"}`}>{tab === "HARI_INI" ? "Hari Ini" : "Bulan Ini"}</button>)}
                  {isPetinggi && <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-white/5"><CalendarDays size={14} className="text-emerald-600 dark:text-emerald-300" /><input aria-label="Filter tanggal laporan" type="date" value={filterDate} onChange={(event) => { setFilterDate(event.target.value); setSummaryTab("CUSTOM"); }} className="w-[126px] bg-transparent text-[10px] text-slate-600 outline-none dark:text-emerald-100" /></label>}
                  {isPetinggi && <button disabled={!!periodMessage} onClick={handleExportCSV} className="flex items-center gap-2 rounded-xl border border-emerald-600/20 bg-emerald-600/10 px-3.5 py-2.5 text-[10px] font-extrabold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300"><Download size={14} /> Unduh CSV</button>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className={`${panelClass} relative overflow-hidden p-5`}><div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl"/><div className="relative flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-500 dark:text-emerald-100/45">Kas Pemerintah · 80%</span><TrendingUp size={18} className="text-emerald-600 dark:text-emerald-300"/></div>{isMenteriOrAdmin ? <p className={`relative mt-4 text-2xl font-black ${totalKasPemerintah >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"}`}>{totalKasPemerintah >= 0 ? "+" : "−"}{money(Math.abs(totalKasPemerintah))}</p> : <p className="mt-4 text-sm font-bold italic text-slate-400 dark:text-emerald-100/30">Akses dibatasi</p>}<p className="mt-2 text-[9px] text-slate-400 dark:text-emerald-100/35">Termasuk suntikan kas Presiden</p></div>
                <div className={`${panelClass} p-5`}><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-500 dark:text-emerald-100/45">Komisi Petugas · 20%</span><Wallet size={18} className="text-sky-600 dark:text-sky-300"/></div><p className="mt-4 text-2xl font-black text-sky-700 dark:text-sky-300">+{money(summaryKomisi)}</p><p className="mt-2 text-[9px] text-slate-400 dark:text-emerald-100/35">Akumulasi komisi transaksi OUT</p></div>
                <div className={`${panelClass} p-5`}><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-500 dark:text-emerald-100/45">Total Pembelian</span><ArrowDownToLine size={18} className="text-violet-600 dark:text-violet-300"/></div><p className="mt-4 text-2xl font-black text-violet-700 dark:text-violet-300">{number(summaryBarangIn)} <span className="text-xs">unit</span></p><p className="mt-2 text-[9px] text-slate-400 dark:text-emerald-100/35">Barang masuk (IN)</p></div>
                <div className={`${panelClass} p-5`}><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-500 dark:text-emerald-100/45">Total Penjualan</span><ArrowUpFromLine size={18} className="text-amber-600 dark:text-amber-300"/></div><p className="mt-4 text-2xl font-black text-amber-700 dark:text-amber-300">{number(summaryBarangOut)} <span className="text-xs">unit</span></p><p className="mt-2 text-[9px] text-slate-400 dark:text-emerald-100/35">Barang keluar (OUT)</p></div>
              </div>
            </section><div className="cash">                  {isMenteriOrAdmin && <div className={`${panelClass} overflow-hidden`}>
                    <div className="border-b border-emerald-500/10 bg-emerald-500/[0.04] p-5"><div className="flex items-center gap-2"><div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300"><Banknote size={17}/></div><div><h3 className="text-sm font-black text-slate-900 dark:text-white">Terima Kas Presiden</h3><p className="mt-0.5 text-[9px] text-slate-400 dark:text-emerald-100/40">Pencatatan suntikan dana pemerintah</p></div></div></div>
                    <form onSubmit={handleSaveKas} className="space-y-3.5 p-5">
                      <label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Tanggal masuk</span><input type="date" value={inputKasDate} onChange={(event) => setInputKasDate(event.target.value)} className={inputClass} /></label>
                      <label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Nominal ($)</span><input type="number" min="1" required value={nominalPresiden} onChange={(event) => setNominalPresiden(event.target.value === "" ? "" : Number(event.target.value))} placeholder="Contoh: 50000" className={inputClass}/></label>
                      <label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Keterangan</span><input type="text" value={ketPresiden} onChange={(event) => setKetPresiden(event.target.value)} placeholder="Suntikan dana operasional" className={inputClass}/></label>
                      <button type="submit" disabled={isSavingKas} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-[10px] font-black uppercase tracking-[.12em] text-white shadow-lg shadow-emerald-950/15 transition hover:bg-emerald-600 disabled:cursor-wait disabled:opacity-60">{isSavingKas ? <LoaderCircle size={15} className="animate-spin"/> : <Plus size={15}/>} {isSavingKas ? "Memproses..." : "Catat Uang Masuk"}</button>
                    </form>
                  </div>}</div></>}
 {activeSection==='transactions'&&<form className="pos" onSubmit={handleSaveTransaction}>
 <div className="sheet"><div className="cap"><h2>Pilih barang</h2><span>{items.length} komoditas</span></div>
 <div className="switcher">{['IN','OUT'].map(v=><button type="button" disabled={cartItems.length>0} aria-pressed={trxType===v} key={v} onClick={()=>handleTypeChange(v)}>{v==='IN'?'Pembelian · Masuk':'Penjualan · Keluar'}</button>)}</div>
 <label className="lookup"><Search size={16}/><input type="search" placeholder="Cari di katalog…" value={find} onChange={e=>setFind(e.target.value)}/></label>
 <div className="catalog">{!items.some(r=>formatDisplayName(r.item).toLowerCase().includes(find.trim().toLowerCase()))&&<p>Barang tidak ditemukan.</p>}{items.filter(r=>formatDisplayName(r.item).toLowerCase().includes(find.trim().toLowerCase())).map(r=><button type="button" key={r.item} aria-pressed={r.item===itemName} onClick={()=>{setItemName(r.item);setQuantity(1);if(isPromo)setPricePerUnit('');if(window.innerWidth<=760)document.querySelector('.receipt')?.scrollIntoView({behavior:'smooth'})}}>{pic(r.item)}<strong>{formatDisplayName(r.item)}</strong><small>Stok {number(r.qty)}</small></button>)}</div></div>
 <div className="sheet receipt"><div className="cap"><h2>Nota transaksi</h2><FileText size={19}/></div>
 <div className="fieldpair">                      <label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Tanggal transaksi</span><input type="date" value={inputDate} onChange={(event) => setInputDate(event.target.value)} className={inputClass}/></label>                      <label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">{trxType === "IN" ? "Sumber barang" : "Pembeli / bisnis"}</span>{trxType === "IN" ? <input value="Warga (General)" readOnly className={`${inputClass} opacity-65`}/> : <select disabled={!!cartItems.length} value={actorName} onChange={(event) => {resetProof();setActorName(event.target.value)}} className={inputClass}>{allActors.map((actor) => <option key={actor} value={actor}>{actor}</option>)}</select>}</label></div>
 {<BuktiKtp kind={trxType==='IN'?'purchase':actorName==='Warga (General)'?'resident':'order'} key={proofVersion} value={proof} disabled={isSaving} onChange={v=>{setProof(v);setReview(null);setAcceptRepeat(false)}}/>}
 {trxType==='IN'&&review&&<aside role="alert" style={{border:'1px solid #cf9f50',padding:12,borderRadius:8}}>
 <strong>NIK {proof.nik} sudah menyetor barang ini hari ini</strong>
 <ul>{review.history.map(r=><li key={r.nota+r.barang}>{r.jam} WIB · {formatDisplayName(r.barang)} · {number(r.jumlah)} unit · {r.petugas}</li>)}</ul>
 <label><input type="checkbox" checked={acceptRepeat} onChange={e=>setAcceptRepeat(e.target.checked)}/> Barang masih dibutuhkan. Terima setoran ini.</label>
 </aside>}
 {cartItems.length>0&&<small>Jenis dan pihak transaksi terkunci sampai nota dikosongkan.</small>}
 <div className="chosen">{pic(itemName)}<div>{formatDisplayName(itemName)}<small>Stok {number(warehouseStock[itemName]||0)}</small></div><label><input type="checkbox" checked={isPromo} onChange={e=>{setIsPromo(e.target.checked);setPricePerUnit('')}}/> Promo</label></div>
                       <div className="grid grid-cols-2 gap-3"><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Jumlah</span><input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value === "" ? "" : Number(event.target.value))} placeholder="0" className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Harga / unit</span><input type="number" min="1" value={pricePerUnit} onChange={(event) => setPricePerUnit(event.target.value === "" ? "" : Number(event.target.value))} readOnly={!isPromo} placeholder="0" className={`${inputClass} ${!isPromo ? "cursor-not-allowed border-emerald-500/20 bg-emerald-500/5 font-bold text-emerald-700 dark:text-emerald-300" : ""}`}/></label></div>
 <button type="button" className="outline-btn" onClick={handleAddToCart}><Plus size={16}/> Tambah ke nota</button>
 <div className="lines">{!cartItems.length&&<p>Nota masih kosong</p>}{cartItems.map((c,k)=><div key={k} className="record"><div>{formatDisplayName(c.item)}<small>{number(c.qty)} × {money(c.price)}</small></div><strong>{money(c.qty*c.price)}</strong><button type="button" aria-label="Hapus barang" onClick={()=>handleRemoveFromCart(k)}><X size={16}/></button></div>)}</div>
 <div className="cap"><span>Total nota</span><h2>{money(cartItems.reduce((a,c)=>a+c.price*c.qty,0))}</h2></div>
 <button className="act" disabled={!cartItems.length||isSaving||!proof.foto||(trxType==='IN'&&(!proof.nik.trim()||!!review&&!acceptRepeat))}>{isSaving?'Menyimpan…':'Simpan nota'}</button></div></form>}
 {activeSection==='ledger'&&<section className="ledger">                <div className={`${panelClass} min-w-0 overflow-hidden`}>
                  <div className="flex flex-col gap-3 border-b border-emerald-500/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><div className="rounded-xl bg-sky-500/10 p-2 text-sky-700 dark:text-sky-300"><FileText size={17}/></div><h3 className="text-sm font-black text-slate-900 dark:text-white">Buku Besar Transaksi</h3></div><p className="mt-2 text-[9px] text-slate-400 dark:text-emerald-100/40">Data transaksi berdasarkan filter periode aktif.</p></div><div className="relative w-full sm:max-w-[250px]"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari pihak atau barang..." className={`${inputClass} pl-9 py-2.5 text-[11px]`}/></div></div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 dark:border-white/5"><div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 dark:text-emerald-100/35"><Filter size={13}/> PERIODE</div><div className="flex flex-wrap gap-1.5">{(["HARI_INI", ...(isPetinggi ? ["BULAN_INI", "CUSTOM"] : [])] as SummaryTab[]).map((tab) => <button key={tab} onClick={() => setSummaryTab(tab)} className={`rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold ${summaryTab === tab ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-emerald-100/50"}`}>{tab === "HARI_INI" ? "Hari ini" : tab === "BULAN_INI" ? "Bulan ini" : "Tanggal khusus"}</button>)}</div></div>
                  {summaryTab === "CUSTOM" && isPetinggi && <div className="border-b border-slate-100 px-5 py-3 dark:border-white/5"><input type="date" value={filterDate} onChange={(event) => setFilterDate(event.target.value)} className={`${inputClass} max-w-[220px] py-2.5 text-[11px]`}/></div>}
                  <div className="max-h-[780px] overflow-auto">
                    <table className="w-full min-w-[820px] border-collapse text-left">
                      <thead className="sticky top-0 z-10 bg-[#f7f5ee] dark:bg-[#2d2924]"><tr className="border-b border-emerald-900/10 text-[8px] font-black uppercase tracking-[.13em] text-slate-500 dark:border-white/10 dark:text-emerald-100/45"><th className="px-4 py-3">Waktu</th><th className="px-3 py-3">Tipe</th><th className="px-3 py-3">Info transaksi</th><th className="px-3 py-3 text-right">Nilai</th><th className="px-3 py-3 text-right">Kas pemerintah</th><th className="px-3 py-3 text-right">Komisi</th><th className="px-4 py-3 text-center">Aksi</th></tr></thead>
                      <tbody className="text-[10px]">
                        {filteredKas.map((kas, index) => <tr key={`kas-${kas.id || index}`} className="border-b border-emerald-500/10 bg-emerald-500/[.035] hover:bg-emerald-500/[.07]"><td className="whitespace-nowrap px-4 py-3 font-bold text-emerald-700 dark:text-emerald-300">{kas.tanggal}<span className="mt-1 block text-[8px] font-medium text-emerald-600/60">Uang kas</span></td><td className="px-3 py-3"><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[8px] font-black text-emerald-700 dark:text-emerald-300">SUNTIKAN</span></td><td className="px-3 py-3"><p className="font-extrabold text-slate-700 dark:text-emerald-50">{kas.keterangan}</p><p className="mt-1 text-[9px] text-slate-400">Oleh: {kas.penerima}</p></td><td className="px-3 py-3 text-right font-black text-emerald-700 dark:text-emerald-300">+{money(kas.jumlah)}</td><td className="px-3 py-3 text-right font-bold text-emerald-700 dark:text-emerald-300">+{money(kas.jumlah)}</td><td className="px-3 py-3 text-right text-slate-300">—</td><td className="px-4 py-3 text-center text-slate-300">—</td></tr>)}
                        {tableTransactions.slice(0,visibleCount).map((trx) => <tr key={trx.id} className="border-b border-slate-100 transition hover:bg-emerald-500/[.035] dark:border-white/5 dark:hover:bg-white/[.025]"><td className="whitespace-nowrap px-4 py-3 font-bold text-slate-700 dark:text-emerald-50">{trx.date}<span className="mt-1 block text-[9px] font-medium text-slate-400">{trx.time}</span></td><td className="px-3 py-3">{trx.type === "OUT" ? <span className="rounded-full border border-rose-500/15 bg-rose-500/5 px-2 py-1 text-[8px] font-black text-rose-600 dark:text-rose-300">OUT</span> : <span className="rounded-full border border-emerald-500/15 bg-emerald-500/5 px-2 py-1 text-[8px] font-black text-emerald-700 dark:text-emerald-300">IN</span>}</td><td className="max-w-[240px] px-3 py-3"><p className="truncate font-extrabold text-slate-700 dark:text-emerald-50" title={formatDisplayName(trx.item)}>{formatDisplayName(trx.item)}</p><p className="mt-1 truncate text-[9px] text-slate-400">Pihak: {trx.actor}</p>{isPetinggi && <p className="mt-1 text-[8px] font-bold tracking-wider text-emerald-700/65 dark:text-emerald-300/45">INPUT BY: {trx.petugas || "Sistem"}</p>}</td><td className="px-3 py-3 text-right font-black text-slate-700 dark:text-emerald-50">{money(trx.total)}</td><td className={`px-3 py-3 text-right font-bold ${Number(trx.gov) >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"}`}>{Number(trx.gov) > 0 ? "+" : Number(trx.gov) < 0 ? "−" : ""}{money(Math.abs(Number(trx.gov || 0)))}</td><td className="px-3 py-3 text-right font-bold text-sky-700 dark:text-sky-300">+{money(trx.officerCut)}</td><td className="px-4 py-3"><div className="flex items-center justify-center gap-1.5"><button onClick={() => setEditingTrx(trx)} title="Edit transaksi" className="rounded-lg border border-amber-500/15 bg-amber-500/5 p-2 text-amber-700 transition hover:bg-amber-500/15 dark:text-amber-300"><Edit3 size={13}/></button><button onClick={() => handleDeleteTransaction(trx.id)} title="Hapus transaksi" className="rounded-lg border border-rose-500/15 bg-rose-500/5 p-2 text-rose-600 transition hover:bg-rose-500/15 dark:text-rose-300"><Trash2 size={13}/></button></div></td></tr>)}
                        {(periodMessage || (filteredKas.length === 0 && tableTransactions.length === 0)) && <tr><td colSpan={7} className="px-5 py-14 text-center"><div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5"><FileText size={19}/></div><p className="mt-3 text-xs font-bold text-slate-500 dark:text-emerald-100/50">{periodMessage || "Tidak ada data pada periode ini"}</p><p className="mt-1 text-[9px] text-slate-400">{periodMessage ? (result?.failed && <button onClick={()=>setRevision(n=>n+1)}>Coba lagi</button>) : "Coba ubah filter atau kata pencarian."}</p></td></tr>}
                      </tbody>
                    </table>
                  </div>
                  {tableTransactions.length > visibleCount && <div className="border-t border-slate-100 p-4 text-center dark:border-white/5"><button onClick={()=>setVisibleCount(n=>n+20)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-600/20 bg-emerald-600/5 px-5 py-2.5 text-[10px] font-extrabold text-emerald-700 transition hover:bg-emerald-600/10 disabled:opacity-50 dark:text-emerald-300">Tampilkan transaksi lainnya<ChevronDown size={13}/></button></div>}
                </div></section>}
 {activeSection==='administration'&&<>            {isAdmin && <section id="administration" className="scroll-mt-24">
              <div className="mb-4"><p className="text-[9px] font-black uppercase tracking-[.2em] text-rose-600 dark:text-rose-300/65">Pengaturan</p><h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white sm:text-2xl">Administrasi & Audit</h2><p className="mt-1 text-xs text-slate-500 dark:text-emerald-100/40">Pengelolaan akun personel dan pemantauan aktivitas sensitif.</p></div>
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">
                <div className={`${panelClass} overflow-hidden`}><div className="border-b border-rose-500/10 bg-rose-500/[.035] p-5"><div className="flex items-center gap-2"><div className="rounded-xl bg-rose-500/10 p-2 text-rose-600 dark:text-rose-300"><UserPlus size={17}/></div><div><h3 className="text-sm font-black text-slate-900 dark:text-white">Daftarkan pengguna</h3><p className="mt-0.5 text-[9px] text-slate-400">Pembuatan akun personel baru</p></div></div></div>
                  <form onSubmit={handleCreateUser} className="space-y-3.5 p-5"><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">ID Login / Username</span><input required value={newUsername} onChange={(event) => setNewUsername(event.target.value)} placeholder="Contoh: ucup_admin" className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Nama lengkap karakter RP</span><input required value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Contoh: Ucup Surucup" className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Kata sandi</span><input required type="password" minLength={7} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Minimal 7 karakter" className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Tingkat jabatan</span><select value={newRole} onChange={(event) => setNewRole(event.target.value)} className={inputClass}><option value="STAFF">Pegawai Biasa (Staff)</option><option value="WAMEN">Wakil Menteri (Wamen)</option><option value="MENTERI">Menteri</option><option value="ADMIN">Pusat Admin (Super User)</option></select></label><button type="submit" disabled={isSavingUser} className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-[10px] font-black uppercase tracking-[.12em] text-white shadow-lg shadow-rose-950/10 transition hover:bg-rose-500 disabled:opacity-60">{isSavingUser ? <LoaderCircle size={15} className="animate-spin"/> : <UserPlus size={15}/>} {isSavingUser ? "Membuat akun..." : "Berikan akses pusat"}</button></form>
                </div>
                <div className={`${panelClass} min-w-0 overflow-hidden`}><div className="flex items-center justify-between border-b border-emerald-500/10 p-5"><div><h3 className="text-sm font-black text-slate-900 dark:text-white">Daftar akun terdaftar</h3><p className="mt-1 text-[9px] text-slate-400">Kelola izin akses personel dan petinggi kota.</p></div><span className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[9px] font-black text-emerald-700 dark:text-emerald-300">{usersList.length} AKUN</span></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead className="bg-slate-50 text-[8px] font-black uppercase tracking-[.14em] text-slate-400 dark:bg-white/[.025] dark:text-emerald-100/40"><tr><th className="px-5 py-3">Nama pegawai</th><th className="px-4 py-3">ID akses</th><th className="px-4 py-3">Jabatan</th><th className="px-5 py-3 text-center">Tindakan</th></tr></thead><tbody className="text-[10px]">{usersList.length === 0 ? <tr><td colSpan={4} className="px-5 py-12 text-center text-slate-400">Belum ada data pegawai.</td></tr> : usersList.map((user) => <tr key={user.id} className="border-t border-slate-100 hover:bg-emerald-500/[.025] dark:border-white/5"><td className="px-5 py-3 font-extrabold text-slate-700 dark:text-emerald-50">{user.name}</td><td className="px-4 py-3 text-slate-500 dark:text-emerald-100/50">@{user.username}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[8px] font-black ${user.role === "ADMIN" ? "bg-rose-500/10 text-rose-600 dark:text-rose-300" : user.role === "MENTERI" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : user.role === "WAMEN" ? "bg-sky-500/10 text-sky-700 dark:text-sky-300" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}>{user.role}</span></td><td className="px-5 py-3"><div className="flex justify-center gap-1.5"><button onClick={() => handleResetPassword(user.id, user.name)} title="Ganti sandi" className="rounded-lg border border-sky-500/15 bg-sky-500/5 p-2 text-sky-700 hover:bg-sky-500/10 dark:text-sky-300"><KeyRound size={13}/></button><button onClick={() => handleDeleteUser(user.id, user.name)} title="Cabut akses" className="rounded-lg border border-rose-500/15 bg-rose-500/5 p-2 text-rose-600 hover:bg-rose-500/10 dark:text-rose-300"><Trash2 size={13}/></button></div></td></tr>)}</tbody></table></div></div>
              </div>
              <div className={`${panelClass} mt-5 overflow-hidden`}><div className="border-b border-rose-500/10 bg-rose-500/[.035] p-5"><div className="flex items-center gap-2"><div className="rounded-xl bg-rose-500/10 p-2 text-rose-600 dark:text-rose-300"><ShieldAlert size={17}/></div><div><h3 className="text-sm font-black text-slate-900 dark:text-white">Catatan aktivitas sensitif</h3><p className="mt-0.5 text-[9px] text-slate-400">Audit log untuk pemantauan edit dan penghapusan transaksi.</p></div></div></div><div className="max-h-[420px] overflow-auto"><table className="w-full min-w-[680px] text-left"><thead className="sticky top-0 bg-[#fff8f7] text-[8px] font-black uppercase tracking-[.14em] text-rose-500 dark:bg-[#301a1b] dark:text-rose-200/60"><tr><th className="px-5 py-3">Waktu</th><th className="px-4 py-3">Eksekutor</th><th className="px-4 py-3">Tindakan</th><th className="px-5 py-3">Rincian lengkap</th></tr></thead><tbody className="text-[10px]">{auditLogs.length === 0 ? <tr><td colSpan={4} className="px-5 py-12 text-center text-slate-400">Belum ada aktivitas tercatat.</td></tr> : auditLogs.map((log) => <tr key={log.id} className="border-t border-slate-100 dark:border-white/5"><td className="whitespace-nowrap px-5 py-3 text-slate-500 dark:text-emerald-100/45">{new Date(log.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</td><td className="px-4 py-3"><p className="font-extrabold text-slate-700 dark:text-emerald-50">{log.executor}</p><p className="mt-1 text-[8px] uppercase text-slate-400">{log.role}</p></td><td className="px-4 py-3"><span className={`rounded-md px-2 py-1 text-[8px] font-black ${log.action === "HAPUS_TRANSAKSI" ? "bg-rose-500/10 text-rose-600 dark:text-rose-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300"}`}>{String(log.action || "").replaceAll("_", " ")}</span></td><td className="max-w-[440px] px-5 py-3 leading-5 text-slate-500 dark:text-emerald-100/50">{log.details}</td></tr>)}</tbody></table></div></div>
            </section>}</>}
 </div></main>
        {editingTrx && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#171613]/70 p-4 backdrop-blur-md"><div role="dialog" aria-modal="true" aria-labelledby="edit-transaction-title" className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-400/20 bg-white shadow-2xl dark:bg-[#252320]"><div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-white/10"><div><p className="text-[9px] font-black uppercase tracking-[.17em] text-emerald-700 dark:text-emerald-300/60">Transaction editor</p><h3 id="edit-transaction-title" className="mt-1 text-base font-black text-slate-900 dark:text-white">Edit data transaksi</h3></div><button onClick={() => setEditingTrx(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"><X size={17}/></button></div><div className="p-5"><div className="mb-4 rounded-xl border border-amber-500/15 bg-amber-500/5 p-3"><p className="text-xs font-extrabold text-slate-800 dark:text-emerald-50">{formatDisplayName(editingTrx.item)}</p><p className="mt-1 text-[10px] text-slate-500 dark:text-emerald-100/45">Nilai transaksi: {money(editingTrx.total)}</p><p className="mt-2 text-[9px] leading-4 text-amber-700 dark:text-amber-300/70">Rincian barang dan nominal tidak dapat diubah melalui form ini untuk menjaga sinkronisasi stok.</p></div><form onSubmit={handleUpdateTransaction} className="space-y-3.5"><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Tanggal</span><input type="date" required value={editingTrx.date} onChange={(event) => setEditingTrx({ ...editingTrx, date: event.target.value })} className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Waktu</span><input type="time" required value={editingTrx.time} onChange={(event) => setEditingTrx({ ...editingTrx, time: event.target.value })} className={inputClass}/></label><label className="block space-y-1.5"><span className="text-[9px] font-extrabold uppercase tracking-[.13em] text-slate-500 dark:text-emerald-100/50">Pihak terkait</span><input required value={editingTrx.actor} onChange={(event) => setEditingTrx({ ...editingTrx, actor: event.target.value })} className={inputClass}/></label><div className="flex gap-2 pt-2"><button type="button" onClick={() => setEditingTrx(null)} className="w-1/2 rounded-xl border border-slate-200 py-3 text-[10px] font-extrabold text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:text-emerald-100/60 dark:hover:bg-white/5">Batal</button><button type="submit" disabled={isUpdating} className="flex w-1/2 items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-[10px] font-extrabold text-white hover:bg-emerald-600 disabled:opacity-60">{isUpdating && <LoaderCircle size={14} className="animate-spin"/>}{isUpdating ? "Menyimpan..." : "Simpan perubahan"}</button></div></form></div></div></div>}      </div>
    </div>
  );
}