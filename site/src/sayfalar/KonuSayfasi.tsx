import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Bulunamadi } from '../Uygulama'
import type { Konu } from '../lib/tipler'
import { konuYukle } from '../lib/icerik'
import { Bloklar } from '../parcalar/Metin'
import { Kaynakta } from '../parcalar/Siklar'
import { TerimBolum, TerimSoru } from '../parcalar/Terim'
import { Notlarim } from '../parcalar/Notlarim'
import { Taslak, useBaslik } from '../parcalar/ortak'
import { Iz, UniteBaglantilari, uniteNo, useDers } from './Icerik'

export default function KonuSayfasi() {
  const { alan, ders, kaynak, unite } = useDers(), id = unite?.konu?.id
  const [konu, setKonu] = useState<Konu | null>(null), [hata, setHata] = useState(false)
  useBaslik(unite ? `${unite.ad} konu anlatımı` : '')
  useEffect(() => { setKonu(null); setHata(false); if (id) konuYukle(id).then(setKonu, () => setHata(true)) }, [id])
  // Terim kutusundan gelen #bölüm bağlantısı içerik yüklenince çalışır.
  const { hash } = useLocation()
  useEffect(() => { if (konu && hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [konu, hash])
  if (!alan || !ders || !kaynak || !unite || !id) return <Bulunamadi />
  if (hata) return <div className="bos"><p>Konu yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p></div>
  if (!konu) return <p className="bos" role="status">Konu yükleniyor…</p>
  return (
    <>
      <Iz unite />
      <h1>{unite.ad}<TerimSoru metin={unite.ad} /></h1><p className="soluk etiketler">{uniteNo(unite)} konu anlatımı{konu.durum === 'inceleme' && <Taslak />}</p>
      <div className="konu">
        <nav className="icindekiler" aria-label="İçindekiler"><details open={matchMedia('(min-width: 60rem)').matches}><summary>İçindekiler</summary><ol>{konu.bolumler.map(b => <li key={b.id}><a href={`#${b.id}`}>{b.baslik}</a><TerimSoru metin={b.baslik} /></li>)}</ol></details></nav>
        <article>
          {konu.bolumler.map(b => <section key={b.id} id={b.id} className="konu-bolum"><h2>{b.baslik}<TerimSoru metin={b.baslik} /></h2><TerimBolum metinler={b.bloklar.map(x => x.metin)}><Bloklar bloklar={b.bloklar} /></TerimBolum><Kaynakta yer={b.kaynakYeri} /></section>)}
          <Notlarim unite={[alan.id, ders.id, kaynak.id, unite.id].join('/')} />
          <section><h2>Şimdi kendini dene</h2><UniteBaglantilari haric="konu" /></section>
        </article>
      </div>
    </>
  )
}
