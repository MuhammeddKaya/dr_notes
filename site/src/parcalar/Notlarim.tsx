import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { useDepo } from '../lib/depo'
import { gorselHazirla, gorselOku, gorselSil, gorselYaz, MISAFIR, notlariDinle, notSil, notYaz, temizle, uniteNotlari, yeniNot, type Not } from '../lib/notlar'
import { isaretle, NotMetni } from './Terim'
import { birKez } from '../lib/terim'
import { tarihYaz } from './ortak'

const resimler = (d: DataTransfer | null) => [...(d?.files ?? [])].filter(f => f.type.startsWith('image/'))
const KAYIT_HATASI = 'Not kaydedilemedi. Tarayıcının depolama alanı dolmuş veya gizli pencerede kapalı olabilir. "Verilerimi indir" ile yedek alıp yer aç.'
const hataYazisi = (e: unknown) => e instanceof DOMException ? KAYIT_HATASI : e instanceof Error ? e.message : KAYIT_HATASI

function Editor({ not, yaz }: { not: Not; yaz: (html: string) => void }) {
  const alan = useRef<HTMLDivElement>(null), [hal, setHal] = useState({ h3: false, bold: false, ul: false })
  useEffect(() => {
    const e = alan.current!
    e.innerHTML = temizle(not.html)
    document.execCommand('defaultParagraphSeparator', false, 'p')
    e.focus(); getSelection()?.selectAllChildren(e); getSelection()?.collapseToEnd()
    const f = () => { if (e.contains(getSelection()?.anchorNode ?? null)) setHal({ h3: document.queryCommandValue('formatBlock') === 'h3', bold: document.queryCommandState('bold'), ul: document.queryCommandState('insertUnorderedList') }) }
    document.addEventListener('selectionchange', f)
    return () => document.removeEventListener('selectionchange', f)
  }, []) // yalnızca açılışta: yazarken imleç yerinden oynamasın
  const komut = (k: string, deger?: string) => { alan.current?.focus(); document.execCommand(k, false, deger); yaz(temizle(alan.current!.innerHTML)) }
  const yapistir = (e: ClipboardEvent) => {
    const metin = e.clipboardData.getData('text/plain')
    if (!metin && resimler(e.clipboardData).length) return // görseli bölüm alır
    e.preventDefault(); document.execCommand('insertText', false, metin)
  }
  const dugme = (ad: string, acik: boolean, f: () => void) => <button type="button" className="dugme sade" aria-pressed={acik} onMouseDown={e => e.preventDefault()} onClick={f}>{ad}</button>
  return (
    <>
      <div className="arac-sira" role="toolbar" aria-label="Yazı biçimi">
        {dugme('Başlık', hal.h3, () => komut('formatBlock', hal.h3 ? '<p>' : '<h3>'))}
        {dugme('Kalın', hal.bold, () => komut('bold'))}
        {dugme('Liste', hal.ul, () => komut('insertUnorderedList'))}
      </div>
      <div ref={alan} className="not-yazi not-editor" contentEditable role="textbox" aria-multiline="true" aria-label="Not yazısı" onInput={() => yaz(temizle(alan.current!.innerHTML))} onPaste={yapistir} />
    </>
  )
}

function Gorsel({ sahip, id, ad, buyut }: { sahip: string; id: string; ad: string; buyut: (url: string, ad: string) => void }) {
  const [url, setUrl] = useState(''), [yok, setYok] = useState(false)
  useEffect(() => {
    let u = '', iptal = false
    gorselOku(sahip, id).then(b => { if (iptal) return; if (b) setUrl(u = URL.createObjectURL(b)); else setYok(true) }, () => setYok(true))
    return () => { iptal = true; if (u) URL.revokeObjectURL(u) }
  }, [sahip, id])
  if (yok) return <p className="soluk">Bu görsel bu cihazda bulunamadı.</p>
  return url ? <button type="button" className="not-gorsel" aria-label={`Görseli büyüt${ad ? ': ' + ad : ''}`} onClick={() => buyut(url, ad)}><img src={url} alt={ad} /></button> : null
}

