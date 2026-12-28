import type { AcikSoru, Katalog, Konu, Soru, Terim, TestOzeti } from './tipler'

async function getir<T>(yol: string): Promise<T> {
  const y = await fetch(import.meta.env.BASE_URL + yol)
  if (!y.ok) throw new Error(`${yol} yüklenemedi (${y.status})`)
  return y.json() as Promise<T>
}
export const terimleriYukle = () => getir<Terim[]>('icerik/terimler.json').catch(() => [] as Terim[]) // terim olmadan da site çalışır
export const katalogYukle = () => getir<Katalog>('icerik/katalog.json')

const testler = new Map<string, Promise<{ sorular: Soru[] }>>()
function testYukle(id: string) {
  let p = testler.get(id)
  if (!p) {
    p = getir<{ sorular: Soru[] }>(`icerik/testler/${id}.json`)
    p.catch(() => testler.delete(id))
    testler.set(id, p)
  }
  return p
}

export function katalogTestleri(k: Katalog): TestOzeti[] {
  return k.alanlar.flatMap(a => a.dersler.flatMap(d => d.kaynaklar.flatMap(x => x.uniteler.flatMap(u => u.testler))))
}

export const konuYukle = (id: string) => getir<Konu>(`icerik/konular/${id}.json`)
export const acikYukle = (id: string) => getir<{ sorular: AcikSoru[] }>(`icerik/acik/${id}.json`)

/** İstenen soruları, bulundukları test dosyalarından yükler. Yayından kalkan sorular sonuçta yer almaz. */
export async function sorulariYukle(k: Katalog, idler: string[]): Promise<Map<string, Soru>> {
  const istenen = new Set(idler)
  const gerekli = katalogTestleri(k).filter(t => t.sorular.some(s => istenen.has(s.id)))
  const m = new Map<string, Soru>()
  for (const t of await Promise.all(gerekli.map(t => testYukle(t.id)))) for (const s of t.sorular) if (istenen.has(s.id)) m.set(s.id, s)
  return m
}
