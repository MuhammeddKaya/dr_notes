import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import type { Kaynak, SoruOzeti, Unite, Veri } from '../lib/tipler'
import { Bulunamadi, useKatalog } from '../Uygulama'
import { acikCevaplari, bolumOkundu, useDepo } from '../lib/depo'
import { anaKaynaklar, bosDeneme, dersSorulari, hakimiyet, konuGruplari, sonCevaplar } from '../lib/hesap'
import { TerimAnahtari, TerimliAd } from '../parcalar/Terim'
import { Cubuk, Satir, useBaslat, useBaslik } from '../parcalar/ortak'

export function useDers() {
  const p = useParams(), k = useKatalog()
  const alan = k.alanlar.find(a => a.id === p.alan), ders = alan?.dersler.find(d => d.id === p.ders)
  const kaynak = ders?.kaynaklar.find(x => x.id === p.kaynak), unite = kaynak?.uniteler.find(u => u.id === p.unite)
  return { alan, ders, kaynak, unite }
}

export const SEKMELER = [
  { id: 'konu', ad: 'Konu', var: (u: Unite) => !!u.konu },
  { id: 'test', ad: 'Test', var: (u: Unite) => u.testler.length > 0 },
  { id: 'acik-uclu', ad: 'Açık uçlu', var: (u: Unite) => !!u.acikUclu },
]
export const uniteNo = (u: Unite) => `Ünite ${Number(u.id.replace(/\D/g, ''))}`
const okunanSayisi = (v: Veri, u: Unite) => u.konu?.bolumler.filter(b => bolumOkundu(v, u.konu!.id, b)).length ?? 0
const kaynakSorulari = (k: Kaynak) => k.uniteler.flatMap(u => u.testler.flatMap(t => t.sorular))

export function Iz({ unite: son }: { unite?: boolean }) {
  const { alan, ders, kaynak } = useDers(), { pathname } = useLocation()
  if (!alan || !ders) return null
  const d = `/ders/${alan.id}/${ders.id}`, sekme = SEKMELER.find(s => pathname.startsWith(`${d}/${kaynak?.id}/${s.id}`))
  return <nav className="iz" aria-label="Konum"><Link to="/">{alan.ad}</Link>{kaynak && <Link to={d}>{ders.ad}</Link>}{kaynak && son && sekme && <Link to={`${d}/${kaynak.id}/${sekme.id}`}>{sekme.ad}</Link>}</nav>
}

export function DersSayfasi() {
  const { alan, ders } = useDers(), { veri } = useDepo(), { baslat, hata } = useBaslat()
  useBaslik(ders?.ad ?? '')
  if (!alan || !ders) return <Bulunamadi />
  const son = sonCevaplar(veri), hepsi = dersSorulari(ders), h = hakimiyet(hepsi, son)
  return (
    <>
      <Iz />
      <div className="bolum-bas"><h1>{ders.ad}</h1><Cubuk oran={h.oran} etiket="Ders test hâkimiyeti" /></div>
      {hata}
      <div className="iki">
        <section><h2>Kaynaklar</h2>
          <ul className="liste">
            {ders.kaynaklar.map(k => <li key={k.id}><Link className="satir" to={`/ders/${alan.id}/${ders.id}/${k.id}`}>
              <span className="satir-ad">{k.ad}<small>{[k.yazar, `${k.uniteler.length} ünite`].filter(Boolean).join('. ')}</small></span>
              <Cubuk oran={hakimiyet(kaynakSorulari(k), son).oran} etiket={`${k.ad} test hâkimiyeti`} />
            </Link></li>)}
          </ul>
        </section>
        {hepsi.length > 0 && <KonuListesi basla={(konu, s) => void baslat({ idler: s.map(x => x.id), tur: 'konu', baslik: konu, mod: 'calisma' })} />}
      </div>
    </>
  )
}