export function Notlarim({ unite }: { unite: string }) {
  const { kullanici, hazir } = useDepo(), sahip = kullanici?.id ?? MISAFIR
  const [notlar, setNotlar] = useState<Not[] | null>(null), [acik, setAcik] = useState<string | null>(null)
  const [hata, setHata] = useState(''), [ustunde, setUstunde] = useState(false), [mesgul, setMesgul] = useState(false)
  const [silinecek, setSilinecek] = useState<{ not: string; gorsel?: string } | null>(null), [buyuk, setBuyuk] = useState<{ url: string; ad: string; gercek: boolean } | null>(null)
  const liste = useRef<Not[]>([]), acikRef = useRef(acik), dosya = useRef<HTMLInputElement>(null), kamera = useRef<HTMLInputElement>(null), hedef = useRef<string | null>(null)
  const silPencere = useRef<HTMLDialogElement>(null), buyukPencere = useRef<HTMLDialogElement>(null)
  acikRef.current = acik
  const ayarla = useCallback((n: Not[]) => { liste.current = n; setNotlar(n) }, [])

  useEffect(() => {
    if (!hazir) return
    let iptal = false
    const oku = () => uniteNotlari(sahip, unite).then(n => {
      if (iptal) return
      const yazilan = liste.current.find(x => x.id === acikRef.current) // yazılmakta olan notun üstüne yazma
      ayarla(yazilan ? n.map(x => x.id === yazilan.id ? yazilan : x) : n)
    }, e => { if (!iptal) { ayarla([]); setHata(hataYazisi(e)) } })
    liste.current = []; setNotlar(null); setAcik(null); void oku()
    const birak = notlariDinle(oku)
    return () => { iptal = true; birak() }
  }, [sahip, unite, hazir, ayarla])

  const degis = useCallback(async (id: string, p: Partial<Not> | ((n: Not) => Partial<Not>)) => {
    const eski = liste.current.find(n => n.id === id)
    if (!eski) return
    const y = { ...eski, ...(typeof p === 'function' ? p(eski) : p), guncel: new Date().toISOString(), kirli: true }
    ayarla(liste.current.map(n => n.id === id ? y : n).sort((a, b) => a.sira - b.sira))
    try { await notYaz(y) } catch (e) { setHata(hataYazisi(e)) }
  }, [ayarla])
  const ekle = useCallback(() => {
    const y = yeniNot(sahip, unite, Math.max(0, ...liste.current.map(n => n.sira)) + 1)
    ayarla([...liste.current, y]); setAcik(y.id)
    return y.id
  }, [sahip, unite, ayarla])
  /** Not belirtilmezse düzenlenen nota, o da yoksa yeni nota eklenir. */
  const gorselEkle = useCallback(async (dosyalar: File[], hangi?: string | null) => {
    const not = hangi ?? acikRef.current
    if (!dosyalar.length) return
    setHata(''); setMesgul(true)
    try {
      const id = not && liste.current.some(n => n.id === not) ? not : ekle()
      setAcik(id)
      for (const f of dosyalar) { const g = await gorselYaz(sahip, await gorselHazirla(f)); await degis(id, n => ({ gorseller: [...n.gorseller, { id: g, aciklama: '' }] })) }
    } catch (e) { setHata(hataYazisi(e)) } finally { setMesgul(false) }
  }, [sahip, ekle, degis])

  // Ctrl+V sayfanın her yerinde çalışır; başka bir yazı alanındaysa karışmaz.
  useEffect(() => {
    const f = (e: globalThis.ClipboardEvent) => {
      const h = e.target as HTMLElement, r = resimler(e.clipboardData)
      if (!r.length || e.clipboardData?.getData('text/plain') || (h.closest?.('input, textarea') && !h.closest('.notlarim'))) return
      e.preventDefault(); void gorselEkle(r, h.closest?.<HTMLElement>('[data-not]')?.dataset.not)
    }
    document.addEventListener('paste', f)
    return () => document.removeEventListener('paste', f)
  }, [gorselEkle])

  const bosMu = (n: Not) => !n.gorseller.length && !new DOMParser().parseFromString(n.html, 'text/html').body.textContent?.trim()
  const bitti = async (n: Not) => { setAcik(null); if (bosMu(n)) { ayarla(liste.current.filter(x => x.id !== n.id)); await notSil(n).catch(() => {}) } }
  const tasi = async (n: Not, yon: -1 | 1) => {
    const i = liste.current.indexOf(n), d = liste.current[i + yon]
    if (!d) return
    const [a, b] = [n.sira, d.sira === n.sira ? n.sira + yon : d.sira]
    await degis(n.id, { sira: b }); await degis(d.id, { sira: a })
  }
  const sil = async () => {
    const s = silinecek, n = liste.current.find(x => x.id === s?.not)
    silPencere.current?.close()
    if (!s || !n) return
    try {
      if (s.gorsel) { await degis(n.id, x => ({ gorseller: x.gorseller.filter(g => g.id !== s.gorsel) })); await gorselSil(sahip, s.gorsel) }
      else { ayarla(liste.current.filter(x => x.id !== n.id)); if (acik === n.id) setAcik(null); await notSil(n) }
    } catch (e) { setHata(hataYazisi(e)) }
  }
  const sor = (s: { not: string; gorsel?: string }) => { setSilinecek(s); silPencere.current?.showModal() }
  const sec = (r: typeof dosya, not: string | null) => { hedef.current = not; r.current?.click() }
  const girdi = { type: 'file', accept: 'image/*', hidden: true, onChange: (e: { target: HTMLInputElement }) => { void gorselEkle([...(e.target.files ?? [])], hedef.current); e.target.value = '' } } as const
  const birak = (e: DragEvent) => {
    setUstunde(false)
    const r = resimler(e.dataTransfer)
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    if (r.length) void gorselEkle(r, (e.target as HTMLElement).closest<HTMLElement>('[data-not]')?.dataset.not); else setHata('Yalnızca görsel dosyası bırakabilirsin.')
  }
  const gorselDugmeleri = (not: string | null) => <>
    <button type="button" className="dugme sade" onClick={() => sec(dosya, not)}>Görsel seç</button>
    <button type="button" className="dugme sade kamera" onClick={() => sec(kamera, not)}>Fotoğraf çek</button>
  </>
  return (
    <section className={`notlarim${ustunde ? ' ustunde' : ''}`} aria-labelledby="notlarim-baslik" onDrop={birak}
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setUstunde(true) } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setUstunde(false) }}>
      <h2 id="notlarim-baslik">Notlarım</h2>
      <p className="soluk olcu">Yalnızca sen görürsün. {kullanici ? 'Notların hesabına kaydedilir.' : 'Notların bu tarayıcıda durur; Ayarlar sayfasındaki "Verilerimi indir" ile yedekleyebilirsin.'} Ekran görüntüsünü Ctrl+V ile yapıştırabilir veya buraya sürükleyebilirsin.</p>
      {hata && <p className="uyari" role="alert">{hata}</p>}
      {notlar?.map((n, i) => (
        <article key={n.id} className="not" data-not={n.id} aria-label={`Not ${i + 1}`}>
          {acik === n.id ? <Editor not={n} yaz={html => void degis(n.id, { html })} /> : bosMu(n) || !n.html ? null : <div className="not-yazi"><NotMetni html={n.html} /></div>}
          {n.gorseller.map((g, k) => (
            <figure key={g.id}>
              <Gorsel sahip={sahip} id={g.id} ad={g.aciklama} buyut={(url, ad) => { setBuyuk({ url, ad, gercek: false }); buyukPencere.current?.showModal() }} />
              {acik === n.id ? <div className="gorsel-alt"><label className="alan">Görsel açıklaması<input defaultValue={g.aciklama} maxLength={500} onChange={e => { const a = e.target.value; void degis(n.id, x => ({ gorseller: x.gorseller.map(y => y.id === g.id ? { ...y, aciklama: a } : y) })) }} /></label>
                <button type="button" className="dugme sade tehlike" aria-label={`${k + 1}. görseli sil`} onClick={() => sor({ not: n.id, gorsel: g.id })}>Görseli sil</button></div>
                : g.aciklama && <figcaption>{isaretle(g.aciklama, birKez())}</figcaption>}
            </figure>
          ))}
          <div className="arac-sira not-arac">
            {acik === n.id ? <>{gorselDugmeleri(n.id)}<button type="button" className="dugme" onClick={() => void bitti(n)}>Bitti</button><span className="soluk">Kendiliğinden kaydedilir</span></>
              : <><button type="button" className="dugme sade" onClick={() => setAcik(n.id)}>Düzenle</button>
                {notlar.length > 1 && <><button type="button" className="dugme sade" disabled={i === 0} aria-label="Notu yukarı taşı" onClick={() => void tasi(n, -1)}>↑</button><button type="button" className="dugme sade" disabled={i === notlar.length - 1} aria-label="Notu aşağı taşı" onClick={() => void tasi(n, 1)}>↓</button></>}
                <button type="button" className="dugme sade tehlike" onClick={() => sor({ not: n.id })}>Sil</button><span className="soluk">{tarihYaz(n.guncel)}</span></>}
          </div>
        </article>
      ))}
      {mesgul && <p role="status">Görsel ekleniyor…</p>}
      {notlar && <div className="arac-sira"><button type="button" className="dugme sade" onClick={() => ekle()}>Yeni not</button>{!acik && gorselDugmeleri(null)}</div>}
      <input ref={dosya} {...girdi} multiple /><input ref={kamera} {...girdi} capture="environment" />
      <dialog ref={silPencere} aria-labelledby="sil-baslik" onClose={() => setSilinecek(null)}>
        <h2 id="sil-baslik">{silinecek?.gorsel ? 'Bu görsel silinsin mi?' : 'Bu not silinsin mi?'}</h2>
        <p>{silinecek?.gorsel ? 'Görsel ve açıklaması kalıcı olarak silinir.' : 'Yazısı ve görselleri kalıcı olarak silinir.'}</p>
        <div className="arac-sira"><button className="dugme sade tehlike" onClick={() => void sil()}>Sil</button><button className="dugme sade" autoFocus onClick={() => silPencere.current?.close()}>Vazgeç</button></div>
      </dialog>
      <dialog ref={buyukPencere} className="buyuk" aria-label="Büyük görsel" onClose={() => setBuyuk(null)} onClick={e => { if (e.target === e.currentTarget) buyukPencere.current?.close() }}>
        <div className="arac-sira"><button className="dugme sade" onClick={() => setBuyuk(b => b && { ...b, gercek: !b.gercek })}>{buyuk?.gercek ? 'Ekrana sığdır' : 'Gerçek boyut'}</button><button className="dugme" onClick={() => buyukPencere.current?.close()}>Kapat</button></div>
        {buyuk && <div className={`buyuk-alan${buyuk.gercek ? ' gercek' : ''}`} tabIndex={0}><img src={buyuk.url} alt={buyuk.ad || 'Not görseli'} /></div>}
        {buyuk?.ad && <p>{buyuk.ad}</p>}
      </dialog>
    </section>
  )
}
