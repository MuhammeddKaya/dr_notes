// icerik/ klasöründeki içeriği siteye kopyalar.
// Kullanım: node araclar/icerik-derle.mjs [--taslak] [--kisisel] [hedef klasör, varsayılan site/public/icerik]
// --taslak: "inceleme" durumundakiler de alınır (yalnızca yerel önizleme).
// --kisisel: git'e ve yayına girmeyen dış kaynak testleri de alınır.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { katalogOku } from './katalog.mjs'
const kok = join(dirname(fileURLToPath(import.meta.url)), '..')
const taslak = process.argv.includes('--taslak')
const hedef = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? join(kok, 'site/public/icerik'))
if (!hedef.startsWith(join(kok, 'site') + '/') || !hedef.endsWith('/icerik')) throw new Error('Hedef site/ içinde icerik adlı bir klasör olmalı: ' + hedef)
const oku = y => JSON.parse(readFileSync(join(kok, 'icerik', y), 'utf8'))
const gorunur = d => d === 'yayinda' || (taslak && d === 'inceleme')
const katalog = katalogOku(join(kok, 'icerik'), process.argv.includes('--kisisel'))
// Klasör silinip yeniden kurulmaz: açık önizleme sunucusu dosyaları kaybeder. Değişen yazılır, artan kaldırılır.
const yazilan = new Set()
for (const k of ['testler', 'konular', 'acik']) mkdirSync(join(hedef, k), { recursive: true })
const yaz = (yol, veri) => {
  const y = join(hedef, yol), s = JSON.stringify(veri)
  yazilan.add(yol)
  if (!existsSync(y) || readFileSync(y, 'utf8') !== s) writeFileSync(y, s)
}
const say = { soru: 0, konu: 0, acik: 0 }

for (const alan of katalog.alanlar) for (const ders of alan.dersler) for (const kaynak of ders.kaynaklar) for (const unite of kaynak.uniteler) {
  const beklenen = [alan.id, ders.id, kaynak.id, unite.id].join('/')
  const al = yol => {
    const t = oku(yol)
    if ([t.alan, t.ders, t.kaynak, t.unite].join('/') !== beklenen) throw new Error(`${yol}: katalogdaki yeriyle uyuşmuyor (${beklenen})`)
    return t
  }
  // SVG dosyası içeriğin içine alınır; böylece sitenin temasıyla renklenir.
  const gomulu = (yol, x) => x.gorsel ? { ...x, gorsel: { alt: x.gorsel.alt, svg: readFileSync(join(kok, 'icerik', dirname(yol), x.gorsel.dosya), 'utf8') } } : x

  unite.testler = (unite.testler ?? []).map(yol => {
    const t = al(yol), sorular = t.sorular.filter(s => gorunur(s.durum)).map(s => gomulu(yol, s))
    say.soru += sorular.length
    yaz(`testler/${t.id}.json`, { ...t, sorular })
    return { id: t.id, baslik: t.baslik, sorular: sorular.map(s => ({ id: s.id, surum: s.surum, konu: s.mufredatKonusu })) }
  }).filter(t => t.sorular.length)

  const konuYol = unite.konu; delete unite.konu
  if (konuYol) {
    const t = al(konuYol)
    if (gorunur(t.durum)) {
      say.konu++
      yaz(`konular/${t.id}.json`, { ...t, bolumler: t.bolumler.map(b => ({ ...b, bloklar: b.bloklar.map(x => gomulu(konuYol, x)) })) })
      unite.konu = { id: t.id, bolumler: t.bolumler.map(b => b.id) }
    }
  }
  const acikYol = unite.acikUclu; delete unite.acikUclu
  if (acikYol) {
    const t = al(acikYol), sorular = t.sorular.filter(s => gorunur(s.durum)).map(s => ({ ...gomulu(acikYol, s), ornekCevap: s.ornekCevap.map(x => gomulu(acikYol, x)) }))
    if (sorular.length) {
      say.acik += sorular.length
      yaz(`acik/${t.id}.json`, { ...t, sorular })
      unite.acikUclu = { id: t.id, sorular: sorular.map(s => ({ id: s.id, surum: s.surum, konu: s.mufredatKonusu, puan: s.puan })) }
    }
  }
}
// İçeriği olmayan başlıklar menüde boş görünmesin.
for (const alan of katalog.alanlar) {
  for (const ders of alan.dersler) {
    for (const k of ders.kaynaklar) k.uniteler = k.uniteler.filter(u => u.testler.length || u.konu || u.acikUclu)
    ders.kaynaklar = ders.kaynaklar.filter(k => k.uniteler.length)
  }
  alan.dersler = alan.dersler.filter(d => d.kaynaklar.length)
}
katalog.alanlar = katalog.alanlar.filter(a => a.dersler.length)
yaz('katalog.json', katalog)
// Terim sözlüğü: konu bağlantısı yalnızca konu anlatımı yayındaysa verilir.
const terimler = []
for (const alan of oku('katalog.json').alanlar) {
  // Dış kaynağın terimleri kendi klasöründedir; yalnızca kişisel derlemede alınır.
  const yollar = [`${alan.id}/terimler.json`, ...(process.argv.includes('--kisisel') ? alan.dersler.map(d => `${alan.id}/${d.id}/dis-kaynak/terimler.json`) : [])]
  for (const t of yollar.filter(y => existsSync(join(kok, 'icerik', y))).flatMap(y => oku(y).terimler)) {
    if (!gorunur(t.durum)) continue
    const { konu: k, durum: _, ...x } = t
    const u = k && katalog.alanlar.find(a => a.id === alan.id)?.dersler.find(d => d.id === k.ders)?.kaynaklar.find(c => c.id === k.kaynak)?.uniteler.find(c => c.id === k.unite)
    terimler.push({ ...x, kaynakYeri: { bolum: t.kaynakYeri.bolum, sayfa: t.kaynakYeri.sayfa, belge: t.kaynakYeri.belge }, ...(u?.konu ? { konu: { yol: `/ders/${alan.id}/${k.ders}/${k.kaynak}/konu/${k.unite}`, bolum: k.bolum, ad: u.ad } } : {}) })
  }
}
yaz('terimler.json', terimler)
for (const f of readdirSync(hedef, { recursive: true })) if (f.endsWith('.json') && !yazilan.has(f)) rmSync(join(hedef, f))
console.log(`İçerik hazır${taslak ? ' (taslaklar dâhil)' : ''}: ${say.soru} test sorusu, ${say.konu} konu, ${say.acik} açık uçlu soru, ${terimler.length} terim`)
