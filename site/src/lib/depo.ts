import { useSyncExternalStore } from 'react'
import type { AcikCevap, AcikSoru, Cevap, Deneme, DenemeTuru, Mod, Profil, Soru, Veri } from './tipler'
import { birlestir, bosVeri } from './birlestir'
import { sunucu, type Kullanici } from './sunucu'
import { karistir, tekrarGuncelle } from './hesap'
import { MISAFIR, notHesabi, notlariDisa, notlariEsitle, notlariIce, yerelNotlariKaldir, type NotYedegi } from './notlar'
import { terimTercihi } from './terim'

/*
 * Her değişiklik önce cihaza yazılır, sonra (giriş varsa) sunucuya gönderilir.
 * Bağlantı yoksa kayıt "kirli" listesinde bekler ve bağlantı gelince gider.
 */
export type EsitDurumu = 'yerel' | 'bekliyor' | 'tamam' | 'cevrimdisi' | 'hata'
type Durum = { veri: Veri; kullanici: Kullanici | null; hazir: boolean; esit: EsitDurumu }

const ANAHTAR = 'yeterlilik:veri:'
const adres = (u: Kullanici | null) => ANAHTAR + (u?.id ?? MISAFIR)

function diskten(a: string): Veri {
  try { const s = localStorage.getItem(a); return s ? birlestir(bosVeri(), { ...bosVeri(), ...JSON.parse(s) }) : bosVeri() } catch { return bosVeri() }
}
function diske(a: string, v: Veri) {
  try { localStorage.setItem(a, JSON.stringify(v)) } catch (e) { console.error('Cihaza kaydedilemedi', e) }
}

let durum: Durum = { veri: diskten(adres(null)), kullanici: null, hazir: !sunucu, esit: 'yerel' }
const dinleyenler = new Set<() => void>()
function ayarla(p: Partial<Durum>) { durum = { ...durum, ...p }; dinleyenler.forEach(f => f()) }
export const durumAl = () => durum
export function useDepo(): Durum {
  return useSyncExternalStore(f => { dinleyenler.add(f); return () => { dinleyenler.delete(f) } }, durumAl)
}

function degistir(f: (v: Veri) => Partial<Veri>, kirli: string[]) {
  const yeni = f(durum.veri) // f, kirli listesine ekleme yapabilir; önce çalışmalı
  const veri = { ...durum.veri, ...yeni, kirli: [...new Set([...durum.veri.kirli, ...kirli])] }
  diske(adres(durum.kullanici), veri)
  ayarla({ veri })
  planla()
}

// --- Eşitleme ---
let zamanlayici: ReturnType<typeof setTimeout> | undefined
let calisan: Promise<void> | null = null
function planla(ms = 1200) {
  if (!sunucu || !durum.kullanici) return
  if (durum.veri.kirli.length && durum.esit === 'tamam') ayarla({ esit: 'bekliyor' })
  clearTimeout(zamanlayici)
  zamanlayici = setTimeout(() => { void gonder() }, ms)
}

const guncelBilgi = (v: Veri, k: string) => k === 'p' ? v.profil.guncel
  : k[0] === 'd' ? v.denemeler[k.slice(2)]?.guncel : k[0] === 't' ? v.tekrar[k.slice(2)]?.guncel : k[0] === 'i' ? v.isaretler[k.slice(2)]?.guncel : k[0] === 'a' ? v.acik[k.slice(2)]?.guncel : k[0] === 'o' ? v.okunan[k.slice(2)]?.guncel : ''

export function gonder(): Promise<void> {
  calisan ??= (async () => {
    const u = durum.kullanici
    if (!sunucu || !u) return
    const anlik = durum.veri
    if (!anlik.kirli.length) return ayarla({ esit: 'tamam' })
    if (!navigator.onLine) return ayarla({ esit: 'cevrimdisi' })
    try {
      await sunucu.veriGonder(anlik, anlik.kirli)
      if (durum.kullanici?.id !== u.id) return
      // Gönderim sürerken yeniden değişen kayıt beklemeye devam eder.
      const kirli = durum.veri.kirli.filter(k => !anlik.kirli.includes(k) || guncelBilgi(durum.veri, k) !== guncelBilgi(anlik, k))
      const veri = { ...durum.veri, kirli }
      diske(adres(u), veri)
      ayarla({ veri, esit: kirli.length ? 'bekliyor' : 'tamam' })
      if (kirli.length) planla()
    } catch (e) {
      console.error('Eşitlenemedi', e)
      if (durum.kullanici?.id !== u.id) return
      ayarla({ esit: navigator.onLine ? 'hata' : 'cevrimdisi' })
      planla(20_000)
    }
  })().finally(() => { calisan = null })
  return calisan
}

