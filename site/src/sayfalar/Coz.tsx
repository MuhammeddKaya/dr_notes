import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Bulunamadi, useKatalog } from '../Uygulama'
import type { Soru } from '../lib/tipler'
import { bitir, cevapla, konumYaz, useDepo } from '../lib/depo'
import { sorulariYukle } from '../lib/icerik'
import { sureYaz } from '../lib/hesap'
import { Aciklama, Siklar, soruMetinleri } from '../parcalar/Siklar'
import { TerimBolum, TerimSoru } from '../parcalar/Terim'
import { SoruAraclari } from '../parcalar/SoruAraclari'
import { Govde } from '../parcalar/Metin'
import { Taslak, useBaslik } from '../parcalar/ortak'

const ZORLUK = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor' }

export default function Coz() {
  const { id = '' } = useParams(), { veri, hazir } = useDepo(), katalog = useKatalog(), git = useNavigate()
  const d = veri.denemeler[id]
  useBaslik(d?.baslik ?? '')
  const [sorular, setSorular] = useState<Map<string, Soru> | null>(null)
  const [hata, setHata] = useState(false)
  const [deneme, setDeneme] = useState(0)
  const idler = d?.sira.map(s => s.soru).join('|') ?? ''
  useEffect(() => {
    if (!idler) return
    let iptal = false
    setHata(false)
    sorulariYukle(katalog, idler.split('|')).then(m => { if (!iptal) setSorular(m) }, () => { if (!iptal) setHata(true) })
    return () => { iptal = true }
  }, [idler, katalog, deneme])

  // Süre yalnızca sayfa görünürken işler.
  const gecen = useRef(d?.gecenMs ?? 0), soruBasi = useRef(gecen.current)
  const [sure, setSure] = useState(gecen.current)
  const sira = d && sorular ? d.sira.filter(s => sorular.has(s.soru)) : []
  const konum = Math.min(d?.konum ?? 0, Math.max(0, sira.length - 1))
  const simdiki = sira[konum], soru = simdiki && sorular!.get(simdiki.soru)
  const onay = useRef<HTMLDialogElement>(null), baslik = useRef<HTMLHeadingElement>(null)
  const acik = !!d && !d.bitis && !!sorular

  const tamamla = useCallback(() => { if (sorular) git(bitir(id, sorular, gecen.current) ? `/sonuc/${id}` : '/', { replace: true }) }, [id, sorular, git])
  const sinir = d?.sinirMs ?? null
  useEffect(() => {
    if (!acik) return
    let once = performance.now(), sayac = 0
    const z = setInterval(() => {
      const s = performance.now()
      if (document.visibilityState === 'visible' || sinir !== null) gecen.current += s - once
      once = s
      setSure(gecen.current)
      if (sinir !== null && gecen.current >= sinir) { clearInterval(z); return tamamla() }
      if (++sayac % 10 === 0) konumYaz(id, konumRef.current, gecen.current)
    }, 1000)
    return () => clearInterval(z)
  }, [acik, id, sinir, tamamla])
  const konumRef = useRef(konum)
  konumRef.current = konum

  const gitSoru = useCallback((n: number) => {
    if (n < 0 || n >= sira.length || n === konumRef.current) return
    soruBasi.current = gecen.current
    konumYaz(id, n, gecen.current)
    requestAnimationFrame(() => { baslik.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) })
  }, [id, sira.length])
  const sec = useCallback((s: string | null) => {
    if (!soru) return
    cevapla(id, soru, s, gecen.current - soruBasi.current, gecen.current)
    soruBasi.current = gecen.current
  }, [id, soru])

  useEffect(() => {
    if (!acik) return
    const f = (e: KeyboardEvent) => {
      const h = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || h.closest('input, textarea, select, dialog, .kaydir, .terim-kutu')) return
      if (e.key === 'ArrowRight') gitSoru(konumRef.current + 1)
      else if (e.key === 'ArrowLeft') gitSoru(konumRef.current - 1)
      else if (/^[1-5]$/.test(e.key) && simdiki?.siklar[+e.key - 1]) sec(simdiki.siklar[+e.key - 1])
      else return
      e.preventDefault()
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [acik, gitSoru, sec, simdiki])

  if (!d) return hazir ? <Bulunamadi /> : <p className="bos" role="status">Yükleniyor…</p>
  if (d.bitis) return <Navigate to={`/sonuc/${id}`} replace />
  if (hata) return <div className="bos"><p>Sorular yüklenemedi. Cevapların duruyor.</p><button className="dugme" onClick={() => setDeneme(x => x + 1)}>Yeniden dene</button></div>
  if (!sorular) return <p className="bos" role="status">Sorular yükleniyor…</p>
  if (!soru || !simdiki) return <div className="bos"><p>Bu testteki sorular artık yayında değil.</p><button className="dugme" onClick={() => tamamla()}>Testi kapat</button></div>

  const cevap = d.cevaplar[soru.id], goster = d.mod === 'calisma' && !!cevap
  const bos = sira.filter(s => !d.cevaplar[s.soru]?.secilen).length
  const bitirIste = () => (bos ? onay.current?.showModal() : tamamla())
  return (
    <div className="coz">
      <article className="soru">
        <h1 ref={baslik} tabIndex={-1} className="soru-no">Soru {konum + 1}<span> / {sira.length}</span></h1>
        <p className="soluk etiketler">{ZORLUK[soru.zorluk]}{goster && <>, {soru.mufredatKonusu}<TerimSoru metin={soru.mufredatKonusu} /></>}{soru.durum === 'inceleme' && <Taslak />}</p>
        <TerimBolum metinler={soruMetinleri(soru, simdiki.siklar, !!d.terim, goster)}>
        <Govde metin={soru.soru} gorsel={soru.gorsel} />
        <Siklar key={soru.id} soru={soru} sira={simdiki.siklar} cevap={cevap} goster={goster} sec={sec} />
        <div role="status" className="gizli">{goster ? (cevap.dogru ? 'Doğru' : 'Yanlış') : ''}</div>
        {goster && <Aciklama soru={soru} />}
        </TerimBolum>
        {d.mod === 'sinav' && cevap?.secilen && <button className="dugme sade" onClick={() => sec(null)}>Cevabı kaldır, boş bırak</button>}
        <SoruAraclari key={'a' + soru.id} soru={soru} />
      </article>
      <aside className="panel" aria-label="Test durumu">
        <div className="panel-ust">
          <p className="panel-ad">{d.baslik}<small>{d.mod === 'sinav' ? 'Sınav modu' : 'Çalışma modu'}{d.terim && ', terimler açık'}</small></p>
          <p className="sure"><span className="gizli">{sinir !== null ? 'Kalan süre' : 'Geçen süre'} </span>{sureYaz(sinir !== null ? sinir - sure : sure)}</p>
        </div>
        <ol className="izgara" aria-label="Soru listesi">
          {sira.map((s, n) => {
            const c = d.cevaplar[s.soru], im = veri.isaretler[s.soru], isaretli = im && !im.silindi
            const hal = !c?.secilen ? '' : d.mod === 'sinav' ? 'dolu' : c.dogru ? 'dogru' : 'yanlis'
            const yazi = !hal ? 'boş' : hal === 'dolu' ? 'cevaplandı' : hal === 'dogru' ? 'doğru' : 'yanlış'
            return <li key={s.soru}><button className={`kutu ${hal}`} aria-current={n === konum ? 'step' : undefined} aria-label={`Soru ${n + 1}, ${yazi}${isaretli ? ', işaretli' : ''}`} onClick={() => gitSoru(n)}>
              {n + 1}{hal === 'dogru' && <i>✓</i>}{hal === 'yanlis' && <i>✕</i>}{isaretli && <b />}
            </button></li>
          })}
        </ol>
        <p className="ipucu soluk">Klavye: 1-5 şık seçer, ← ve → soru değiştirir.</p>
      </aside>
      <div className="gezinme">
        <button className="dugme sade" disabled={konum === 0} onClick={() => gitSoru(konum - 1)}>Önceki</button>
        <button className="dugme sade" onClick={bitirIste}>Testi bitir</button>
        {konum < sira.length - 1 ? <button className="dugme" onClick={() => gitSoru(konum + 1)}>{cevap?.secilen ? 'Sonraki' : 'Boş geç'}</button> : <button className="dugme" onClick={bitirIste}>Sonucu gör</button>}
      </div>
      <dialog ref={onay} aria-labelledby="onay-baslik">
        <h2 id="onay-baslik">Testi bitirmek istiyor musun?</h2>
        <p>{d.mod === 'calisma' && bos === sira.length ? 'Hiç soru cevaplamadın. Bu test kaydedilmeyecek.' : `${bos} soru boş. Boş sorular yanlış sayılır ve tekrar listene eklenir.`}</p>
        <div className="arac-sira"><button className="dugme" onClick={tamamla}>Testi bitir</button><button className="dugme sade" onClick={() => onay.current?.close()}>Teste dön</button></div>
      </dialog>
    </div>
  )
}
