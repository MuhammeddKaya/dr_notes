import { useKatalog } from '../Uygulama'
import { acikCevaplari, useDepo } from '../lib/depo'
import { BASARI_ESIGI, bosDeneme, dersSorulari, konuDurumlari, sureMetni, tumDersler } from '../lib/hesap'
import { TerimAnahtari } from '../parcalar/Terim'
import { Cubuk, Satir, tarihYaz, useBaslat, useBaslik } from '../parcalar/ortak'

export function Ilerleme() {
  useBaslik('İlerleme')
  const dersler = tumDersler(useKatalog()), { veri } = useDepo(), { baslat, hata } = useBaslat()
  const biten = Object.values(veri.denemeler).filter(d => d.bitis && !bosDeneme(d)).sort((a, b) => Date.parse(b.bitis!) - Date.parse(a.bitis!))
  const acik = dersler.flatMap(({ alan, ders }) => ders.kaynaklar.flatMap(k => k.uniteler.flatMap(u => (u.acikUclu?.sorular ?? []).flatMap(q => {
    const c = acikCevaplari(veri, q.id).find(x => x.puan !== null)
    return c ? [{ q, u, c, yol: `/ders/${alan.id}/${ders.id}/${k.id}/acik-uclu/${u.id}/${q.id}` }] : []
  }))))
  return (
    <>
      <h1>İlerleme</h1>{hata}
      {dersler.map(({ alan, ders }) => {
        const s = dersSorulari(ders), k = konuDurumlari(veri, s)
        const zayif = k.filter(x => x.oran !== null && x.oran * 100 < BASARI_ESIGI), iyi = k.filter(x => x.oran !== null && x.oran * 100 >= BASARI_ESIGI), az = k.filter(x => x.oran === null)
        const satir = (x: typeof k[number]) => <li key={x.konu}><Satir ad={x.konu} alt={`${x.cevap} cevap${x.bos ? `, ${x.bos} boş` : ''}`} onClick={() => baslat({ idler: s.filter(q => q.konu === x.konu).map(q => q.id), tur: 'konu', baslik: x.konu, mod: 'calisma' })}
          sag={x.oran === null ? <small>Yeterli veri yok</small> : <Cubuk oran={x.oran} etiket={`${x.konu} başarısı`} />} /></li>
        return (
          <section key={alan.id + ders.id}><h2>{ders.ad} test başarısı</h2>
            <p className="soluk olcu">Başarı oranı bir konuda en az 5 cevap olunca hesaplanır; boş bıraktıkların cevap sayılmaz. Çalışmak için konuya dokun.</p>
            <TerimAnahtari />
            {zayif.length > 0 && <><h3>Zayıf konular</h3><ul className="liste">{zayif.map(satir)}</ul></>}
            {iyi.length > 0 && <><h3>İyi olduğun konular</h3><ul className="liste">{iyi.map(satir)}</ul></>}
            {az.length > 0 && <><h3>Yeterli veri olmayanlar</h3><ul className="liste">{az.map(satir)}</ul></>}
          </section>
        )
      })}
      {acik.length > 0 && <section><h2>Açık uçlu soru puanların</h2>
        <p className="soluk olcu">Kendi verdiğin puanlardır; test başarısına katılmaz.</p>
        <ul className="liste">{acik.map(x => <li key={x.q.id}><Satir to={x.yol} ad={x.q.konu} alt={`${x.u.ad}, ${tarihYaz(x.c.olusturuldu)}`} sag={<strong>{x.c.puan!.toLocaleString('tr-TR')} / {x.q.puan}</strong>} /></li>)}</ul></section>}
      <section><h2>Bitirdiğin testler</h2>
        {biten.length ? <ul className="liste">{biten.slice(0, 50).map(d => <li key={d.id}><Satir to={`/sonuc/${d.id}`} ad={d.baslik} alt={`${tarihYaz(d.bitis!)}, süre ${sureMetni(d.gecenMs)}`} sag={<strong>%{Math.round(d.puan ?? 0)}</strong>} /></li>)}</ul> : <p>Henüz bitirdiğin test yok.</p>}
      </section>
    </>
  )
}
