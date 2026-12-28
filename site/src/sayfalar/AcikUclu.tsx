import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Bulunamadi } from '../Uygulama'
import type { AcikSoru } from '../lib/tipler'
import { acikYukle } from '../lib/icerik'
import { acikCevaplari, acikYaz, olcutPuanla, ornekAc, useDepo } from '../lib/depo'
import { sureMetni, sureYaz } from '../lib/hesap'
import { Bloklar, Govde, Metin } from '../parcalar/Metin'
import { Kaynakta } from '../parcalar/Siklar'
import { SoruAraclari } from '../parcalar/SoruAraclari'
import { DuzYazi, TerimAnahtari, TerimBolum, TerimSoru } from '../parcalar/Terim'
import { useTerimTercihi } from '../lib/terim'
import { Satir, Taslak, tarihYaz, useBaslik } from '../parcalar/ortak'
import { Iz, UniteBaglantilari, useDers } from './Icerik'

const bas = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1)
const sayi = (n: number) => n.toLocaleString('tr-TR')
function useAcik(id?: string) {
  const [s, setS] = useState<AcikSoru[] | null>(null), [hata, setHata] = useState(false)
  useEffect(() => { setS(null); setHata(false); if (id) acikYukle(id).then(x => setS(x.sorular), () => setHata(true)) }, [id])
  return { sorular: s, bekle: hata ? <div className="bos"><p>Sorular yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p></div> : <p className="bos" role="status">Sorular yükleniyor…</p> }
}

export function AcikUnite() {
  const { unite } = useDers(), { veri } = useDepo(), { sorular, bekle } = useAcik(unite?.acikUclu?.id)
  useBaslik(unite ? `${unite.ad} açık uçlu sorular` : '')
  if (!unite?.acikUclu) return <Bulunamadi />
  if (!sorular) return bekle
  return (
    <>
      <Iz unite />
      <h1>{unite.ad}<TerimSoru metin={unite.ad} /></h1>
      <p className="soluk olcu">Cevabını yaz, örnek cevabı aç ve ölçütlere göre kendini puanla. Buradaki puanlar test başarına katılmaz.</p>
      <TerimAnahtari />
      <ul className="liste ust-bosluk">
        {sorular.map((q, n) => {
          const c = acikCevaplari(veri, q.id), p = c.find(x => x.puan !== null), taslak = c[0] && !c[0].acildi && c[0].metin.trim()
          return <li key={q.id}><Satir to={q.id} ad={`${n + 1}. ${bas(q.duzey)}: ${q.mufredatKonusu}`} ek={q.durum === 'inceleme' && <Taslak />} alt={`${q.puan} puan, önerilen süre ${q.sureDk} dakika`}
            sag={<span>{taslak ? 'Yarım cevabın var' : p ? <strong>{sayi(p.puan!)} / {q.puan}</strong> : c[0]?.acildi ? 'Puanlanmadı' : ''}</span>} /></li>
        })}
      </ul>
      <UniteBaglantilari haric="acik-uclu" />
    </>
  )
}

export function AcikCoz() {
  const { unite } = useDers(), { soru: soruId = '' } = useParams(), { sorular, bekle } = useAcik(unite?.acikUclu?.id)
  const soru = sorular?.find(s => s.id === soruId)
  useBaslik('Açık uçlu soru')
  if (!unite?.acikUclu) return <Bulunamadi />
  if (!sorular) return bekle
  if (!soru) return <Bulunamadi />
  const n = sorular.indexOf(soru)
  return (
    <>
      <Iz unite />
      <Yaz key={soru.id} soru={soru} no={n + 1} />
      <nav className="arac-sira unite-bag" aria-label="Diğer sorular">
        {n > 0 && <Link className="dugme sade" to={`../${sorular[n - 1].id}`} relative="path">Önceki soru</Link>}
        {n < sorular.length - 1 && <Link className="dugme sade" to={`../${sorular[n + 1].id}`} relative="path">Sonraki soru</Link>}
      </nav>
    </>
  )
}

