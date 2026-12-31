// Kullanım: node araclar/dogrula.mjs   (icerik/ altındaki bütün test dosyalarını denetler)
import { katalogOku } from './katalog.mjs'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const kok = join(dirname(fileURLToPath(import.meta.url)), '..', 'icerik')
const hatalar = [], uyarilar = []
const kimlikler = new Set(), metinler = new Map()
const dolu = v => typeof v === 'string' && v.trim() !== ''
const yerVar = x => dolu(x.kaynakYeri?.bolum) || dolu(x.kaynakYeri?.sayfa) || dolu(x.kaynakYeri?.belge)
const sade = s => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim()
const IZINLI = new Set(['svg', 'g', 'defs', 'marker', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan'])
const gorseller = new Set()
function gorsel(g, y, h) {
  if (!g) return
  if (!dolu(g.alt) || g.alt.length < 20) h('görselin alternatif metni eksik')
  const yol = join(dirname(y), g.dosya ?? '')
  if (!dolu(g.dosya) || !existsSync(join(kok, yol))) return h(`görsel yok: ${g.dosya}`)
  gorseller.add(yol)
  const s = readFileSync(join(kok, yol), 'utf8')
  for (const [, ad] of s.matchAll(/<([a-zA-Z][\w:-]*)/g)) if (!IZINLI.has(ad)) h(`${g.dosya}: izinsiz öğe <${ad}>`)
  if (/\s(on\w+|style|href|xlink:href|fill|stroke)=/i.test(s)) h(`${g.dosya}: olay, bağlantı veya sabit renk var; g-... sınıfı kullan`)
  const vb = s.match(/viewBox="0 0 (\d+) \d+"/)
  if (!vb || +vb[1] > 328) h(`${g.dosya}: genişlik en çok 328 birim olmalı`)
  for (const [, b] of s.matchAll(/font-size="([\d.]+)"/g)) if (+b < 16) h(`${g.dosya}: yazı 16 birimden küçük`)
  if ((s.match(/<text/g) ?? []).length !== (s.match(/<text [^>]*font-size=/g) ?? []).length) h(`${g.dosya}: yazı boyutu belirtilmemiş`)
}
const YASAK = /çıkmış soru|gerçek sınav soru|geçen yıl(ki)? sınav/i
let konu = 0, acik = 0, soru = 0, enUzun = 0, disSoru = 0
function kimlik(id, yer) {
  if (!dolu(id)) return hatalar.push(`${yer}: kimlik yok`)
  if (kimlikler.has(id)) hatalar.push(`${yer}: tekrar eden kimlik ${id}`)
  kimlikler.add(id)
}
const dosyalar = readdirSync(kok, { recursive: true })
for (const y of dosyalar.filter(f => /test-\d+\.json$/.test(f))) {
    let t
  try { t = JSON.parse(readFileSync(join(kok, y), 'utf8')) } catch (e) { hatalar.push(`${y}: JSON okunamadı (${e.message})`); continue }
  kimlik(t.id, y)
  for (const a of ['tur', 'baslik', 'alan', 'ders', 'kaynak', 'unite']) if (!dolu(t[a])) hatalar.push(`${y}: "${a}" eksik`)
  if (!Number.isInteger(t.surum)) hatalar.push(`${y}: surum eksik`)
  if (!Array.isArray(t.sorular) || !t.sorular.length) { hatalar.push(`${y}: soru yok`); continue }
  for (const s of t.sorular) {
    soru++
    const h = m => hatalar.push(`${s.id ?? y}: ${m}`)
    kimlik(s.id, y)
    if (!Number.isInteger(s.surum)) h('surum eksik')
    if (!['yayinda', 'inceleme', 'arsiv'].includes(s.durum)) h('geçersiz durum')
    if (s.tip !== 'coktan-secmeli') h('geçersiz tip')
    if (!['kolay', 'orta', 'zor'].includes(s.zorluk)) h('geçersiz zorluk')
    for (const a of ['duzey', 'mufredatKonusu', 'soru', 'aciklama']) if (!dolu(s[a])) h(`"${a}" eksik`)
    // Dış kaynak sorusu özgün biçimini korur: şık sayısı değişebilir, "hepsi" olabilir, tek toplu açıklaması vardır.
    const belge = dolu(s.kaynakYeri?.belge), dis = belge && !s.siklar?.some(x => dolu(x.aciklama)) // şık açıklaması varsa nottan yazılmış özgün sorudur, bütün kurallar uygulanır
    if (!belge && !dolu(s.kaynakYeri?.bolum) && !dolu(s.kaynakYeri?.sayfa)) h('kaynak yeri eksik')
    gorsel(s.gorsel, y, h)
    if (dolu(s.soru)) {
      const m = sade(s.soru)
      if (metinler.has(m)) h(`${metinler.get(m)} ile aynı soru`)
      metinler.set(m, s.id)
    }
    const k = Array.isArray(s.siklar) ? s.siklar : []
    if (dis ? k.length < 2 || k.length > 8 : k.length !== 5) h(dis ? '2-8 şık olmalı' : '5 şık olmalı')
    if (new Set(k.map(x => x.id)).size !== k.length) h('şık kimlikleri tekrar ediyor')
    if (new Set(k.map(x => sade(x.metin ?? ''))).size !== k.length) h('aynı metinli şıklar var')
    for (const x of k) {
      if (!dolu(x.metin)) h(`${x.id} şıkkı boş`)
      if (dis) continue
      if (!dolu(x.aciklama)) h(`${x.id} şıkkının açıklaması yok`)
      if (/^(hepsi|hiçbiri|yukarıdakilerin|[a-e] ve [a-e]\b)/i.test(x.metin ?? '')) h(`${x.id}: yasak şık kalıbı`)
    }
    const d = k.find(x => x.id === s.dogru)
    if (!d) { h('doğru şık geçersiz'); continue }
    if (dis) { disSoru++; continue }
    const diger = k.filter(x => x !== d).map(x => (x.metin ?? '').length)
    const uz = (d.metin ?? '').length
    if (uz > Math.max(...diger)) enUzun++
    if (uz > 20 && uz > 1.3 * diger.reduce((a, b) => a + b, 0) / diger.length) uyarilar.push(`${s.id}: doğru şık belirgin biçimde uzun`)
  }
}
const bloklar = (b, y, h) => {
  if (!Array.isArray(b) || !b.length) return h('blok yok')
  for (const x of b) { if (!dolu(x.metin) && !x.gorsel) h('boş blok'); if (x.ekBilgi && !dolu(x.ekBilgi.kaynak)) h('kaynak dışı ek bilginin kaynağı yok'); gorsel(x.gorsel, y, h) }
}
for (const y of dosyalar.filter(f => /(konu|acik-uclu)\.json$/.test(f))) {
  const t = JSON.parse(readFileSync(join(kok, y), 'utf8'))
  kimlik(t.id, y)
  if (y.endsWith('konu.json')) {
    konu++
    if (!['yayinda', 'inceleme', 'arsiv'].includes(t.durum)) hatalar.push(`${y}: geçersiz durum`)
    if (new Set(t.bolumler.map(b => b.id)).size !== t.bolumler.length) hatalar.push(`${y}: bölüm kimliği tekrar ediyor`)
    for (const b of t.bolumler) {
      const h = m => hatalar.push(`${t.id}#${b.id}: ${m}`)
      if (!dolu(b.id) || !dolu(b.baslik)) h('kimlik veya başlık eksik')
      if (!yerVar(b)) h('kaynak yeri eksik')
      bloklar(b.bloklar, y, h)
    }
  } else for (const s of t.sorular) {
    acik++
    const h = m => hatalar.push(`${s.id ?? y}: ${m}`)
    kimlik(s.id, y)
    if (!Number.isInteger(s.surum) || s.tip !== 'klasik' || !['yayinda', 'inceleme', 'arsiv'].includes(s.durum)) h('surum, tip veya durum geçersiz')
    for (const a of ['duzey', 'mufredatKonusu', 'soru']) if (!dolu(s[a])) h(`"${a}" eksik`)
    if (!(s.sureDk > 0)) h('önerilen süre eksik')
    if (!yerVar(s)) h('kaynak yeri eksik')
    if (!s.olcutler?.length || s.olcutler.some(o => !dolu(o.id) || !dolu(o.metin) || !(o.puan > 0))) h('ölçüt eksik')
    else if (s.olcutler.reduce((n, o) => n + o.puan, 0) !== s.puan) h('ölçüt puanlarının toplamı soru puanına eşit değil')
    if (!(s.devamSorulari?.length >= 2 && s.devamSorulari.length <= 3) || s.devamSorulari.some(d => !dolu(d.soru) || !dolu(d.yon))) h('2-3 devam sorusu ve yönü olmalı')
    gorsel(s.gorsel, y, h); bloklar(s.ornekCevap, y, h)
  }
}
for (const y of dosyalar.filter(f => f.endsWith('.json'))) if (YASAK.test(readFileSync(join(kok, y), 'utf8'))) hatalar.push(`${y}: gerçek sınav sorusu izlenimi veren ifade`)
for (const y of dosyalar.filter(f => f.endsWith('.svg'))) if (!gorseller.has(y)) uyarilar.push(`${y}: kullanılmayan görsel`)
let terimSayisi = 0
const alanAdlari = new Map() // aynı sözlükte bir yazım tek terime aittir; iki sözlükte ortaksa site dış kaynağınkini seçer
for (const y of dosyalar.filter(f => f.endsWith('terimler.json'))) {
  const al = y.split('/')[0], adlar = alanAdlari.get(al) ?? new Map(); alanAdlari.set(al, adlar)
  for (const t of JSON.parse(readFileSync(join(kok, y), 'utf8')).terimler) {
    terimSayisi++
    const h = m => hatalar.push(`terim ${t.id}: ${m}`)
    kimlik('terim:' + t.id, y)
    if (!['yayinda', 'inceleme', 'arsiv'].includes(t.durum)) h('geçersiz durum')
    for (const a of ['tr', 'en', 'aciklama', 'ornek']) if (!dolu(t[a])) h(`"${a}" eksik`)
    if ((t.aciklama?.match(/[.!?](\s|$)/g) ?? []).length > 3) h('açıklama en çok 3 cümle olmalı')
    if (!yerVar(t)) h('kaynak yeri eksik')
    for (const a of new Set([t.tr, t.en, ...(t.esYazimlar ?? [])].map(sade))) { if (adlar.get(a)?.y === y) h(`"${a}" yazımı ${adlar.get(a).id} teriminde de var`); adlar.set(a, { id: t.id, y }) }
    if (t.konu) {
      const k = join(kok, al, t.konu.ders, t.konu.kaynak, t.konu.unite, 'konu.json')
      if (!existsSync(k) || !JSON.parse(readFileSync(k, 'utf8')).bolumler.some(b => b.id === t.konu.bolum)) h(`konu bölümü yok: ${t.konu.bolum}`)
    }
  }
}
// Katalog ile dosyalar birbirini tutmalı.
const listelenen = new Set()
for (const al of katalogOku(kok, true).alanlar) for (const d of al.dersler) for (const ka of d.kaynaklar) for (const u of ka.uniteler) for (const y of [...(u.testler ?? []), u.konu, u.acikUclu]) if (y) listelenen.add(y)
const bulunan = new Set(dosyalar.filter(f => /(test-\d+|konu|acik-uclu)\.json$/.test(f)))
// Derste müfredat sırası verilmişse soru etiketleri o listeden olmalı; yoksa konu, sıralamada sona düşer.
for (const al of katalogOku(kok, true).alanlar) for (const d of al.dersler) if (d.mufredat) for (const ka of d.kaynaklar) for (const u of ka.uniteler) for (const y of [...(u.testler ?? []), u.acikUclu]) if (y && bulunan.has(y))
  for (const s of JSON.parse(readFileSync(join(kok, y), 'utf8')).sorular) if (s.durum !== 'arsiv' && !d.mufredat.includes(s.mufredatKonusu)) hatalar.push(`${s.id}: "${s.mufredatKonusu}" katalogdaki müfredat listesinde yok`)
for (const y of listelenen) if (!bulunan.has(y)) hatalar.push(`katalog: dosya yok ${y}`)
for (const y of bulunan) if (!listelenen.has(y)) hatalar.push(`${y}: katalogda yok`)
if (soru - disSoru >= 10 && enUzun / (soru - disSoru) > 0.35) uyarilar.push(`Doğru şık soruların %${Math.round(100 * enUzun / (soru - disSoru))}'inde en uzun şık`)
uyarilar.forEach(u => console.log('UYARI', u)); hatalar.forEach(h => console.log('HATA ', h))
console.log(`${soru - disSoru} test sorusu${disSoru ? ` (ayrıca ${disSoru} dış kaynak sorusu)` : ''}, ${konu} konu, ${acik} açık uçlu soru, ${gorseller.size} görsel, ${terimSayisi} terim: ${hatalar.length} hata, ${uyarilar.length} uyarı (doğru şıkkın en uzun olduğu soru: ${enUzun})`)
process.exit(hatalar.length ? 1 : 0)