/** Müfredat konuları: öğrenme sırasıyla ünite ünite ya da alfabetik. */
function KonuListesi({ basla }: { basla: (konu: string, s: SoruOzeti[]) => void }) {
  const ders = useDers().ders!, { veri } = useDepo(), [alfabetik, setAlfabetik] = useState(false)
  const son = sonCevaplar(veri), gruplar = konuGruplari(ders), tek = anaKaynaklar(ders).length === 1
  // İlk açılışta yalnızca sıradaki ünite açıktır; sonrasını kullanıcı açıp kapatır.
  const [ilk] = useState(() => (gruplar.find(g => hakimiyet(g.konular.flatMap(k => k.sorular), son).oran < 1) ?? gruplar[0])?.anahtar)
  const satir = (konu: string, s: SoruOzeti[]) => <li key={konu}><Satir ad={konu} sag={<small>{s.length} soru</small>} onClick={() => basla(konu, s)} /></li>
  return (
    <section>
      <h2>Müfredat konusuna göre test çöz</h2>
      <div className="gecis" role="group" aria-label="Sıralama">
        <button aria-pressed={!alfabetik} onClick={() => setAlfabetik(false)}>Üniteye göre</button>
        <button aria-pressed={alfabetik} onClick={() => setAlfabetik(true)}>Alfabetik</button>
      </div>
      <TerimAnahtari />
      {alfabetik
        ? <ul className="liste">{[...Map.groupBy(dersSorulari(ders), s => s.konu)].sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(([k, s]) => satir(k, s))}</ul>
        : <div className="liste gruplar">{gruplar.map(g => (
          <details key={g.anahtar} open={g.anahtar === ilk}>
            <summary><span>{uniteNo(g.unite)}: {g.unite.ad}<small>{!tek && `${g.kaynak.ad}, `}{g.konular.length} konu</small></span></summary>
            <ul>{g.konular.map(k => satir(k.konu, k.sorular))}</ul>
          </details>
        ))}</div>}
    </section>
  )
}

export function KaynakSayfasi() {
  const { alan, ders, kaynak } = useDers(), { sekme } = useParams(), { veri } = useDepo()
  useBaslik(kaynak?.ad ?? '')
  if (!alan || !ders || !kaynak) return <Bulunamadi />
  const acik = SEKMELER.filter(s => kaynak.uniteler.some(s.var)), secili = sekme ? acik.find(s => s.id === sekme) : acik[0]
  if (!secili) return <Bulunamadi />
  const yol = `/ders/${alan.id}/${ders.id}/${kaynak.id}`, son = sonCevaplar(veri)
  const bolum = kaynak.uniteler.reduce((n, u) => n + (u.konu?.bolumler.length ?? 0), 0), okunan = kaynak.uniteler.reduce((n, u) => n + okunanSayisi(veri, u), 0)
  return (
    <>
      <Iz />
      <h1>{kaynak.ad}</h1>{kaynak.yazar && <p className="soluk">{kaynak.yazar}</p>}
      <nav className="sekmeler" aria-label="İçerik türü">{acik.map(s => <Link key={s.id} to={`${yol}/${s.id}`} replace aria-current={s === secili ? 'page' : undefined}>{s.ad}</Link>)}</nav>
      {secili.id === 'konu' && <p className="soluk okuma-ozet">{bolum} bölümden {okunan} tanesini okudun.</p>}
      <ul className="liste">
        {kaynak.uniteler.filter(secili.var).map(u => {
          const s = u.testler.flatMap(t => t.sorular)
          const puanli = u.acikUclu?.sorular.map(q => acikCevaplari(veri, q.id).find(c => c.puan !== null)).filter(c => !!c) ?? []
          return <li key={u.id}><Satir to={`${yol}/${secili.id}/${u.id}`} ad={`${uniteNo(u)}: ${u.ad}`}
            alt={secili.id === 'test' ? `${u.testler.length} test, ${s.length} soru` : secili.id === 'konu' ? `${u.konu!.bolumler.length} bölüm, ${okunanSayisi(veri, u)} tanesi okundu` : `${u.acikUclu!.sorular.length} soru, ${puanli.length} tanesini puanladın`}
            sag={secili.id === 'test' ? <Cubuk oran={hakimiyet(s, son).oran} etiket={`${u.ad} test hâkimiyeti`} /> : secili.id === 'konu' && <Cubuk oran={okunanSayisi(veri, u) / u.konu!.bolumler.length} etiket={`${u.ad} okuma ilerlemesi`} />} /></li>
        })}
      </ul>
    </>
  )
}

