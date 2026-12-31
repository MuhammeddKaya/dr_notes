import { useSyncExternalStore } from 'react'
import type { Terim } from './tipler'

/* Terim sözlüğü: metinde terimleri Türkçe ekleriyle birlikte bulur. */
const V = 'aeiuüoö'
// ı/i ayrımı eşleştirmede gözetilmez; boy değişmez, böylece konumlar özgün metinle aynı kalır.
const katla = (s: string) => s.replace(/[Iİı]/g, 'i').toLowerCase().replace(/[’`]/g, "'")
const EK = `(?:l[ae]r|n?[iuü]n|n?[dt][ae]n?|[yns]?[iuü]|[yn]?[ae]|y?l[ae]|[dt][iuü]r|c[ae]|l[iuü]k?|s[iuü]z|ki|y?ken)`
const EKLER = `(?:'\\p{L}+|${EK}{0,4})`
const kisaltma = (s: string) => /^[A-Z_]+$/.test(s)

function bicimDeseni(b: string): string {
  const k = katla(b).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+').replace(/-/g, '[-\\s]')
  if (kisaltma(b)) return `${k}(?:'\\p{L}+)?`
  let m = k.match(new RegExp(`^(.*[${V}])s[iuü]$`)) // süresi → süresi, süreleri
  if (m) return `${m[1]}(?:s[iuü]|l[ae]r[iuü])${EKLER}`
  m = k.match(new RegExp(`^(.*\\\\s.*[^${V}ğ])[iuü]$`)) // zaman dilimi → zaman dilimleri
  if (m) return `${m[1]}(?:[iuü]|l[ae]r[iuü])${EKLER}`
  if (k.endsWith('k')) return `${k.slice(0, -1)}(?:k|ğ(?=[${V}]))${EKLER}` // kuyruk → kuyruğu
  return k + EKLER
}

let sozluk = new Map<string, Terim>(), desen: RegExp | null = null, sahipler: { id: string; bicim: string }[] = []
export function terimleriKur(liste: Terim[]) {
  sozluk = new Map(liste.map(t => [t.id, t]))
  // Aynı yazım iki sözlükte varsa (ör. "stack") sonradan gelen dersin terimi geçerlidir.
  sahipler = [...new Map(liste.flatMap(t => [t.tr, t.en, ...t.esYazimlar].map(bicim => [katla(bicim), { id: t.id, bicim }] as const))).values()].sort((a, b) => b.bicim.length - a.bicim.length)
  try { desen = liste.length ? new RegExp(`(?<![\\p{L}\\p{N}_'])(?:${sahipler.map(s => `(${bicimDeseni(s.bicim)})`).join('|')})(?![\\p{L}\\p{N}_])`, 'gu') : null }
  catch { desen = null } // çok eski tarayıcı: site terimsiz çalışır
}
export const terim = (id: string) => sozluk.get(id)
export const terimVar = () => desen !== null

export type Bulunan = { id: string; bas: number; son: number }
export function terimBul(metin: string): Bulunan[] {
  if (!desen) return []
  const s: Bulunan[] = []
  for (const m of katla(metin).matchAll(desen)) {
    const n = sahipler[m.findIndex((g, i) => i > 0 && g !== undefined) - 1]
    if (kisaltma(n.bicim) && !metin.startsWith(n.bicim, m.index)) continue
    s.push({ id: n.id, bas: m.index, son: m.index + m[0].length })
  }
  return s
}

/** Markdown'da işaretlenmeyecek yerler: kod, formül, bağlantı adresi. */
const sade = (m: string) => m.replace(/```[\s\S]*?```|`[^`]*`|\$\$[\s\S]*?\$\$|\$[^$\n]*\$|\]\([^)]*\)/g, '\u0000').replace(/\*/g, '\u0000')
/** Bir bölümün metinlerinde her terimi yalnızca ilk geçtiği metne verir. */
export function terimDagit(metinler: string[]): Map<string, string[]> {
  const gorulen = new Set<string>(), sonuc = new Map<string, string[]>()
  for (const m of metinler) {
    if (sonuc.has(m)) continue
    const yeni = [...new Set(terimBul(sade(m)).map(b => b.id))].filter(id => !gorulen.has(id))
    yeni.forEach(id => gorulen.add(id))
    sonuc.set(m, yeni)
  }
  return sonuc
}

/** Metni parçalara böler; kalan kümesindeki her terim bir kez işaretlenir ve kümeden çıkar. kalan yoksa bütün terimler aday. */
export function parcala(metin: string, izin: (id: string) => boolean): (string | { id: string; metin: string })[] {
  const s: (string | { id: string; metin: string })[] = []
  let i = 0
  for (const b of terimBul(metin)) {
    if (!izin(b.id)) continue
    if (b.bas > i) s.push(metin.slice(i, b.bas))
    s.push({ id: b.id, metin: metin.slice(b.bas, b.son) })
    i = b.son
  }
  if (i < metin.length) s.push(metin.slice(i))
  return s
}
export function birKez(): (id: string) => boolean { const g = new Set<string>(); return id => !g.has(id) && !!g.add(id) }

// Sorularda terimler açık mı: son seçim hatırlanır, ilk değer kapalıdır.
const ANAHTAR = 'yeterlilik:terim', dinleyen = new Set<() => void>()
let tercih = false
try { tercih = localStorage.getItem(ANAHTAR) === '1' } catch { /* gizli pencere */ }
export const terimTercihi = () => tercih && terimVar()
export function terimTercihiYaz(a: boolean) { tercih = a; try { localStorage.setItem(ANAHTAR, a ? '1' : '0') } catch { /* gizli pencere */ } dinleyen.forEach(f => f()) }
export const useTerimTercihi = () => useSyncExternalStore(f => { dinleyen.add(f); return () => { dinleyen.delete(f) } }, terimTercihi)