async function kullaniciDegisti(u: Kullanici | null) {
  if (u?.id === durum.kullanici?.id && durum.hazir) return
  if (!u) { void notHesabi(null); return ayarla({ kullanici: null, veri: diskten(adres(null)), hazir: true, esit: 'yerel' }) }
  // Girişsizken yapılanlar hesaba taşınır.
  const misafir = diskten(adres(null))
  const tasinan: Veri = {
    ...misafir,
    kirli: [...Object.keys(misafir.denemeler).map(k => 'd:' + k), ...Object.keys(misafir.tekrar).map(k => 't:' + k), ...Object.keys(misafir.isaretler).map(k => 'i:' + k), ...Object.keys(misafir.acik).map(k => 'a:' + k), ...Object.keys(misafir.okunan).map(k => 'o:' + k),
      ...misafir.kirli.filter(k => k === 'p' || k.startsWith('b:'))],
  }
  const veri = birlestir(diskten(adres(u)), tasinan)
  diske(adres(u), veri)
  localStorage.removeItem(adres(null))
  ayarla({ kullanici: u, veri, hazir: true, esit: 'bekliyor' })
  notHesabi(u.id).catch(e => console.error('Notlar hesaba aktarılamadı', e))
  await sunucuyuBirlestir()
}

async function sunucuyuBirlestir() {
  const u = durum.kullanici
  if (!sunucu || !u) return
  try {
    const uzak = await sunucu.veriAl()
    if (durum.kullanici?.id !== u.id) return
    const veri = birlestir(durum.veri, uzak)
    diske(adres(u), veri)
    ayarla({ veri })
  } catch (e) { console.error('Sunucudan alınamadı', e); ayarla({ esit: navigator.onLine ? 'hata' : 'cevrimdisi' }) }
  await gonder()
}

export function baslat() {
  sunucu?.kullaniciDinle(u => { void kullaniciDegisti(u) })
  window.addEventListener('online', () => { void sunucuyuBirlestir(); notlariEsitle().catch(e => console.error('Notlar eşitlenemedi', e)) })
  window.addEventListener('offline', () => { if (durum.kullanici) ayarla({ esit: 'cevrimdisi' }) })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void gonder() })
  // Başka sekmede yapılan değişikliği al.
  window.addEventListener('storage', e => { if (e.key === adres(durum.kullanici) && e.newValue) ayarla({ veri: diskten(e.key) }) })
}

export async function cikisYap(): Promise<void> {
  if (!sunucu) return
  await gonder(); await notlariEsitle().catch(() => {})
  const u = durum.kullanici
  const temiz = !durum.veri.kirli.length
  await sunucu.cikisYap()
  if (u) await yerelNotlariKaldir(u.id)
  if (u && temiz) localStorage.removeItem(adres(u)) // ortak bilgisayarda iz kalmasın; gönderilmemiş kayıt varsa korunur
}
export async function hesabiSil() {
  if (!sunucu || !durum.kullanici) return
  const a = adres(durum.kullanici), id = durum.kullanici.id
  await sunucu.hesabiSil()
  clearTimeout(zamanlayici)
  await sunucu.cikisYap()
  localStorage.removeItem(a)
  await yerelNotlariKaldir(id, true)
}

// --- Denemeler ---
const simdi = () => new Date().toISOString()

export function denemeBaslat(p: { sorular: Soru[]; tur: DenemeTuru; baslik: string; mod: Mod; testId?: string; sinirMs?: number }): string {
  const id = crypto.randomUUID()
  const d: Deneme = {
    id, testId: p.testId ?? null, tur: p.tur, baslik: p.baslik, mod: p.mod, baslangic: simdi(), bitis: null, puan: null,
    sira: karistir(p.sorular).map(s => ({ soru: s.id, siklar: s.sabitSik ? s.siklar.map(x => x.id) : karistir(s.siklar.map(x => x.id)) })),
    konum: 0, gecenMs: 0, sinirMs: p.sinirMs ?? null, terim: terimTercihi(), cevaplar: {}, guncel: simdi(),
  }
  degistir(v => ({ denemeler: { ...v.denemeler, [id]: d } }), ['d:' + id])
  return id
}

function denemeYaz(id: string, f: (d: Deneme) => Deneme, tekrarlar: { soru: string; dogru: boolean }[] = []) {
  const eski = durum.veri.denemeler[id]
  if (!eski || eski.bitis) return
  const kirli = ['d:' + id]
  degistir(v => {
    const tekrar = { ...v.tekrar }
    for (const t of tekrarlar) {
      const y = tekrarGuncelle(tekrar[t.soru], t.dogru)
      if (y) { tekrar[t.soru] = y; kirli.push('t:' + t.soru) }
    }
    return { tekrar, denemeler: { ...v.denemeler, [id]: { ...f(eski), guncel: simdi() } } }
  }, kirli)
}

