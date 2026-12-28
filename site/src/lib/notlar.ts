import DOMPurify from 'dompurify'
import type { SupabaseClient } from '@supabase/supabase-js'

/* Kişisel notlar ve görseller IndexedDB'de durur. Not, değişmeyen ünite yoluna bağlıdır: alan/ders/kaynak/ünite. */
export type Not = {
  sahip: string; id: string; unite: string; sira: number; html: string
  gorseller: { id: string; aciklama: string }[]
  olusturuldu: string; guncel: string; silindi: boolean; kirli: boolean
}
type NotGorseli = { sahip: string; id: string; blob: Blob | null; gonderildi: boolean } // blob null: sunucudan da silinecek
export const MISAFIR = 'misafir'
export const GORSEL_TURLERI = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

let acilan: Promise<IDBDatabase> | null = null
function ac(): Promise<IDBDatabase> {
  return acilan ??= new Promise<IDBDatabase>((tamam, hata) => {
    const i = indexedDB.open('yeterlilik', 1)
    i.onupgradeneeded = () => { for (const s of ['notlar', 'gorseller']) i.result.createObjectStore(s, { keyPath: ['sahip', 'id'] }) }
    i.onsuccess = () => { i.result.onversionchange = () => { i.result.close(); acilan = null }; tamam(i.result) }
    i.onerror = () => { acilan = null; hata(i.error) }
  })
}
async function islem<T>(kip: IDBTransactionMode, f: (notlar: IDBObjectStore, gorseller: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await ac()
  return new Promise((tamam, hata) => {
    const t = db.transaction(['notlar', 'gorseller'], kip), i = f(t.objectStore('notlar'), t.objectStore('gorseller'))
    t.oncomplete = () => tamam(i?.result as T)
    t.onerror = t.onabort = () => hata(t.error)
  })
}
const aralik = (sahip: string) => IDBKeyRange.bound([sahip], [sahip, []])
/* IndexedDB yazması bitmeden sayfa kapanırsa son harfler kaybolur. Not bu yüzden önce anında yazılan localStorage'a konur, kayıt bitince silinir. */
const TASLAK = 'yeterlilik:not:'
const taslaklar = (sahip: string) => { try { return Object.keys(localStorage).filter(k => k.startsWith(`${TASLAK}${sahip}:`)) } catch { return [] } }
const taslakSil = (k: string, v: string) => { if (localStorage.getItem(k) === v) localStorage.removeItem(k) }
const gorselBosalt = (g: IDBObjectStore, sahip: string, sil: string[]) => { for (const id of sil) g.put({ sahip, id, blob: null, gonderildi: false } satisfies NotGorseli) }
async function hepsi(sahip: string): Promise<Not[]> {
  for (const k of taslaklar(sahip)) {
    const v = localStorage.getItem(k)
    if (!v) continue
    let n: Not, sil: string[]
    try { ({ n, sil } = JSON.parse(v)) } catch { localStorage.removeItem(k); continue }
    await islem('readwrite', (s, g) => { gorselBosalt(g, n.sahip, sil); const i = s.get([n.sahip, n.id]); i.onsuccess = () => { if (!i.result || Date.parse(n.guncel) >= Date.parse(i.result.guncel) && !(i.result.guncel === n.guncel && !i.result.kirli)) s.put(n) } })
    taslakSil(k, v)
  }
  return islem<Not[]>('readonly', n => n.getAll(aralik(sahip)))
}
const gorselleri = (sahip: string) => islem<NotGorseli[]>('readonly', (_, g) => g.getAll(aralik(sahip)))

const kanal = 'BroadcastChannel' in globalThis ? new BroadcastChannel('yeterlilik:notlar') : null
const dinleyen = new Set<() => void>()
if (kanal) kanal.onmessage = () => dinleyen.forEach(f => f())
/** Notlar başka sekmede ya da eşitlemeyle değişince haber verir. */
export function notlariDinle(f: () => void) { dinleyen.add(f); return () => { dinleyen.delete(f) } }
const duyur = () => { dinleyen.forEach(f => f()); kanal?.postMessage(1) }

/** Nota yalnızca başlık, kalın ve liste girer. */
export const temizle = (html: string) => DOMPurify.sanitize(html, { ALLOWED_TAGS: ['h3', 'p', 'div', 'br', 'b', 'strong', 'ul', 'ol', 'li'], ALLOWED_ATTR: [] })

export const uniteNotlari = async (sahip: string, unite: string) => (await hepsi(sahip)).filter(n => n.unite === unite && !n.silindi).sort((a, b) => a.sira - b.sira || Date.parse(a.olusturuldu) - Date.parse(b.olusturuldu))
export const yeniNot = (sahip: string, unite: string, sira: number): Not => {
  const z = new Date().toISOString()
  return { sahip, id: crypto.randomUUID(), unite, sira, html: '', gorseller: [], olusturuldu: z, guncel: z, silindi: false, kirli: true }
}
export async function notYaz(n: Not, sil: string[] = []) {
  const k = `${TASLAK}${n.sahip}:${n.id}`, v = JSON.stringify({ n, sil })
  try { localStorage.setItem(k, v) } catch { /* yer yok ya da gizli pencere: asıl kayıt yine yapılır */ }
  await islem('readwrite', (s, g) => { gorselBosalt(g, n.sahip, sil); s.put(n) })
  try { taslakSil(k, v) } catch { /* gizli pencere */ }
  kanal?.postMessage(1); void planla()
}
export const gorselOku = async (sahip: string, id: string) => (await islem<NotGorseli | undefined>('readonly', (_, g) => g.get([sahip, id])))?.blob ?? null
export async function gorselYaz(sahip: string, blob: Blob) {
  const id = crypto.randomUUID()
  await islem('readwrite', (_, g) => { g.put({ sahip, id, blob, gonderildi: false } satisfies NotGorseli) })
  void navigator.storage?.persist?.().catch(() => {}) // yer açmak için tarayıcı notları silmesin
  return id
}
export const gorselSil = (sahip: string, id: string) => islem('readwrite', (_, g) => { g.put({ sahip, id, blob: null, gonderildi: false } satisfies NotGorseli) })
export async function notSil(n: Not) {
  await notYaz({ ...n, html: '', gorseller: [], silindi: true, guncel: new Date().toISOString(), kirli: true }, n.gorseller.map(g => g.id))
}

/** Yaklaşık 5 megapikselden büyük görseli küçültür. Sınır kenara değil alana göredir; uzun ekran görüntüsü okunur kalır. */
export async function gorselHazirla(dosya: Blob): Promise<Blob> {
  const EN_COK = 5_000_000
  const b = await createImageBitmap(dosya).catch(() => { throw new Error('Bu dosya görsel olarak açılamadı. PNG, JPEG veya WebP dene.') })
  const olcek = Math.min(1, Math.sqrt(EN_COK / (b.width * b.height)))
  if (olcek === 1 && dosya.size <= 1_500_000 && GORSEL_TURLERI.includes(dosya.type)) { b.close(); return dosya }
  const t = document.createElement('canvas')
  t.width = Math.max(1, Math.round(b.width * olcek)); t.height = Math.max(1, Math.round(b.height * olcek))
  const c = t.getContext('2d')!
  c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, t.width, t.height); b.close()
  const cevir = (tur: string) => new Promise<Blob | null>(r => t.toBlob(r, tur, .9))
  let y = await cevir('image/webp')
  if (y?.type !== 'image/webp') { // Safari WebP yazamaz; JPEG saydamlığı siyah yapar
    c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height)
    y = await cevir('image/jpeg')
  }
  if (!y) throw new Error('Görsel işlenemedi.')
  return olcek === 1 && GORSEL_TURLERI.includes(dosya.type) && dosya.size <= y.size ? dosya : y
}