function Yaz({ soru, no }: { soru: AcikSoru; no: number }) {
  const { veri } = useDepo(), hepsi = acikCevaplari(veri, soru.id)
  const [yeni, setYeni] = useState(false) // "Yeniden yaz" dendi, henüz bir şey yazılmadı
  const cevap = yeni ? undefined : hepsi[0]
  const [metin, setMetin] = useState(cevap?.metin ?? '')
  const id = useRef<string | null>(cevap?.id ?? null), sonMetin = useRef(metin), sure = useRef(cevap?.sureMs ?? 0), kirli = useRef(false)
  const [gecen, setGecen] = useState(sure.current)
  const ornek = useRef<HTMLHeadingElement>(null)
  const acik = !!cevap?.acildi, tercih = useTerimTercihi(), terimli = cevap ? !!cevap.terim : tercih

  const kaydet = useCallback(() => {
    if (!kirli.current) return
    kirli.current = false
    id.current = acikYaz(id.current, soru, sonMetin.current, sure.current)
    setYeni(false)
  }, [soru])
  // Yazma durunca, sayfa gizlenince ve sayfadan çıkınca kaydet.
  useEffect(() => { if (!kirli.current) return; const z = setTimeout(kaydet, 500); return () => clearTimeout(z) }, [metin, kaydet])
  useEffect(() => {
    const f = () => kaydet()
    addEventListener('pagehide', f); document.addEventListener('visibilitychange', f)
    return () => { removeEventListener('pagehide', f); document.removeEventListener('visibilitychange', f); f() }
  }, [kaydet])
  // Süre yazmaya başlayınca ve sayfa görünürken işler.
  const basladi = metin.length > 0
  useEffect(() => {
    if (acik || !basladi) return
    let once = performance.now()
    const z = setInterval(() => { const s = performance.now(); if (document.visibilityState === 'visible') sure.current += s - once; once = s; setGecen(sure.current) }, 1000)
    return () => clearInterval(z)
  }, [acik, basladi])

  const ac = () => {
    kirli.current = true; kaydet() // boş cevapla da açılabilir
    ornekAc(id.current!)
    requestAnimationFrame(() => ornek.current?.focus())
  }
  const yeniden = () => { id.current = null; sonMetin.current = ''; sure.current = 0; setGecen(0); setMetin(''); setYeni(true); window.scrollTo(0, 0) }
  const verilen = cevap ? soru.olcutler.filter(o => cevap.puanlar[o.id] !== undefined).length : 0
  const eski = hepsi.filter(c => c.id !== cevap?.id && c.acildi)
  const metinler = [...(terimli ? [soru.soru] : []), ...(acik ? [...soru.ornekCevap.map(b => b.metin), ...soru.olcutler.map(o => o.metin), ...soru.devamSorulari.flatMap(d => [d.soru, d.yon])] : [])]
  return (
    <article className="soru acik"><TerimBolum metinler={metinler}>
      <h1 className="soru-no">Soru {no}<span>, {soru.puan} puan</span></h1>
      <p className="soluk etiketler">{bas(soru.duzey)}. Önerilen süre {soru.sureDk} dakika.{soru.durum === 'inceleme' && <Taslak />}</p>
      {!cevap && <TerimAnahtari />}
      <Govde metin={soru.soru} gorsel={soru.gorsel} />
      {!acik ? (
        <>
          <label className="alan">Cevabın
            <textarea className="cevap" rows={12} maxLength={50000} value={metin} onChange={e => { kirli.current = true; sonMetin.current = e.target.value; setMetin(e.target.value) }} />
          </label>
          <p className="soluk yazi-alt"><span>Yazdıkların kendiliğinden kaydedilir. Şema çizmen gerekiyorsa kâğıtta çizip örnekle karşılaştırabilirsin.</span><span className="sure-kucuk">{sureYaz(gecen)} / {soru.sureDk}:00</span></p>
          <button className="dugme" onClick={ac}>{metin.trim() ? 'Bitirdim, örnek cevabı aç' : 'Yazmadan örnek cevabı aç'}</button>
          <p className="soluk olcu">Örnek cevap açılınca bu yazın kilitlenir. İstersen sonra yeniden yazabilirsin.</p>
        </>
      ) : (
        <>
          <section><h2>Senin cevabın</h2>{cevap.metin.trim() ? <div className="cevap-oku"><DuzYazi>{cevap.metin}</DuzYazi></div> : <p className="soluk">Boş bıraktın.</p>}<p className="soluk">Süre {sureMetni(cevap.sureMs)}.{cevap.terim && ' Terim açıklamaları açıkken yazıldı.'}</p></section>
          <section><h2 ref={ornek} tabIndex={-1}>Örnek cevap</h2><Bloklar bloklar={soru.ornekCevap} /><Kaynakta yer={soru.kaynakYeri} /></section>
          <section><h2>Kendini puanla</h2>
            <div className="olcutler">
              {soru.olcutler.map(o => (
                <fieldset key={o.id}><legend><Metin satir>{o.metin}</Metin> <small>({o.puan} puan)</small></legend>
                  <div className="arac-sira">{([['Yok', 0], ['Kısmen', o.puan / 2], ['Tam', o.puan]] as const).map(([ad, p]) => <label key={ad} className="secenek"><input type="radio" name={o.id} checked={cevap.puanlar[o.id] === p} onChange={() => olcutPuanla(cevap.id, soru, o.id, p)} />{ad} ({sayi(p)})</label>)}</div>
                </fieldset>
              ))}
            </div>
            <p className="acik-puan" role="status">{cevap.puan !== null ? <>Puanın <strong>{sayi(cevap.puan)} / {soru.puan}</strong></> : `${verilen} / ${soru.olcutler.length} ölçüt puanlandı`}</p>
          </section>
          <section><h2>Jüri devamında sorabilir</h2>
            {soru.devamSorulari.map(d => <details key={d.soru}><summary><Metin satir>{d.soru}</Metin></summary><div className="yazi"><Metin>{d.yon}</Metin></div></details>)}
          </section>
          <button className="dugme sade" onClick={yeniden}>Yeniden yaz</button>
        </>
      )}
      {eski.length > 0 && <section><h2>Önceki cevapların</h2>{eski.map(c => <details key={c.id}><summary>{tarihYaz(c.olusturuldu)}, {c.puan === null ? 'puanlanmadı' : `${sayi(c.puan)} / ${soru.puan}`}</summary><div className="cevap-oku"><DuzYazi>{c.metin.trim() || 'Boş'}</DuzYazi></div></details>)}</section>}
      <SoruAraclari soru={soru} isaretsiz /></TerimBolum>
    </article>
  )
}
