import { useKatalog } from '../Uygulama'
import { useDepo } from '../lib/depo'
import { gun, tumSorular } from '../lib/hesap'
import { TerimAnahtari } from '../parcalar/Terim'
import { tarihYaz, useBaslat, useBaslik } from '../parcalar/ortak'

export function Tekrar() {
  useBaslik('Tekrar')
  const katalog = useKatalog(), { veri } = useDepo(), { baslat, hata } = useBaslat()
  const yayinda = new Set(tumSorular(katalog).map(s => s.id)), bugun = gun()
  const hepsi = Object.entries(veri.tekrar).filter(([id]) => yayinda.has(id))
  const gelen = hepsi.filter(([, t]) => t.sonraki <= bugun).map(([id]) => id)
  const gelecek = [...Map.groupBy(hepsi.filter(([, t]) => t.sonraki > bugun), ([, t]) => t.sonraki)].sort((a, b) => a[0].localeCompare(b[0]))
  const isaretli = Object.entries(veri.isaretler).filter(([id, i]) => !i.silindi && yayinda.has(id)).map(([id]) => id)
  return (
    <>
      <h1>Tekrar</h1>
      <p className="soluk olcu">Yanlış yaptığın veya boş bıraktığın sorular buraya gelir. Günü geldiğinde doğru cevapladıkça 3, 7, 16 ve 35 gün sonra yeniden sorulur.</p>
      {(gelen.length > 0 || isaretli.length > 0) && <TerimAnahtari />}
      {hata}
      <section><h2>Bugün</h2>
        {gelen.length ? <><p>{gelen.length} soru tekrar bekliyor.</p><button className="dugme" onClick={() => baslat({ idler: gelen, tur: 'tekrar', baslik: 'Günün tekrarı', mod: 'calisma' })}>Tekrarı başlat</button></>
          : <p>{hepsi.length ? 'Bugün tekrar edilecek soru yok.' : 'Listende soru yok. Test çözdükçe yanlışların burada birikir.'}</p>}
      </section>
      {gelecek.length > 0 && <section><h2>Sıradaki günler</h2><ul className="liste">{gelecek.map(([g, s]) => <li key={g} className="satir"><span className="satir-ad">{tarihYaz(g + 'T00:00')}</span><small>{s.length} soru</small></li>)}</ul></section>}
      {isaretli.length > 0 && <section><h2>İşaretlediklerin</h2><p>{isaretli.length} soru işaretli.</p><button className="dugme sade" onClick={() => baslat({ idler: isaretli, tur: 'isaretli', baslik: 'İşaretlediklerim', mod: 'calisma' })}>İşaretlileri çöz</button></section>}
    </>
  )
}