// --- Yedek ---
export type NotYedegi = { notlar: Omit<Not, 'sahip' | 'kirli' | 'silindi'>[]; gorseller: { id: string; veri: string }[] }
const veriAdresi = (b: Blob) => new Promise<string>((tamam, hata) => { const o = new FileReader(); o.onload = () => tamam(String(o.result)); o.onerror = () => hata(o.error); o.readAsDataURL(b) })
export async function notlariDisa(sahip: string): Promise<NotYedegi> {
  const n = (await hepsi(sahip)).filter(x => !x.silindi), kullanilan = new Set(n.flatMap(x => x.gorseller.map(g => g.id)))
  const g: NotYedegi['gorseller'] = []
  for (const x of await gorselleri(sahip)) if (x.blob && kullanilan.has(x.id)) g.push({ id: x.id, veri: await veriAdresi(x.blob) })
  return { notlar: n.map(({ sahip: _s, kirli: _k, silindi: _x, ...x }) => x), gorseller: g }
}
const yazi = (x: unknown): x is string => typeof x === 'string'
/** Yedekteki notları ekler. Cihazda daha yeni olan not korunur; silinmiş not geri gelir. */
export async function notlariIce(sahip: string, y: Partial<NotYedegi>): Promise<number> {
  const eski = new Map((await hepsi(sahip)).map(n => [n.id, n])), resim = new Map<string, Blob>()
  for (const g of Array.isArray(y.gorseller) ? y.gorseller : []) {
    const m = yazi(g?.id) && yazi(g.veri) && /^data:(image\/(?:png|jpeg|webp|gif));base64,([\w+/=]+)$/.exec(g.veri)
    if (m) resim.set(g.id, new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }))
  }
  let sayi = 0
  for (const n of Array.isArray(y.notlar) ? y.notlar : []) {
    if (!yazi(n?.id) || !yazi(n.unite) || !yazi(n.html) || !Date.parse(n.guncel)) continue
    const e = eski.get(n.id)
    if (e && !e.silindi && Date.parse(e.guncel) >= Date.parse(n.guncel)) continue
    const g = (Array.isArray(n.gorseller) ? n.gorseller : []).filter(x => resim.has(x?.id)).map(x => ({ id: x.id, aciklama: String(x.aciklama ?? '') }))
    await islem('readwrite', (ns, gs) => {
      for (const x of g) gs.put({ sahip, id: x.id, blob: resim.get(x.id)!, gonderildi: false } satisfies NotGorseli)
      ns.put({ sahip, id: n.id, unite: n.unite, sira: Number(n.sira) || 0, html: temizle(n.html), gorseller: g, olusturuldu: yazi(n.olusturuldu) ? n.olusturuldu : n.guncel, guncel: e?.silindi ? new Date().toISOString() : n.guncel, silindi: false, kirli: true } satisfies Not)
    })
    sayi++
  }
  duyur(); void planla()
  return sayi
}