/** Çalışma modunda ilk cevap kesindir; sınav modunda bitirene kadar değişebilir (null: boş bırak). */
export function cevapla(id: string, soru: Soru, secilen: string | null, sureMs: number, gecenMs: number) {
  const d = durum.veri.denemeler[id]
  if (!d || (d.mod === 'calisma' && d.cevaplar[soru.id])) return
  const dogru = secilen === soru.dogru
  const c: Cevap = { surum: soru.surum, secilen, dogru, sureMs: (d.cevaplar[soru.id]?.sureMs ?? 0) + sureMs, zaman: simdi() }
  denemeYaz(id, x => ({ ...x, gecenMs, cevaplar: { ...x.cevaplar, [soru.id]: c } }), d.mod === 'calisma' ? [{ soru: soru.id, dogru }] : [])
}
export const konumYaz = (id: string, konum: number, gecenMs: number) => denemeYaz(id, d => ({ ...d, konum, gecenMs }))

/** false: hiç soru cevaplanmadığı için kayıt tutulmadı. */
export function bitir(id: string, sorular: Map<string, Soru>, gecenMs: number): boolean {
  const d = durum.veri.denemeler[id]
  if (!d || d.bitis) return true
  if (d.mod === 'calisma' && !Object.keys(d.cevaplar).length) {
    degistir(v => { const { [id]: _, ...denemeler } = v.denemeler; return { denemeler } }, ['x:' + id])
    return false
  }
  const z = simdi()
  const cevaplar = { ...d.cevaplar }
  const tekrarlar: { soru: string; dogru: boolean }[] = []
  let dogru = 0, toplam = 0
  for (const { soru } of d.sira) {
    const s = sorular.get(soru)
    if (!s) continue // yayından kalkmış
    toplam++
    const yeni = !cevaplar[soru]
    if (yeni) cevaplar[soru] = { surum: s.surum, secilen: null, dogru: false, sureMs: 0, zaman: z }
    if (cevaplar[soru].dogru) dogru++
    if (yeni || d.mod === 'sinav') tekrarlar.push({ soru, dogru: cevaplar[soru].dogru })
  }
  denemeYaz(id, x => ({ ...x, cevaplar, gecenMs, bitis: z, puan: toplam ? Math.round((dogru / toplam) * 10000) / 100 : 0 }), tekrarlar)
  return true
}

// --- Açık uçlu cevaplar ---
export const acikCevaplari = (v: Veri, soruId: string) => Object.values(v.acik).filter(a => a.soruId === soruId).sort((a, b) => Date.parse(b.olusturuldu) - Date.parse(a.olusturuldu))

/** Taslak yazı. id yoksa yeni cevap açar. Örnek cevap açıldıysa yazı artık değişmez. */
export function acikYaz(id: string | null, soru: AcikSoru, metin: string, sureMs: number): string {
  const eski = id ? durum.veri.acik[id] : undefined
  if (eski?.acildi) return eski.id
  const y: AcikCevap = eski ? { ...eski, metin, sureMs, surum: soru.surum, guncel: simdi() }
    : { id: crypto.randomUUID(), soruId: soru.id, surum: soru.surum, metin, acildi: null, puanlar: {}, puan: null, sureMs, terim: terimTercihi(), olusturuldu: simdi(), guncel: simdi() }
  degistir(v => ({ acik: { ...v.acik, [y.id]: y } }), ['a:' + y.id])
  return y.id
}
function acikDegis(id: string, p: Partial<AcikCevap>) {
  if (durum.veri.acik[id]) degistir(v => ({ acik: { ...v.acik, [id]: { ...v.acik[id], ...p, guncel: simdi() } } }), ['a:' + id])
}
export const ornekAc = (id: string) => { if (!durum.veri.acik[id]?.acildi) acikDegis(id, { acildi: simdi() }) }
export function olcutPuanla(id: string, soru: AcikSoru, olcut: string, puan: number) {
  const c = durum.veri.acik[id]
  if (!c?.acildi) return
  const puanlar = { ...c.puanlar, [olcut]: puan }
  const tamam = soru.olcutler.every(o => puanlar[o.id] !== undefined)
  acikDegis(id, { puanlar, puan: tamam ? soru.olcutler.reduce((n, o) => n + puanlar[o.id], 0) : null })
}

// --- Konu okuma takibi ---
export const bolumOkundu = (v: Veri, konu: string, bolum: string) => !!v.okunan[`${konu}/${bolum}`]?.okundu
export function okunduYaz(konu: string, bolum: string, okundu: boolean) {
  const k = `${konu}/${bolum}`
  degistir(v => ({ okunan: { ...v.okunan, [k]: { okundu, guncel: simdi() } } }), ['o:' + k])
}

