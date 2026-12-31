import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Bulunamadi } from '../Uygulama'
import type { Konu } from '../lib/tipler'
import { konuYukle } from '../lib/icerik'
import { bolumOkundu, okunduYaz, useDepo } from '../lib/depo'
import { Bloklar } from '../parcalar/Metin'
import { Kaynakta } from '../parcalar/Siklar'
import { TerimBolum, TerimliAd } from '../parcalar/Terim'
import { Notlarim } from '../parcalar/Notlarim'
import { Taslak, useBaslik } from '../parcalar/ortak'
import { Iz, UniteBaglantilari, uniteNo, useDers } from './Icerik'

const GORUNUM = 'yeterlilik:okuma'
const tekSayfaMi = () => { try { return localStorage.getItem(GORUNUM) === 'tek' } catch { return false } }

export default function KonuSayfasi() {
  const { alan, ders, kaynak, unite } = useDers(), id = unite?.konu?.id
  const [konu, setKonu] = useState<Konu | null>(null), [hata, setHata] = useState(false)
  const [tek, setTek] = useState(tekSayfaMi), [secili, setSecili] = useState(''), { veri } = useDepo()
  const { hash } = useLocation(), git = useNavigate(), baslik = useRef<HTMLHeadingElement>(null), kaydir = useRef(false)
  useBaslik(unite ? `${unite.ad} konu anlatımı` : '')
  useEffect(() => { setKonu(null); setHata(false); setSecili(''); if (id) konuYukle(id).then(setKonu, () => setHata(true)) }, [id])
  // Açık bölüm adresteki #bölüm ile belirlenir; terim kutusundaki bağlantılar ve geri tuşu böyle çalışır.
  useEffect(() => {
    if (!konu) return
    const h = konu.bolumler.find(b => b.id === hash.slice(1))
    if (h) { setSecili(h.id); kaydir.current = true; return }
    if (hash) return // "İçeriğe geç" gibi başka bağlantılar açık bölümü değiştirmez
    const ilk = konu.bolumler.find(b => !bolumOkundu(veri, konu.id, b.id)) ?? konu.bolumler[0] // kaldığın yer
    setSecili(ilk.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [konu, hash])
  useEffect(() => {
    if (!secili || !kaydir.current || hash.slice(1) !== secili) return // adres değişti, bölüm henüz değişmedi
    kaydir.current = false
    if (tek) document.getElementById(secili)?.scrollIntoView()
    else { baslik.current?.scrollIntoView(); baslik.current?.focus({ preventScroll: true }) }
  }, [secili, hash, tek])
  if (!alan || !ders || !kaynak || !unite || !id) return <Bulunamadi />
  if (hata) return <div className="bos"><p>Konu yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p></div>
  if (!konu || !secili) return <p className="bos" role="status">Konu yükleniyor…</p>

  const B = konu.bolumler, n = Math.max(0, B.findIndex(b => b.id === secili)), no = (i: number) => `${Number(unite.id.replace(/\D/g, ''))}.${i + 1}`
  const okundu = (b: string) => bolumOkundu(veri, konu.id, b), okunan = B.filter(b => okundu(b.id)).length
  const ac = (b: string) => { kaydir.current = true; void git({ hash: b }) }
  const gorunum = (t: boolean) => { setTek(t); try { localStorage.setItem(GORUNUM, t ? 'tek' : 'bolum') } catch { /* gizli pencere */ } }
  const bolum = (i: number) => {
    const b = B[i]
    return (
      <section key={b.id} id={b.id} className="konu-bolum">
        <h2 ref={tek ? undefined : baslik} tabIndex={-1}><span className="bolum-no">{no(i)}</span> <TerimliAd metin={b.baslik} /></h2>
        <TerimBolum metinler={b.bloklar.map(x => x.metin)}><Bloklar bloklar={b.bloklar} /></TerimBolum><Kaynakta yer={b.kaynakYeri} />
        <label className="secenek okudum"><input type="checkbox" checked={okundu(b.id)} onChange={e => okunduYaz(konu.id, b.id, e.target.checked)} />Bu bölümü okudum</label>
      </section>
    )
  }
  return (
    <>
      <Iz unite />
      <h1><TerimliAd metin={unite.ad} /></h1><p className="soluk etiketler">{uniteNo(unite)} konu anlatımı, {B.length} bölümden {okunan} tanesi okundu{konu.durum === 'inceleme' && <Taslak />}</p>
      <div className="gecis" role="group" aria-label="Görünüm">
        <button aria-pressed={!tek} onClick={() => gorunum(false)}>Bölüm bölüm</button>
        <button aria-pressed={tek} onClick={() => gorunum(true)}>Tek sayfa</button>
      </div>
      <div className="konu">
        <nav className="icindekiler" aria-label="İçindekiler"><details open={matchMedia('(min-width: 60rem)').matches}><summary>İçindekiler</summary>
          <ol>{B.map((b, i) => <li key={b.id}><a href={`#${b.id}`} aria-current={!tek && i === n ? 'true' : undefined} onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ac(b.id) }}>
            <span className="bolum-no">{no(i)}</span><span className="bolum-ad">{b.baslik}</span>{okundu(b.id) && <span className="okundu"><span aria-hidden="true">✓</span><span className="gizli">okundu</span></span>}</a></li>)}</ol></details></nav>
        <article>
          {tek ? B.map((_, i) => bolum(i)) : bolum(n)}
          {!tek && <nav className="bolum-gecis" aria-label="Bölümler arasında geçiş">
            {n > 0 && <button className="dugme sade" onClick={() => ac(B[n - 1].id)}>Önceki bölüm</button>}
            {n < B.length - 1 ? <button className="dugme" onClick={() => { okunduYaz(konu.id, B[n].id, true); ac(B[n + 1].id) }}>{okundu(B[n].id) ? 'Sonraki bölüm' : 'Okudum, sonraki bölüm'}</button>
              : !okundu(B[n].id) && <button className="dugme" onClick={() => okunduYaz(konu.id, B[n].id, true)}>Okudum, üniteyi bitir</button>}
            {n < B.length - 1 && <span className="soluk">Sırada: {no(n + 1)} {B[n + 1].baslik}</span>}
          </nav>}
          {(tek || n === B.length - 1) && <section><h2>Şimdi kendini dene</h2><UniteBaglantilari haric="konu" /></section>}
          <Notlarim key={unite.id} unite={[alan.id, ders.id, kaynak.id, unite.id].join('/')} />
        </article>
      </div>
    </>
  )
}
