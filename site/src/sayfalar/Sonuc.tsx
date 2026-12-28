import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { Bulunamadi, useKatalog } from '../Uygulama'
import type { Soru } from '../lib/tipler'
import { useDepo } from '../lib/depo'
import { sorulariYukle } from '../lib/icerik'
import { BASARI_ESIGI, bosDeneme, sureMetni } from '../lib/hesap'
import { Aciklama, Siklar, soruMetinleri } from '../parcalar/Siklar'
import { TerimAnahtari, TerimBolum, TerimSoru } from '../parcalar/Terim'
import { SoruAraclari } from '../parcalar/SoruAraclari'
import { Govde } from '../parcalar/Metin'
import { Cubuk, useBaslat, useBaslik } from '../parcalar/ortak'

export default function Sonuc() {
  const { id = '' } = useParams(), { veri, hazir } = useDepo(), katalog = useKatalog(), { baslat, hata } = useBaslat()
  const d = veri.denemeler[id]
  useBaslik('Sonuç')
  const [sorular, setSorular] = useState<Map<string, Soru> | null>(null)
  const [yuklenemedi, setYuklenemedi] = useState(false)
  const idler = d?.sira.map(s => s.soru).join('|') ?? ''
  useEffect(() => { if (idler) sorulariYukle(katalog, idler.split('|')).then(setSorular, () => setYuklenemedi(true)) }, [idler, katalog])
  if (!d) return hazir ? <Bulunamadi /> : <p className="bos" role="status">Yükleniyor…</p>
  if (!d.bitis) return <Navigate to={`/coz/${id}`} replace />
  if (bosDeneme(d)) return <div className="bos"><h1>Bu testte cevapladığın soru yok</h1><p>Sonuç hesaplanmadı ve ilerlemene katılmadı.</p><Link className="dugme" to="/">Derslere dön</Link></div>
  const c = Object.values(d.cevaplar)
  const dogru = c.filter(x => x.dogru).length, bos = c.filter(x => !x.secilen).length, yanlis = c.length - dogru - bos
  const hatali = d.sira.filter(s => d.cevaplar[s.soru] && !d.cevaplar[s.soru].dogru)
  const puan = Math.round(d.puan ?? 0)
  const konular = sorular && [...Map.groupBy(d.sira.filter(s => sorular.has(s.soru) && d.cevaplar[s.soru]), s => sorular.get(s.soru)!.mufredatKonusu)]
    .map(([konu, s]) => ({ konu, dogru: s.filter(x => d.cevaplar[x.soru].dogru).length, toplam: s.length })).sort((a, b) => a.dogru / a.toplam - b.dogru / b.toplam)
  return (
    <>
      <p className="soluk">{d.baslik}<TerimSoru metin={d.baslik} />, {d.mod === 'sinav' ? 'sınav modu' : 'çalışma modu'}</p>
      <h1 className="puan">%{puan}<span>{puan >= BASARI_ESIGI ? 'Başarılı' : `Başarı eşiği %${BASARI_ESIGI}`}</span></h1>
      <p>{dogru} doğru, {yanlis} yanlış, {bos} boş. Süre {sureMetni(d.gecenMs)}.</p>
      {d.terim && <p>Bu test terim açıklamaları açıkken çözüldü.</p>}
      <div className="arac-sira">
        {hatali.length > 0 && <button className="dugme" onClick={() => baslat({ idler: hatali.map(s => s.soru), tur: 'yanlislar', baslik: `${d.baslik.replace(/ \(yanlışlar\)$/, '')} (yanlışlar)`, mod: 'calisma' })}>Yalnızca yanlışları tekrar çöz</button>}
        <Link className="dugme sade" to="/">Derslere dön</Link>
      </div>
      {hatali.length > 0 && <TerimAnahtari />}
      {hata}
      {yuklenemedi && <p className="uyari" role="alert">Açıklamalar yüklenemedi. Sayfayı yenileyerek yeniden dene.</p>}
      {konular && <section><h2>Konulara göre</h2><ul className="liste konu-liste">{konular.map(k => <li key={k.konu} className="satir"><span className="satir-ad">{k.konu}<TerimSoru metin={k.konu} /><small>{k.dogru} / {k.toplam} doğru</small></span><Cubuk oran={k.dogru / k.toplam} etiket={k.konu} /></li>)}</ul></section>}
      {sorular && (
        <section><h2>{hatali.length || !dogru ? 'Yanlış ve boş bıraktıkların' : 'Hepsi doğru'}</h2>
          {hatali.filter(s => sorular.has(s.soru)).map(s => {
            const q = sorular.get(s.soru)!
            return <article key={s.soru} className="soru sonuc-soru"><h3 className="soru-no">Soru {d.sira.indexOf(s) + 1}{!d.cevaplar[s.soru].secilen && <span> boş bırakıldı</span>}</h3><TerimBolum metinler={soruMetinleri(q, s.siklar, true, true)}><Govde metin={q.soru} gorsel={q.gorsel} /><Siklar soru={q} sira={s.siklar} cevap={d.cevaplar[s.soru]} goster /><Aciklama soru={q} /></TerimBolum><SoruAraclari soru={q} /></article>
          })}
          {dogru > 0 && <details><summary>Doğru yaptıklarını da göster ({dogru})</summary>
            {d.sira.filter(s => d.cevaplar[s.soru]?.dogru && sorular.has(s.soru)).map(s => { const q = sorular.get(s.soru)!; return <article key={s.soru} className="soru sonuc-soru"><h3 className="soru-no">Soru {d.sira.indexOf(s) + 1}</h3><TerimBolum metinler={soruMetinleri(q, s.siklar, true, true)}><Govde metin={q.soru} gorsel={q.gorsel} /><Siklar soru={q} sira={s.siklar} cevap={d.cevaplar[s.soru]} goster /><Aciklama soru={q} /></TerimBolum></article> })}
          </details>}
        </section>
      )}
    </>
  )
}