// --- Hesapla eşitleme (Supabase bağlanınca çalışır) ---
let hesap: { sb: SupabaseClient; id: string } | null = null, bekleyen: ReturnType<typeof setTimeout> | undefined, suren: Promise<void> | null = null
function planla() { if (!hesap) return; clearTimeout(bekleyen); bekleyen = setTimeout(() => { notlariEsitle().catch(e => console.error('Notlar eşitlenemedi', e)) }, 2000) }
/** Girişte cihazdaki misafir notları hesaba taşınır. */
export async function notHesabi(sb: SupabaseClient, id: string | null) {
  hesap = id ? { sb, id } : null
  if (!id) return duyur()
  const n = await hepsi(MISAFIR), g = await gorselleri(MISAFIR), var_ = new Map((await hepsi(id)).map(x => [x.id, x]))
  await islem('readwrite', (ns, gs) => {
    for (const x of g) { if (x.blob) gs.put({ ...x, sahip: id, gonderildi: false }); gs.delete([MISAFIR, x.id]) }
    for (const x of n) { const e = var_.get(x.id); if (!x.silindi && (!e || Date.parse(x.guncel) > Date.parse(e.guncel))) ns.put({ ...x, sahip: id, kirli: true }); ns.delete([MISAFIR, x.id]) }
  })
  duyur()
  await notlariEsitle()
}
export function notlariEsitle(): Promise<void> {
  return suren ??= (async () => {
    if (!hesap || !navigator.onLine) return
    const { sb, id } = hesap, depo = sb.storage.from('notlar'), yol = (g: string) => `${id}/${g}`
    const at = <T extends { error: unknown }>(s: T) => { if (s.error) throw s.error; return s }
    const yerel = new Map((await hepsi(id)).map(n => [n.id, n]))
    for (let i = 0; ; i += 500) {
      const uzak = at(await sb.from('notlar').select('*').order('id').range(i, i + 499)).data ?? []
      for (const u of uzak) {
        const e = yerel.get(u.id)
        if (e && Date.parse(e.guncel) >= Date.parse(u.guncellendi)) continue
        const n: Not = { sahip: id, id: u.id, unite: u.unite, sira: u.sira, html: temizle(u.html), gorseller: u.gorseller ?? [], olusturuldu: u.olusturuldu, guncel: u.guncellendi, silindi: u.silindi, kirli: false }
        for (const g of n.gorseller) if (!(await gorselOku(id, g.id))) {
          const blob = at(await depo.download(yol(g.id))).data
          await islem('readwrite', (_, gs) => { gs.put({ sahip: id, id: g.id, blob, gonderildi: true } as NotGorseli) })
        }
        await islem('readwrite', ns => { ns.put(n) }); yerel.set(n.id, n)
      }
      if (uzak.length < 500) break
    }
    for (const g of await gorselleri(id)) { // önce görsel, sonra not: sunucudaki not eksik görsele bakmasın
      if (g.blob && !g.gonderildi) { at(await depo.upload(yol(g.id), g.blob, { upsert: true, contentType: g.blob.type })); await islem('readwrite', (_, gs) => { gs.put({ ...g, gonderildi: true }) }) }
    }
    for (const n of (await hepsi(id)).filter(x => x.kirli)) {
      at(await sb.from('notlar').upsert({ kullanici_id: id, id: n.id, unite: n.unite, sira: n.sira, html: n.html, gorseller: n.gorseller, silindi: n.silindi, olusturuldu: n.olusturuldu, guncellendi: n.guncel }, { onConflict: 'kullanici_id,id' }))
      const son = await islem<Not | undefined>('readonly', ns => ns.get([id, n.id]))
      if (son?.guncel === n.guncel) await islem('readwrite', ns => { ns.put({ ...n, kirli: false }) })
    }
    for (const g of await gorselleri(id)) if (!g.blob) { at(await depo.remove([yol(g.id)])); await islem('readwrite', (_, gs) => { gs.delete([id, g.id]) }) }
    dinleyen.forEach(f => f())
  })().finally(() => { suren = null })
}
/** Çıkışta ortak bilgisayarda iz kalmasın; gönderilmemiş not varsa hiçbiri silinmez. */
export async function yerelNotlariKaldir(sahip: string, zorla = false) {
  if (!zorla && ((await hepsi(sahip)).some(n => n.kirli) || (await gorselleri(sahip)).some(g => !g.gonderildi))) return
  for (const k of taslaklar(sahip)) localStorage.removeItem(k)
  await islem('readwrite', (n, g) => { n.delete(aralik(sahip)); g.delete(aralik(sahip)) })
}
export async function sunucudakiGorselleriSil(sb: SupabaseClient, id: string) {
  for (;;) {
    const { data, error } = await sb.storage.from('notlar').list(id, { limit: 100 })
    if (error) throw error
    if (!data.length) return
    const s = await sb.storage.from('notlar').remove(data.map(d => `${id}/${d.name}`))
    if (s.error) throw s.error
    if (!s.data?.length) throw new Error('Görseller silinemedi') // sonsuz döngüye girme
  }
}
