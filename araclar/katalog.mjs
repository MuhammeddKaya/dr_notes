import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
/** katalog.json; kisisel ise ders klasöründeki <kaynak>/kaynak.json ile tanımlı, git'e ve yayına girmeyen kaynaklar da eklenir. */
export function katalogOku(kok, kisisel) {
  const k = JSON.parse(readFileSync(join(kok, 'katalog.json'), 'utf8'))
  if (kisisel) for (const a of k.alanlar) for (const d of a.dersler) for (const ad of existsSync(join(kok, a.id, d.id)) ? readdirSync(join(kok, a.id, d.id)).sort() : []) {
    const y = join(kok, a.id, d.id, ad, 'kaynak.json')
    if (existsSync(y)) d.kaynaklar.push({ ...JSON.parse(readFileSync(y, 'utf8')), disKaynak: true })
  }
  return k
}