/** Aynı ünitenin diğer içerik türlerine geçiş. */
export function UniteBaglantilari({ haric }: { haric: string }) {
  const { alan, ders, kaynak, unite } = useDers()
  if (!alan || !ders || !kaynak || !unite) return null
  const L = SEKMELER.filter(s => s.id !== haric && s.var(unite))
  const AD: Record<string, string> = { test: 'Bu ünitenin testlerini çöz', konu: 'Konu anlatımını oku', 'acik-uclu': 'Açık uçlu soruları yaz' }
  return L.length ? <nav className="arac-sira unite-bag" aria-label="Bu ünitede">{L.map((s, n) => <Link key={s.id} className={haric === 'konu' && !n ? 'dugme' : 'dugme sade'} to={`/ders/${alan.id}/${ders.id}/${kaynak.id}/${s.id}/${unite.id}`}>{AD[s.id]}</Link>)}</nav> : null
}

export function UniteSayfasi() {
  const { alan, ders, kaynak, unite } = useDers(), { veri } = useDepo(), { baslat, hata } = useBaslat()
  useBaslik(unite?.ad ?? '')
  if (!alan || !ders || !kaynak || !unite?.testler.length) return <Bulunamadi />
  const son = sonCevaplar(veri)
  return (
    <>
      <Iz unite />
      <div className="bolum-bas"><div><h1><TerimliAd metin={unite.ad} /></h1><p className="soluk">{kaynak.ad}</p></div><Cubuk oran={hakimiyet(unite.testler.flatMap(t => t.sorular), son).oran} etiket="Ünite hâkimiyeti" /></div>
      <p className="soluk olcu">Çalışma modunda açıklama her cevaptan sonra gelir. Sınav modunda süre tutulur, açıklamalar sonda gösterilir.</p>
      <TerimAnahtari />
      {hata}
      <ul className="liste">
        {unite.testler.map(t => {
          const d = Object.values(veri.denemeler).filter(x => x.testId === t.id && x.tur === 'test' && !bosDeneme(x))
          const yarim = d.find(x => !x.bitis)
          const enIyi = d.reduce<number | null>((m, x) => x.puan === null ? m : Math.max(m ?? 0, x.puan), null)
          const basla = (mod: 'calisma' | 'sinav') => baslat({ idler: t.sorular.map(s => s.id), tur: 'test', baslik: t.baslik, mod, testId: t.id })
          return (
            <li key={t.id} className="test">
              <div className="satir-ad"><TerimliAd metin={t.baslik} /><small>{t.sorular.length} soru{enIyi !== null && `, en iyi sonuç %${Math.round(enIyi)}`}</small></div>
              <Cubuk oran={hakimiyet(t.sorular, son).oran} etiket={`${t.baslik} hâkimiyeti`} />
              <div className="arac-sira">
                {yarim && <Link className="dugme" to={`/coz/${yarim.id}`}>Devam et</Link>}
                <button className={yarim ? 'dugme sade' : 'dugme'} onClick={() => basla('calisma')}>Çalışma modu</button>
                <button className="dugme sade" onClick={() => basla('sinav')}>Sınav modu</button>
              </div>
            </li>
          )
        })}
      </ul>
      <UniteBaglantilari haric="test" />
    </>
  )
}
