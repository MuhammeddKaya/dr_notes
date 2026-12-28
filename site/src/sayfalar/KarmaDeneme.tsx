import { useState } from 'react'
import { useKatalog } from '../Uygulama'
import { dengeliSec, dersSorulari, tumDersler } from '../lib/hesap'
import { TerimAnahtari } from '../parcalar/Terim'
import { useBaslat, useBaslik } from '../parcalar/ortak'

const DK = 1.5 // soru başına dakika
export function KarmaDeneme() {
  useBaslik('Deneme sınavı')
  const dersler = tumDersler(useKatalog()), { baslat, hata } = useBaslat()
  const [secili, setSecili] = useState(() => new Set(dersler.map(d => d.alan.id + '/' + d.ders.id)))
  const [adet, setAdet] = useState(20)
  const havuz = dersler.filter(d => secili.has(d.alan.id + '/' + d.ders.id)).flatMap(d => dersSorulari(d.ders))
  const n = Math.min(adet, havuz.length), dk = Math.ceil(n * DK)
  return (
    <>
      <h1>Deneme sınavı</h1>
      <p className="soluk olcu">Seçtiğin derslerden, konulara dengeli dağılan süreli bir sınav hazırlanır. Süre sayfadan ayrılsan da işler; dolunca sınav kendiliğinden biter.</p>
      <form className="form" onSubmit={e => { e.preventDefault(); void baslat({ idler: dengeliSec(havuz, n), tur: 'karma', baslik: 'Deneme sınavı', mod: 'sinav', sinirMs: dk * 60_000 }) }}>
        <fieldset><legend>Dersler</legend>
          {dersler.map(({ alan, ders }) => { const k = alan.id + '/' + ders.id; return <label key={k} className="secenek"><input type="checkbox" checked={secili.has(k)} onChange={e => { const s = new Set(secili); if (e.target.checked) s.add(k); else s.delete(k); setSecili(s) }} />{ders.ad}<small>{dersSorulari(ders).length} soru</small></label> })}
        </fieldset>
        <fieldset><legend>Soru sayısı</legend><div className="arac-sira">
          {[10, 20, 40, 60].map(x => <label key={x} className="secenek"><input type="radio" name="adet" checked={adet === x} onChange={() => setAdet(x)} />{x}</label>)}
        </div></fieldset>
        <TerimAnahtari />
        <p role="status">{n ? `${n} soru, ${dk} dakika.${n < adet ? ` Seçtiğin derslerde şu an ${havuz.length} soru var.` : ''}` : 'Başlamak için en az bir ders seç.'}</p>
        <button className="dugme" disabled={!n}>Sınavı başlat</button>
        {hata}
      </form>
    </>
  )
}
