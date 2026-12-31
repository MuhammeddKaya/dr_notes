import type { Cevap, Deneme, Ders, Katalog, Kaynak, SoruDurumu, SoruOzeti, Unite, Veri } from './tipler'

export const ARALIKLAR = [1, 3, 7, 16, 35]
export const BASARI_ESIGI = 70

/** Yerel saate göre YYYY-AA-GG */
export function gun(t: Date = new Date(), ekle = 0): string {
  const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + ekle)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Yanlış veya boş: soru listeye girer, aralık 1 güne döner.
 * Doğru: yalnızca günü gelmişse aralık bir basamak uzar; aynı gün tekrar çözmek aralığı şişirmez.
 * Hiç yanlış yapılmamış soru listeye girmez (null döner).
 */
export function tekrarGuncelle(onceki: SoruDurumu | undefined, dogru: boolean, simdi: Date = new Date()): SoruDurumu | null {
  const guncel = simdi.toISOString()
  if (!dogru) return { aralik: 1, sonraki: gun(simdi, 1), sonDogru: false, guncel }
  if (!onceki) return null
  if (onceki.sonraki > gun(simdi)) return { ...onceki, sonDogru: true, guncel }
  const aralik = ARALIKLAR[Math.min(ARALIKLAR.indexOf(onceki.aralik) + 1, ARALIKLAR.length - 1)]
  return { aralik, sonraki: gun(simdi, aralik), sonDogru: true, guncel }
}

/** Hiç soru cevaplanmadan biten çalışma testi kaydedilmez; eskiden kaydedilmiş olanlar listelerde ve hesapta görünmez. */
export const bosDeneme = (d: Deneme) => d.bitis !== null && Object.values(d.cevaplar).every(c => c.secilen === null) && (d.mod === 'calisma' || !Object.keys(d.cevaplar).length)
/** Bitmemiş sınavdaki cevaplar değişebilir; sayılmaz. */
export const sayilir = (d: Deneme) => (d.mod === 'calisma' || d.bitis !== null) && !bosDeneme(d)

export function sonCevaplar(veri: Veri): Map<string, Cevap> {
  const m = new Map<string, Cevap>()
  for (const d of Object.values(veri.denemeler)) {
    if (!sayilir(d)) continue
    for (const [id, c] of Object.entries(d.cevaplar)) {
      const o = m.get(id)
      if (!o || Date.parse(c.zaman) > Date.parse(o.zaman)) m.set(id, c)
    }
  }
  return m
}

/** Son cevabı doğru olan soru / toplam yayındaki soru. Eski sürüme verilen cevap sayılmaz. */
export function hakimiyet(sorular: SoruOzeti[], son: Map<string, Cevap>) {
  const dogru = sorular.filter(s => { const c = son.get(s.id); return !!c && c.surum === s.surum && c.dogru }).length
  return { dogru, toplam: sorular.length, oran: sorular.length ? dogru / sorular.length : 0 }
}

export type KonuDurumu = { konu: string; cevap: number; bos: number; dogru: number; oran: number | null }
/** Konu başına bütün cevaplar; boşlar ayrı sayılır. 5'ten az gerçek cevapta oran null: yeterli veri yok. */
export function konuDurumlari(veri: Veri, sorular: SoruOzeti[]): KonuDurumu[] {
  const harita = new Map(sorular.map(s => [s.id, s]))
  const k = new Map<string, { cevap: number; bos: number; dogru: number }>(sorular.map(s => [s.konu, { cevap: 0, bos: 0, dogru: 0 }]))
  for (const d of Object.values(veri.denemeler)) {
    if (!sayilir(d)) continue
    for (const [id, c] of Object.entries(d.cevaplar)) {
      const s = harita.get(id)
      if (!s || s.surum !== c.surum) continue
      const x = k.get(s.konu)!
      if (c.secilen === null) { x.bos++; continue }
      x.cevap++
      if (c.dogru) x.dogru++
    }
  }
  return [...k].map(([konu, x]) => ({ konu, ...x, oran: x.cevap >= 5 ? x.dogru / x.cevap : null }))
    .sort((a, b) => (a.oran ?? 2) - (b.oran ?? 2) || a.konu.localeCompare(b.konu, 'tr'))
}