export function isaretle(soru: string, p: { silindi?: boolean; not?: string }) {
  degistir(v => ({ isaretler: { ...v.isaretler, [soru]: { ...(v.isaretler[soru] ?? { not: '', silindi: false }), ...p, guncel: simdi() } } }), ['i:' + soru])
}
export function hataBildir(s: { id: string; surum: number }, aciklama: string) {
  const id = crypto.randomUUID()
  degistir(v => ({ bildirimler: { ...v.bildirimler, [id]: { id, soruId: s.id, surum: s.surum, aciklama, zaman: simdi() } } }), ['b:' + id])
}
export function profilYaz(p: Partial<Omit<Profil, 'guncel'>>) {
  degistir(v => ({ profil: { ...v.profil, ...p, guncel: simdi() } }), ['p'])
}
// --- Yedek: ilerleme, notlar ve görseller tek dosyada ---
const YEDEK = 'yeterlilik-yedek'
export async function verimiIndir() {
  const { kirli: _, ...v } = durum.veri
  const y = { tur: YEDEK, surum: 1, tarih: simdi(), eposta: durum.kullanici?.email ?? null, ...v, ...(await notlariDisa(durum.kullanici?.id ?? MISAFIR)) }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(y)], { type: 'application/json' }))
  a.download = `yeterlilik-verilerim-${simdi().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
/** Yedeği var olanın üstüne ekler: hiçbir kayıt silinmez, aynı kayıtta yeni olan kalır. */
export async function yedekYukle(dosya: Blob): Promise<{ test: number; not: number }> {
  let y: Partial<Veri & NotYedegi> & { tur?: string }
  try { y = JSON.parse(await dosya.text()) } catch { throw new Error('Bu dosya okunamadı. "Verilerimi indir" ile aldığın dosyayı seç.') }
  if (!y || typeof y !== 'object' || (y.tur !== YEDEK && !(y.denemeler && y.tekrar))) throw new Error('Bu dosya bir Yeterlilik yedeği değil.')
  const nesne = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x)
  const al = <T,>(x: unknown, uygun: (k: any) => boolean) => Object.fromEntries(Object.entries(nesne(x) ? x : {}).filter(([, k]) => nesne(k) && uygun(k))) as Record<string, T>
  const metin = (x: unknown) => typeof x === 'string', tarihli = (k: any) => !Number.isNaN(Date.parse(k.guncel))
  const gelen: Veri = {
    ...bosVeri(),
    denemeler: al(y.denemeler, k => tarihli(k) && metin(k.id) && metin(k.baslik) && (k.mod === 'calisma' || k.mod === 'sinav') && nesne(k.cevaplar) && Array.isArray(k.sira) && k.sira.every((s: any) => metin(s?.soru) && Array.isArray(s.siklar))),
    tekrar: al(y.tekrar, k => tarihli(k) && metin(k.sonraki) && [1, 3, 7, 16, 35].includes(k.aralik)),
    isaretler: al(y.isaretler, k => tarihli(k) && metin(k.not)),
    acik: al(y.acik, k => tarihli(k) && metin(k.id) && metin(k.soruId) && metin(k.metin) && nesne(k.puanlar)),
    okunan: al(y.okunan, k => tarihli(k) && typeof k.okundu === 'boolean'),
    bildirimler: al(y.bildirimler, k => metin(k.id) && metin(k.soruId) && metin(k.aciklama)),
  }
  const silinen = new Set(durum.veri.kirli.filter(k => k.startsWith('x:')).map(k => k.slice(2)))
  for (const id of Object.keys(gelen.denemeler)) if (silinen.has(id)) delete gelen.denemeler[id]
  const yeniTest = Object.values(gelen.denemeler).filter(d => !durum.veri.denemeler[d.id]).length
  const not = await notlariIce(durum.kullanici?.id ?? MISAFIR, y)
  degistir(v => { const { kirli: _, ...b } = birlestir(v, gelen); return b }, [
    ...Object.keys(gelen.denemeler).map(k => 'd:' + k), ...Object.keys(gelen.tekrar).map(k => 't:' + k), ...Object.keys(gelen.isaretler).map(k => 'i:' + k),
    ...Object.keys(gelen.acik).map(k => 'a:' + k), ...Object.keys(gelen.bildirimler).map(k => 'b:' + k), ...Object.keys(gelen.okunan).map(k => 'o:' + k)])
  return { test: yeniTest, not }
}
export const devamEdilecekler = (v: Veri) => Object.values(v.denemeler).filter(d => !d.bitis).sort((a, b) => Date.parse(b.guncel) - Date.parse(a.guncel))
