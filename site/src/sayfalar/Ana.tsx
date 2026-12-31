import { Link } from 'react-router'
import { useKatalog } from '../Uygulama'
import { devamEdilecekler, useDepo } from '../lib/depo'
import { anaKaynaklar, bugunCevaplanan, dersSorulari, gun, hakimiyet, sonCevaplar, tumSorular } from '../lib/hesap'
import { TerimAnahtari } from '../parcalar/Terim'
import { Cubuk, useBaslat, useBaslik } from '../parcalar/ortak'

export function Ana() {
  useBaslik('')
  const katalog = useKatalog(), { veri } = useDepo(), { baslat, hata } = useBaslat()
  const son = sonCevaplar(veri)
  const devam = devamEdilecekler(veri)[0]
  const yayinda = new Set(tumSorular(katalog).map(s => s.id))
  const bugun = gun()
  const tekrar = Object.entries(veri.tekrar).filter(([id, t]) => yayinda.has(id) && t.sonraki <= bugun).map(([id]) => id)
  const cozulen = bugunCevaplanan(veri)
  return (
    <>
      <h1 className="gizli">Dersler</h1>
      <section className="bugun" aria-label="Bugün">
        {devam && (
          <Link className="devam" to={`/coz/${devam.id}`}>
            <span className="devam-ust">Kaldığın yerden devam et</span>
            <span className="devam-ad">{devam.baslik}</span>
            <span>{Object.values(devam.cevaplar).filter(c => c.secilen).length} / {devam.sira.length} soru cevaplandı</span>
          </Link>
        )}
        <dl className="gunluk">
          <div><dt>Bugün çözülen</dt><dd>{cozulen}<small> soru</small></dd></div>
          <div><dt>Bugünkü tekrar</dt><dd>{tekrar.length}<small> soru</small></dd>
            {tekrar.length > 0 && <button className="dugme" onClick={() => baslat({ idler: tekrar, tur: 'tekrar', baslik: 'Günün tekrarı', mod: 'calisma' })}>Tekrarı başlat</button>}</div>
        </dl>
        {tekrar.length > 0 && <TerimAnahtari />}
        {hata}
      </section>
      {katalog.alanlar.map(a => {
        const h = hakimiyet(a.dersler.flatMap(dersSorulari), son)
        return (
          <section key={a.id}>
            <div className="bolum-bas"><h2>{a.ad}</h2><Cubuk oran={h.oran} etiket={`${a.ad} hâkimiyeti`} /></div>
            <ul className="liste">
              {a.dersler.map(d => {
                const s = dersSorulari(d), x = hakimiyet(s, son)
                return (
                  <li key={d.id}><Link to={`/ders/${a.id}/${d.id}`} className="satir">
                    <span className="satir-ad">{d.ad}<small>{anaKaynaklar(d).reduce((n, k) => n + k.uniteler.length, 0)} ünite, {s.length} test sorusu</small></span>
                    <Cubuk oran={x.oran} etiket={`${d.ad} hâkimiyeti`} />
                  </Link></li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