const kaynakSorulari = (d: Ders, sec: (k: Kaynak) => boolean) => d.kaynaklar.filter(sec).flatMap(k => k.uniteler.flatMap(u => u.testler.flatMap(t => t.sorular)))
/** Ders başarısı, konu listesi ve karma deneme yalnızca özgün sorulardan hesaplanır; dış kaynak ayrı durur. Dersin tek kaynağı dışarıdansa o sayılır. */
export const anaKaynaklar = (d: Ders) => { const a = d.kaynaklar.filter(k => !k.disKaynak); return a.length ? a : d.kaynaklar }
export const dersSorulari = (d: Ders) => { const a = anaKaynaklar(d); return kaynakSorulari(d, k => a.includes(k)) }
export type KonuGrubu = { anahtar: string; kaynak: Kaynak; unite: Unite; konular: { konu: string; sorular: SoruOzeti[] }[] }
/** Müfredat konuları ünite ünite; ünite içinde katalogdaki müfredat sırasıyla. Listede olmayan konu sona kalır. */
export function konuGruplari(d: Ders): KonuGrubu[] {
  const yer = new Map(d.mufredat?.map((k, n) => [k, n])), no = (k: string) => yer.get(k) ?? Infinity
  return anaKaynaklar(d).flatMap(kaynak => kaynak.uniteler.flatMap(unite => {
    const g = new Map<string, SoruOzeti[]>()
    for (const s of unite.testler.flatMap(t => t.sorular)) g.set(s.konu, [...(g.get(s.konu) ?? []), s])
    const konular = [...g].map(([konu, sorular]) => ({ konu, sorular })).sort((a, b) => no(a.konu) === no(b.konu) ? 0 : no(a.konu) - no(b.konu))
    return konular.length ? [{ anahtar: `${kaynak.id}/${unite.id}`, kaynak, unite, konular }] : []
  }))
}
export const tumDersler = (k: Katalog) => k.alanlar.flatMap(a => a.dersler.map(ders => ({ alan: a, ders })))
export const tumSorular = (k: Katalog) => tumDersler(k).flatMap(x => kaynakSorulari(x.ders, () => true)) // tekrar listesi dış kaynakları da kapsar

export function karistir<T>(dizi: readonly T[], rastgele: () => number = Math.random): T[] {
  const a = [...dizi]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rastgele() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Konulardan sırayla birer soru alarak dengeli seçim yapar. */
export function dengeliSec(sorular: SoruOzeti[], adet: number, rastgele: () => number = Math.random): string[] {
  const gruplar = new Map<string, string[]>()
  for (const s of karistir(sorular, rastgele)) gruplar.set(s.konu, [...(gruplar.get(s.konu) ?? []), s.id])
  const sira = karistir([...gruplar.values()], rastgele)
  const sonuc: string[] = []
  while (sonuc.length < Math.min(adet, sorular.length)) for (const g of sira) { const x = g.pop(); if (x && sonuc.length < adet) sonuc.push(x) }
  return sonuc
}

export function bugunCevaplanan(veri: Veri, simdi = new Date()): number {
  const b = gun(simdi)
  return Object.values(veri.denemeler).reduce((n, d) => n + Object.values(d.cevaplar).filter(c => c.secilen !== null && gun(new Date(c.zaman)) === b).length, 0)
}

export function sureYaz(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), sa = Math.floor(s / 3600)
  const dk = String(Math.floor((s % 3600) / 60)).padStart(sa ? 2 : 1, '0')
  return `${sa ? sa + ':' : ''}${dk}:${String(s % 60).padStart(2, '0')}`
}

/** Okunan süre: "1 dk 37 sn" */
export function sureMetni(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), p = [[Math.floor(s / 3600), 'sa'], [Math.floor((s % 3600) / 60), 'dk'], [s % 60, 'sn']] as const
  return p.filter(([n]) => n > 0).map(([n, b]) => `${n} ${b}`).join(' ') || '0 sn'
}
