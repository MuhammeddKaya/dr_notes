// Kullanım: önce `npm run dev`, sonra `node testler/tarayici.mjs [ekran görüntüsü klasörü]`
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const U = process.env.ADRES ?? 'http://localhost:5173', kayit = process.argv[2]
const un = process.env.UNITE ?? 'u06', TASLAK_UNITE = [] // onay bekleyen üniteler yayın sürümünde bulunmamalı
const testler = []
for (const t of ['t01', 't02']) { const y = await fetch(`${U}/icerik/testler/blg-isl-silb9-${un}-${t}.json`); const t2 = y.ok && y.headers.get('content-type')?.includes('json') ? await y.json() : null; if (t2?.sorular.length) testler.push(t2) }
const N = testler[0].sorular.length
const yayin = process.env.YAYIN === '1'
// ilk açık uçlu soruda ilk ölçüt "Kısmen", ötekiler "Tam" seçilince beklenen puan
const a1 = JSON.parse(readFileSync(new URL(`../../icerik/bilgisayar/isletim-sistemleri/silberschatz9-slayt/${un}/acik-uclu.json`, import.meta.url), 'utf8')).sorular[0]
const acikPuan = `${String(a1.puan - a1.olcutler[0].puan / 2).replace('.', ',')} / ${a1.puan}`
const soru = Object.fromEntries(testler.flatMap(t => t.sorular).map(s => [s.id, s]))
const b = await chromium.launch({ channel: 'chrome' })
const sorun = []
async function ac(w, h, ek = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'tr-TR', ...ek }), p = await c.newPage()
  p.setDefaultTimeout(8000)
  p.on('console', m => m.type() === 'error' && sorun.push(m.text())); p.on('pageerror', e => sorun.push(String(e)))
  return p
}
const veri = p => p.evaluate(() => JSON.parse(localStorage.getItem('yeterlilik:veri:misafir')))
const unite = `/ders/bilgisayar/isletim-sistemleri/silberschatz9-slayt/test/${un}`, kaynak = '/ders/bilgisayar/isletim-sistemleri/silberschatz9-slayt'
const simdiki = async p => { const d = (await veri(p)).denemeler[new URL(p.url()).pathname.split('/')[2]]; return { d, s: d.sira[d.konum] } }
const tasma = async (p, ad) => { const f = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (f > 0) sorun.push(`${ad}: ${f}px yatay taşma`) }
const menu = async (p, ad) => { if (await p.evaluate(() => { const n = document.querySelector('.ust nav'); return n.scrollWidth > n.clientWidth })) sorun.push(ad + ': menü sığmıyor') }
const kucuk = async (p, ad) => { const k = await p.evaluate(() => [...document.querySelectorAll('main button, main .satir, main input, header a, header button')].filter(e => e.offsetParent && !e.closest('.secenek') && !e.closest('dialog') && !e.matches('.atla')).map(e => [e.textContent.slice(0, 20), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.9 || r.width < 43.9).map(([t, r]) => `${t} ${r.width | 0}x${r.height | 0}`)); if (k.length) sorun.push(`${ad} küçük dokunma alanı: ${k.join('; ')}`) }
const gorselBak = async (p, ad, bekle = true) => { const k = await p.evaluate(() => [...document.querySelectorAll('.sekil')].map(e => { const t = [...e.querySelectorAll('text')], kutu = e.getBoundingClientRect(); return { alt: e.getAttribute('aria-label'), px: Math.min(...t.map(x => x.getBoundingClientRect().height)), disari: t.some(x => { const b = x.getBoundingClientRect(); return b.left < kutu.left - 1 || b.right > kutu.right + 1 || b.bottom > kutu.bottom + 1 }), n: t.length } })); if (!k.length && bekle) sorun.push(ad + ': görsel yok'); k.forEach(x => { if (!x.alt || !x.n || x.px < 15 || x.disari) sorun.push(`${ad} görsel sorunu ${JSON.stringify(x)}`) }) }
const tekSayfa = p => p.evaluate(() => localStorage.setItem('yeterlilik:okuma', 'tek'))
const akislar = {
  async okuma() {
    const p = await ac(1366, 850), konu = U + kaynak + `/konu/${un}`, B = JSON.parse(readFileSync(new URL(`../../icerik/bilgisayar/isletim-sistemleri/silberschatz9-slayt/${un}/konu.json`, import.meta.url), 'utf8')).bolumler, no = Number(un.slice(1))
    const bolum = p.locator('.konu-bolum'), acikId = () => bolum.getAttribute('id')
    await p.goto(konu); await bolum.waitFor(); assert.equal(await bolum.count(), 1); assert.equal(await acikId(), B[0].id)
    assert.deepEqual(await p.locator('.icindekiler li .bolum-no').allInnerTexts(), B.map((_, i) => `${no}.${i + 1}`)); assert.equal(await p.locator('.icindekiler .terim-soru').count(), 0)
    const uzun = await p.evaluate(() => document.documentElement.scrollHeight)
    // Okudum: işaretler, sonrakine geçer, başa kaydırır; yenileyince ve yeniden girince kaldığı yerden açılır.
    await p.click('text=Okudum, sonraki bölüm'); await p.waitForSelector(`#${B[1].id}`); assert.equal(await bolum.count(), 1); assert.equal(await p.locator('.okundu').count(), 1)
    await p.waitForFunction(() => { const y = document.querySelector('.konu-bolum h2').getBoundingClientRect().top; return y >= 0 && y < 200 || scrollY === 0 }); assert.ok(await p.evaluate(() => document.activeElement.tagName === 'H2'))
    await p.reload(); await bolum.waitFor(); assert.equal(await acikId(), B[1].id); await p.goto(U + '/'); await p.goto(konu); await bolum.waitFor(); assert.equal(await acikId(), B[1].id)
    // İçindekiler okundu saymaz, geri tuşu önceki bölüme döner, not yazısı bölüm değişince durur.
    await p.click('text=Yeni not'); await p.waitForSelector('.not-editor'); await p.click('.not-editor'); await p.keyboard.type('bölüm notu')
    await p.click('.icindekiler li a >> nth=3'); await p.waitForSelector(`#${B[3].id}`); assert.equal(await p.locator('.okundu').count(), 1); assert.ok((await p.innerText('.notlarim')).includes('bölüm notu'))
    await p.click('.icindekiler li a >> nth=4'); await p.waitForSelector(`#${B[4].id}`); await p.goBack(); await p.waitForSelector(`#${B[3].id}`)
    await p.click('text=Önceki bölüm'); await p.waitForSelector(`#${B[2].id}`); await p.goto(`${konu}#${B[5].id}`); await p.waitForSelector(`#${B[5].id}`)
    await p.evaluate(() => { location.hash = 'icerik' }); await p.waitForTimeout(150); assert.equal(await acikId(), B[5].id)
    // Son bölüm: bitirme düğmesi ve test bağlantısı
    assert.equal(await p.locator('text=Şimdi kendini dene').count(), 0); await p.click('.icindekiler li a >> nth=-1'); await p.waitForSelector('text=Şimdi kendini dene'); await p.click('text=Okudum, üniteyi bitir'); await p.waitForFunction(() => document.querySelectorAll('.okundu').length === 2)
    // Tek sayfa seçimi hatırlanır; kutu işareti kaldırır.
    await p.click('text=Tek sayfa'); await p.waitForFunction(n => document.querySelectorAll('.konu-bolum').length === n, B.length); assert.ok(await p.evaluate(() => document.documentElement.scrollHeight) > uzun * 2)
    await p.reload(); await bolum.first().waitFor(); assert.equal(await bolum.count(), B.length); await p.locator('.okudum input').last().uncheck(); await p.waitForFunction(() => document.querySelectorAll('.okundu').length === 1)
    // Listede ilerleme, yedekle taşıma
    const oran = `%${Math.round(100 / B.length)}`; await p.goto(U + kaynak); await p.waitForSelector('.okuma-ozet'); assert.match(await p.innerText('.okuma-ozet'), /tanesini okudun/); assert.ok((await p.locator('.satir').filter({ has: p.locator(`a[href$="/konu/${un}"]`) }).innerText()).includes(oran))
    await p.goto(U + '/ayarlar'); const [ind] = await Promise.all([p.waitForEvent('download'), p.click('text=Verilerimi indir')]); const y = await ac(360, 740); await y.goto(U + '/ayarlar'); await y.setInputFiles('main input[type=file]', await ind.path()); await y.waitForSelector('text=Yedek yüklendi'); await y.goto(konu); await y.locator('.konu-bolum').waitFor(); assert.equal(await y.locator('.konu-bolum').getAttribute('id'), B[1].id)
    // Eski sürümden kalan kayıtta okuma alanı yoktur; site yine açılır.
    const e = await ac(1366, 850); await e.goto(U + '/ayarlar'); await e.evaluate(() => localStorage.setItem('yeterlilik:veri:misafir', JSON.stringify({ profil: { ad: '', guncel: '2026-12-28T10:00:00Z' }, denemeler: {}, tekrar: {}, isaretler: {}, bildirimler: {}, acik: {}, kirli: [] }))); await e.goto(konu); await e.locator('.konu-bolum').waitFor()
    // Ders sayfası: üniteye göre / alfabetik
    const kat = await (await fetch(U + '/icerik/katalog.json')).json(), ders = kat.alanlar[0].dersler[0], muf = ders.mufredat
    await p.goto(U + '/ders/bilgisayar/isletim-sistemleri'); await p.waitForSelector('.gruplar'); assert.equal(await p.locator('.gruplar details').count(), ders.kaynaklar[0].uniteler.length); assert.equal(await p.locator('.gruplar details[open]').count(), 1)
    for (const g of await p.locator('.gruplar details').all()) { const s = (await g.locator('.ortu').evaluateAll(x => x.map(o => o.getAttribute('aria-label')))).map(k => muf.indexOf(k)); assert.ok(s.length && s.every((x, i) => x >= 0 && (!i || x > s[i - 1])), String(s)) }
    await p.click('text=Alfabetik'); await p.waitForFunction(() => !document.querySelector('.gruplar')); const a = await p.locator('main section:last-of-type .ortu').evaluateAll(x => x.map(o => o.getAttribute('aria-label'))); assert.deepEqual(a, [...a].sort((x, y) => x.localeCompare(y, 'tr'))); assert.ok(a.length > 50)
    // "?" hiçbir yerde tek başına alt satıra düşmez
    for (const w of [360, 768, 1366]) for (const y of ['/ders/bilgisayar/isletim-sistemleri', kaynak + `/konu/${un}`]) { await p.setViewportSize({ width: w, height: 850 }); await p.goto(U + y); await p.waitForSelector('main h1'); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.bitisik')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).filter(e => { const r = document.createRange(); r.selectNode(e.firstChild); const m = r.getBoundingClientRect(), d = e.querySelector('button')?.getBoundingClientRect(); return d && Math.abs((m.top + m.bottom) / 2 - (d.top + d.bottom) / 2) > 10 }).map(e => e.textContent)), []) }
  },
  async acik() {
    const p = await ac(1366, 850)
    await p.goto(U + kaynak); await p.waitForSelector('main h1')
    if (yayin) for (const t of TASLAK_UNITE) { for (const s of ['test', 'konu', 'acik-uclu']) { await p.goto(`${U}${kaynak}/${s}/${t}`); await p.waitForSelector('text=Bu sayfa bulunamadı') } await p.goto(U + kaynak); await p.waitForSelector('main h1'); assert.equal(await p.locator('text=Taslak').count(), 0) }
    assert.deepEqual(await p.locator('.sekmeler a').allInnerTexts(), ['Konu', 'Test', 'Açık uçlu']); assert.equal(await p.locator('.sekmeler a[aria-current]').innerText(), 'Konu')
    await p.click('.sekmeler >> text=Konu'); await p.click(`main .liste a[href*="${un}"]`); await p.waitForSelector('.konu-bolum'); assert.equal(await p.locator('.katex-error').count(), 0)
    await p.click('.icindekiler li a >> nth=-1'); await p.click('article >> text=Açık uçlu soruları yaz'); await p.click('main .liste a >> nth=0'); await p.fill('.cevap', 'Türkçe cevabım: ığüşöç İ')
    await p.reload(); await p.waitForSelector('.cevap'); assert.equal(await p.inputValue('.cevap'), 'Türkçe cevabım: ığüşöç İ') // hemen yenileme: yazı kaybolmamalı
    assert.equal(await p.locator('text=Kendini puanla').count(), 0)
    await p.click('text=Bitirdim, örnek cevabı aç'); await p.waitForSelector('.olcutler'); assert.equal(await p.locator('.cevap').count(), 0)
    const o = p.locator('.olcutler fieldset'), n = await o.count()
    for (let i = 0; i < n; i++) await o.nth(i).locator('input').nth(i === 0 ? 1 : 2).check()
    assert.ok((await p.innerText('.acik-puan')).includes(acikPuan))
    await p.click('text=Yeniden yaz'); await p.fill('.cevap', 'ikinci'); await p.waitForTimeout(700); await p.reload(); assert.equal(await p.inputValue('.cevap'), 'ikinci')
    await p.waitForSelector('text=Önceki cevapların'); const v = await veri(p); assert.equal(Object.keys(v.acik).length, 2); assert.equal(Object.keys(v.denemeler).length, 0)
    await p.goto(U + '/ilerleme'); await p.waitForSelector('text=Açık uçlu soru puanların'); assert.ok((await p.innerText('main')).includes(acikPuan))
    await p.goto(U + kaynak); await p.waitForSelector('.cubuk-yazi'); assert.equal(await p.innerText('.cubuk-yazi >> nth=0'), '%0')
  },
  async calisma() {
    const p = await ac(1366, 850)
    await p.goto(U + unite); await p.click('button:text("Çalışma modu") >> nth=0'); await p.waitForSelector('.sik')
    for (let n = 0; n < N; n++) {
      const { d, s } = await simdiki(p); assert.equal(d.konum, n)
      const hedef = n < N - 3 ? soru[s.soru].dogru : n < N - 1 ? s.siklar.find(x => x !== soru[s.soru].dogru) : null
      if (hedef) { await p.keyboard.press(String(s.siklar.indexOf(hedef) + 1)); await p.waitForSelector('.aciklama'); assert.equal(await p.locator('.sik.dogru').count(), 1); assert.equal(await p.locator('.sik.yanlis').count(), n < N - 3 ? 0 : 1) }
      if (n === 3) { const once = await p.locator('.soru-metin').innerText(); await p.reload(); await p.waitForSelector('.sik'); assert.equal(await p.locator('.soru-metin').innerText(), once); assert.deepEqual((await simdiki(p)).s, s) }
      if (n < N - 1) await p.keyboard.press('ArrowRight')
    }
    await p.click('text=Sonucu gör'); await p.waitForSelector('dialog[open]'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('.puan')
    assert.match(await p.innerText('.puan'), new RegExp(`%${Math.round((N - 3) / N * 100)}\\s*Başarılı`, 'i')); assert.match(await p.innerText('main'), new RegExp(`${N - 3} doğru, 2 yanlış, 1 boş`))
    const v = await veri(p); assert.equal(Object.keys(v.tekrar).length, 3); assert.ok(Object.values(v.tekrar).every(t => t.aralik === 1))
    await p.click('text=Yalnızca yanlışları tekrar çöz'); await p.waitForSelector('.kutu'); assert.equal(await p.locator('.kutu').count(), 3)
    await p.click('.arac-sira >> text=İşaretle'); await p.fill('.araclar textarea', 'notum'); await p.click('text=Bu soruda hata var'); await p.fill('dialog[open] textarea', 'deneme'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('text=bu cihazda saklandı')
    const w = await veri(p); assert.equal(Object.values(w.isaretler)[0].not, 'notum'); assert.equal(Object.keys(w.bildirimler).length, 1)
    await p.goto(U + '/'); await p.waitForSelector('text=Kaldığın yerden devam et'); await p.goto(U + '/tekrar'); await p.waitForSelector('text=3 soru')
  },
  async sinav() {
    const p = await ac(1366, 850)
    await p.goto(U + unite); await p.click('button:text("Sınav modu") >> nth=0'); await p.waitForSelector('.sik .ortu')
    await p.click('.sik .ortu >> nth=0'); await p.click('.sik .ortu >> nth=1'); assert.equal(await p.locator('.sik.secili').count(), 1); assert.equal(await p.locator('.aciklama').count(), 0)
    await p.click('text=boş bırak'); assert.equal(await p.locator('.sik.secili').count(), 0); assert.equal(Object.keys((await veri(p)).tekrar).length, 0)
    await p.click('.kutu >> nth=4'); await p.waitForSelector('text=Soru 5')
    await p.context().setOffline(true); await p.click('.sik .ortu >> nth=2'); await p.context().setOffline(false); await p.reload(); await p.waitForSelector('.sik.secili')
    await p.click('text=Testi bitir'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('.puan')
  },
  async bos() {
    const p = await ac(1366, 850)
    await p.goto(U + unite); await p.click('button:text("Çalışma modu") >> nth=0'); await p.waitForSelector('.sik .ortu')
    await p.click('text=Testi bitir'); await p.waitForSelector('text=Bu test kaydedilmeyecek'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('.gunluk')
    const v = await veri(p); assert.deepEqual([v.denemeler, v.tekrar], [{}, {}])
    assert.equal(await p.locator('text=/Sınava kalan|Tarih gir|hedef/i').count(), 0)
    // Eskiden kalan boş kayıt listede görünmez, 1 cevaplı kayıt "1 cevap, N boş" diye ayrılır.
    await p.evaluate(([s, dogru]) => {
      const bos = { surum: 1, secilen: null, dogru: false, sureMs: 0, zaman: '2026-12-28T10:00:00Z' }
      const d = (id, baslik, cevaplar) => ({ id, testId: null, tur: 'konu', baslik, mod: 'calisma', baslangic: '2026-12-28T10:00:00Z', bitis: '2026-12-28T10:05:00Z', puan: 0, sira: Object.keys(cevaplar).map(soru => ({ soru, siklar: ['a', 'b', 'c', 'd', 'e'] })), konum: 0, gecenMs: 97000, sinirMs: null, cevaplar, guncel: '2026-12-28T10:05:00Z' })
      const v = JSON.parse(localStorage.getItem('yeterlilik:veri:misafir'))
      v.denemeler = { e: d('e', 'ESKI BOS', { [s[0]]: bos }), z: d('z', 'SIFIR', {}), y: d('y', 'DOLU', { [s[0]]: { ...bos, secilen: dogru, dogru: true }, [s[1]]: bos }) }
      localStorage.setItem('yeterlilik:veri:misafir', JSON.stringify(v))
    }, (() => { const k = testler[0].sorular.map(s => testler[0].sorular.filter(x => x.mufredatKonusu === s.mufredatKonusu)).find(x => x.length > 1); return [[k[0].id, k[1].id], k[0].dogru] })())
    await p.goto(U + '/ilerleme'); await p.waitForSelector('text=DOLU'); const m = await p.innerText('main')
    assert.ok(!m.includes('ESKI BOS') && !m.includes('SIFIR')); assert.match(m, /28 Aralık 2026, süre 1 dk 37 sn/); assert.match(m, /1 cevap, 1 boş/)
    await p.goto(U + '/sonuc/z'); await p.waitForSelector('text=cevapladığın soru yok'); assert.equal(await p.locator('text=Hepsi doğru').count(), 0)
  },
  async terim() {
    const p = await ac(1366, 850), anahtar = p.locator('.anahtar input'), kutu = p.locator('.terim-kutu')
    await p.goto(U + unite); await p.waitForSelector('.test')
    for (const y of [unite, '/deneme', '/ilerleme', '/ders/bilgisayar/isletim-sistemleri', kaynak + `/acik-uclu/${un}`, kaynak + `/acik-uclu/${un}/blg-isl-silb9-${un}-a001`]) { await p.goto(U + y); await anahtar.waitFor(); assert.equal(await anahtar.isChecked(), false) }
    // Kapalı: soru ve şıklar düz, cevaptan sonra yalnızca açıklamalar işaretli.
    await p.goto(U + unite); await p.click('button:text("Çalışma modu") >> nth=0'); await p.waitForSelector('.sik .ortu')
    let aciklamada = 0
    for (let n = 0; n < 4; n++) { assert.equal(await p.locator('main .terim').count(), 0); await p.keyboard.press('1'); await p.waitForSelector('.aciklama'); aciklamada += await p.locator('main .terim').count(); assert.equal(await p.locator('.soru-metin .terim, .sik-metin > .terim').count(), 0); await p.keyboard.press('ArrowRight'); await p.waitForSelector(`text=Soru ${n + 2}`) }
    assert.ok(aciklamada > 0)
    await p.click('text=Testi bitir'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('.puan'); assert.equal(await p.locator('text=terim açıklamaları açıkken').count(), 0); assert.ok(await p.locator('.soru-metin .terim').count() > 0)
    // Açık: seçim hatırlanır, terime dokunmak şıkkı seçmez.
    await p.goto(U + unite); await p.click('.anahtar'); await p.reload(); await anahtar.waitFor(); assert.equal(await anahtar.isChecked(), true)
    await p.click('button:text("Çalışma modu") >> nth=0'); await p.waitForSelector('.sik .ortu')
    const no = await p.evaluate(async N => { for (let n = 0; n < N; n++) { document.querySelectorAll('.kutu')[n].click(); await new Promise(r => setTimeout(r, 60)); if (document.querySelector('.sik .terim')) return n } return -1 }, N)
    assert.ok(no >= 0); const id = (await simdiki(p)).s.soru, cevapVar = async () => !!(await simdiki(p)).d.cevaplar[id]
    const t = p.locator('.sik .terim').first()
    await t.focus(); await p.waitForTimeout(2300); assert.ok(await t.evaluate(e => e === document.activeElement), 'süre işlerken terimin odağı kayboldu')
    await t.click(); await kutu.waitFor(); assert.equal(await cevapVar(), false); assert.ok((await kutu.innerText()).includes('Örnek:'))
    await p.keyboard.press('2'); assert.equal(await cevapVar(), false) // kutu açıkken kısayol şık seçmesin
    await p.keyboard.press('Escape'); await kutu.waitFor({ state: 'hidden' }); assert.ok(await t.evaluate(e => e === document.activeElement))
    await p.keyboard.press('Enter'); await kutu.waitFor(); await p.mouse.click(5, 500); await kutu.waitFor({ state: 'hidden' }); assert.equal(await cevapVar(), false)
    await t.click(); await kutu.waitFor(); await t.click(); await kutu.waitFor({ state: 'hidden' })
    await p.goto(U + '/'); await p.waitForSelector('.devam'); await p.evaluate(() => localStorage.setItem('yeterlilik:terim', '0')); await p.reload(); await p.click('.devam'); await p.waitForSelector('text=terimler açık'); assert.ok(await p.locator('.sik .terim').count() > 0) // yarım test kendi seçimini korur
    await p.locator('.sik').filter({ has: p.locator('.terim') }).first().locator('.harf').click({ force: true }); assert.equal(await cevapVar(), true)
    await p.click('text=Testi bitir'); await p.click('dialog[open] button >> nth=0'); await p.waitForSelector('text=Bu test terim açıklamaları açıkken çözüldü')
    // Listede "?" sayfayı değiştirmez, satır değiştirir.
    await p.goto(U + '/ders/bilgisayar/isletim-sistemleri'); await p.click('.tiklanir .terim-soru:visible >> nth=0'); await kutu.waitFor(); assert.ok(p.url().endsWith('/isletim-sistemleri')); await p.keyboard.press('Escape')
    await p.locator('.tiklanir').first().click(); await p.waitForURL('**/coz/**')
    // Konu: her bölümde terim bir kez; kod ve formülde yok; ekranın içinde açılır.
    await tekSayfa(p); await p.goto(U + kaynak + `/konu/${un}`); await p.waitForSelector('.konu-bolum .terim')
    const k = await p.evaluate(() => ({ kod: document.querySelectorAll('code .terim, pre .terim, .katex .terim').length, bolum: [...document.querySelectorAll('.konu-bolum')].map(b => [...b.querySelectorAll('.terim')].map(x => x.textContent.toLocaleLowerCase('tr'))) }))
    assert.equal(k.kod, 0); for (const b of k.bolum) assert.equal(new Set(b).size, b.length)
    const T = p.locator('.konu-bolum .terim')
    for (let i = 0; i < await T.count(); i += 6) { await T.nth(i).click(); await kutu.waitFor(); const r = await kutu.boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 1366 && r.y >= 0 && r.y + r.height <= 850, JSON.stringify(r)); await p.keyboard.press('Escape'); await kutu.waitFor({ state: 'hidden' }) }
    const tel = await ac(360, 740, { hasTouch: true }); await tel.goto(U); await tekSayfa(tel); await tel.goto(U + kaynak + `/konu/${un}`); await tel.locator('.konu-bolum .terim').first().tap(); await tel.waitForSelector('.terim-kutu:popover-open'); await tel.waitForTimeout(100)
    const r = await tel.locator('.terim-kutu').boundingBox(); assert.ok(Math.abs(r.y + r.height - 740) < 2 && r.width === 360, JSON.stringify(r)); await tel.touchscreen.tap(180, 40); await tel.locator('.terim-kutu').waitFor({ state: 'hidden' })
  },
  async notlar() {
    const p = await ac(1366, 850), konu = U + kaynak + `/konu/${un}`, not = p.locator('.not')
    const png = (p, w, h) => p.evaluate(async ([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#cde'; x.fillRect(0, 0, w, h); x.fillStyle = '#123'; x.font = '40px sans-serif'; x.fillText('ekran', 20, 60); return c.toDataURL('image/png').split(',')[1] }, [w, h])
    const olay = (p, tur, sec, b64) => p.evaluate(([tur, sec, b64]) => { const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'x.png', { type: 'image/png' })); document.querySelector(sec).dispatchEvent(tur === 'paste' ? new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }) : new DragEvent(tur, { dataTransfer: dt, bubbles: true, cancelable: true })) }, [tur, sec, b64])
    await p.goto(konu); await p.click('text=Yeni not'); await p.waitForSelector('.not-editor')
    await p.click('button:text-is("Başlık")'); await p.keyboard.type('Özet ığüşöç'); await p.keyboard.press('Enter')
    await p.keyboard.type("Round-robin'de açlık yok. "); await p.click('button:text-is("Kalın")'); await p.keyboard.type('kalın'); await p.click('button:text-is("Kalın")'); await p.keyboard.press('Enter')
    await p.click('button:text-is("Liste")'); await p.keyboard.type('madde bir'); await p.keyboard.press('Enter'); await p.keyboard.type('madde iki')
    await p.reload(); await not.waitFor() // hemen yenileme: yazı kaybolmamalı
    const h = await p.locator('.not-yazi').innerHTML(); assert.match(h, /<h3>Özet ığüşöç<\/h3>/); assert.match(h, /<(b|strong)>kalın/); assert.match(h, /<li>madde iki/); assert.equal(await p.locator('.not .terim').count(), 2)
    // Yapıştırma: sayfanın başındayken yeni not açar. Büyük görsel küçülür.
    await olay(p, 'paste', 'h1', await png(p, 900, 500)); await p.waitForSelector('.not-gorsel img'); assert.equal(await not.count(), 2)
    await p.setInputFiles('.notlarim input[type=file] >> nth=0', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(await png(p, 300, 200), 'base64') }); await p.waitForFunction(() => document.querySelectorAll('.not-gorsel img').length === 2); assert.equal(await not.count(), 2) // düzenlenen nota eklenir
    await p.click('[aria-label="2. görseli sil"]'); await p.click('dialog[open] button:text-is("Sil")'); await p.waitForFunction(() => document.querySelectorAll('.not-gorsel').length === 1)
    await p.fill('.gorsel-alt input', 'Konvoy etkisi çizimi'); await olay(p, 'drop', '.not:last-of-type', await png(p, 4000, 3000)); await p.waitForFunction(() => document.querySelectorAll('.not-gorsel img').length === 2)
    await p.waitForFunction(() => [...document.querySelectorAll('.not-gorsel img')].every(i => i.naturalWidth)); const boy = await p.evaluate(() => [...document.querySelectorAll('.not-gorsel img')].map(i => i.naturalWidth * i.naturalHeight)); assert.equal(boy[0], 450000); assert.ok(boy[1] <= 5_010_000 && boy[1] > 4_900_000, String(boy))
    await p.setInputFiles('.notlarim input[type=file] >> nth=0', { name: 'bozuk.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.waitForSelector('text=görsel olarak açılamadı')
    await p.click('button:text-is("Bitti")'); await p.click('.not-gorsel >> nth=0'); await p.waitForSelector('dialog.buyuk[open] img'); await p.click('text=Gerçek boyut'); await p.keyboard.press('Escape')
    // Sıra
    const ilk = async () => (await not.first().innerText()).includes('Özet'); assert.ok(await ilk()); await p.click('[aria-label="Notu aşağı taşı"] >> nth=0'); await p.waitForFunction(() => !document.querySelector('.not').innerText.includes('Özet')); await p.reload(); await not.first().waitFor(); assert.equal(await ilk(), false)
    // Yedek: temiz tarayıcıya geri yükle
    await p.goto(U + '/ayarlar'); assert.equal(await p.locator('text=/Sınav tarihi|Günlük soru/').count(), 0)
    const [ind] = await Promise.all([p.waitForEvent('download'), p.click('text=Verilerimi indir')]); const yol = await ind.path()
    const y = await ac(360, 740); await y.goto(U + '/ayarlar'); await y.setInputFiles('main input[type=file]', yol); await y.waitForSelector('text=0 test ve 2 not'); await y.goto(konu); await y.waitForFunction(() => document.querySelectorAll('.not-gorsel img').length === 2); assert.equal(await y.locator('.not').count(), 2); assert.ok((await y.innerText('.notlarim')).includes('Konvoy etkisi çizimi')); await tasma(y, 'notlar 360'); await kucuk(y, 'notlar 360')
    await y.goto(U + '/ayarlar'); await y.setInputFiles('main input[type=file]', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await y.waitForSelector('text=yedeği değil')
    // Silme önce sorar
    await p.goto(konu); await not.first().waitFor(); await p.click('.not >> nth=0 >> button:text-is("Sil")'); await p.click('dialog[open] >> text=Vazgeç'); assert.equal(await not.count(), 2)
    await p.click('.not >> nth=0 >> button:text-is("Sil")'); await p.click('dialog[open] button:text-is("Sil")'); await p.waitForFunction(() => document.querySelectorAll('.not').length === 1); await p.reload(); await not.first().waitFor(); assert.equal(await not.count(), 1)
    await p.goto(U + '/ayarlar'); await p.setInputFiles('main input[type=file]', yol); await p.waitForSelector('text=0 test ve 1 not'); await p.goto(konu); await p.waitForFunction(() => document.querySelectorAll('.not').length === 2) // silinen not yedekten geri gelir
  },
  async sureli() {
    const p = await ac(1366, 850); await p.clock.install()
    await p.goto(U + '/deneme'); await p.click('text=Sınavı başlat'); await p.waitForSelector('.sik .ortu'); const K = (await simdiki(p)).d.sira.length, dk = Math.ceil(K * 1.5); assert.match(await p.innerText('.sure'), new RegExp(`\\b(${dk}|${dk - 1}):`))
    await p.clock.runFor((dk + 1) * 60_000); await p.waitForSelector('.puan'); assert.match(await p.innerText('main'), new RegExp(`${K} boş`))
  },
}
for (const [ad, w, h, dokunma] of [['telefon', 360, 740, 1], ['tablet-dik', 768, 1024, 1], ['tablet-yatay', 1024, 768, 1], ['masaustu', 1440, 900, 0]]) akislar[ad] = async () => {
  const p = await ac(w, h, { hasTouch: !!dokunma, colorScheme: ad === 'tablet-yatay' ? 'dark' : 'light' })
  for (const [n, y] of [['ana', '/'], ['ders', '/ders/bilgisayar/isletim-sistemleri'], ['unite', unite], ['kaynak', kaynak], ...[['konu', kaynak + `/konu/${un}`], ['acik', kaynak + `/acik-uclu/${un}`], ['acik1', kaynak + `/acik-uclu/${un}/blg-isl-silb9-${un}-a001`]], ['tekrar', '/tekrar'], ['deneme', '/deneme'], ['ilerleme', '/ilerleme'], ['ayarlar', '/ayarlar'], ['yok', '/olmayan']]) {
    await p.goto(U + y); await p.waitForSelector('main h1', { state: 'attached' }); await tasma(p, ad + ' ' + n); await menu(p, ad); await kucuk(p, ad + ' ' + n)
    if (kayit && ['ana', 'kaynak', 'konu', 'acik'].includes(n)) await p.screenshot({ path: `${kayit}/${ad}-${n}.png` })
  }
  for (const [k, T] of testler.entries()) {
    await p.goto(U + unite); await p.click(`button:text("Çalışma modu") >> nth=${k}`); await p.waitForSelector('.sik')
    for (let n = 0; n < T.sorular.length; n++) {
      await p.click(`.kutu >> nth=${n}`); const { s } = await simdiki(p)
      await p.click('.sik .ortu >> nth=0'); await p.waitForSelector('.aciklama'); await tasma(p, `${ad} soru ${s.soru}`); assert.ok(T.sorular.some(x => x.id === s.soru)); if (soru[s.soru].gorsel) await gorselBak(p, `${ad} ${s.soru}`)
      if (await p.locator('.katex-error').count()) sorun.push('formül hatası ' + s.soru)
      if (kayit && /s0(1[1239]|2[4]|30|33)$/.test(s.soru)) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${kayit}/${ad}-${s.soru.slice(-4)}.png` }) }
    }
  }
  {
    await tekSayfa(p); await p.goto(U + kaynak + `/konu/${un}`); await p.waitForSelector('.konu-bolum'); await tasma(p, ad + ' konu tek sayfa'); await gorselBak(p, ad + ' konu')
    if (kayit) for (const b of ['karar', 'algoritma', 'ornek', 'kuyruk']) { await p.evaluate(x => document.getElementById(x).scrollIntoView(), b); await p.screenshot({ path: `${kayit}/${ad}-konu-${b}.png` }) }
    await p.goto(U + kaynak + `/acik-uclu/${un}/blg-isl-silb9-${un}-a001`); await p.click('text=Yazmadan örnek cevabı aç'); await p.waitForSelector('.olcutler'); await gorselBak(p, ad + ' açık', un === 'u06'); await tasma(p, ad + ' açık cevap'); await kucuk(p, ad + ' açık cevap')
    if (kayit) await p.screenshot({ path: `${kayit}/${ad}-acik-cevap.png`, fullPage: true })
    await p.goto(U + '/'); await p.click('.devam'); await p.waitForSelector('.sik')
  }
  await kucuk(p, ad + ' coz'); await p.click('text=Testi bitir'); await p.waitForSelector('.puan'); await tasma(p, ad + ' sonuc')
  if (kayit) await p.screenshot({ path: `${kayit}/${ad}-sonuc.png` })
}
const r = await Promise.allSettled(Object.entries(akislar).filter(([ad]) => !process.env.AKIS || process.env.AKIS.split(',').includes(ad)).map(async ([ad, f]) => { try { await f(); console.log('geçti', ad) } catch (e) { console.log('KALDI', ad, String(e.message).slice(0, 600), e.stack?.match(/tarayici\.mjs:\d+:\d+/)?.[0] ?? ''); throw e } }))
await b.close()
;[...new Set(sorun)].forEach(s => console.log('SORUN', s))
process.exit(r.some(x => x.status === 'rejected') || sorun.length ? 1 : 0)
