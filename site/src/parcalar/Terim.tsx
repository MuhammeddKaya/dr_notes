import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { birKez, parcala, terim, terimBul, terimDagit, terimTercihiYaz, terimVar, useTerimTercihi } from '../lib/terim'

// --- Tek açıklama kutusu: Uygulama içinde bir kez durur ---
type Acik = { idler: string[]; capa: HTMLElement; fare?: boolean }
let kutuyuAc: (a: Acik) => void = () => {}

export function TerimKutusu() {
  const [a, setA] = useState<Acik | null>(null), kutu = useRef<HTMLDivElement>(null), son = useRef<{ capa: HTMLElement; an: number } | null>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    // Açıkken aynı terime yeniden dokunmak kutuyu kapatır.
    kutuyuAc = y => { if (y.fare && son.current?.capa === y.capa && performance.now() - son.current.an < 50) return; setA(y) }
    return () => { kutuyuAc = () => {} }
  }, [])
  useEffect(() => { if (kutu.current?.matches(':popover-open')) kutu.current.hidePopover() }, [pathname])
  useLayoutEffect(() => {
    const k = kutu.current
    if (!a || !k) return
    k.showPopover()
    const r = a.capa.getClientRects()[0] ?? a.capa.getBoundingClientRect(), g = k.offsetWidth, y = k.offsetHeight, en = document.documentElement.clientWidth
    const ustte = r.bottom + y + 16 > innerHeight && r.top - y - 8 > 0
    k.style.setProperty('--x', `${Math.max(12, Math.min(r.left, en - g - 12)) + scrollX}px`)
    k.style.setProperty('--y', `${(ustte ? r.top - y - 8 : r.bottom + 8) + scrollY}px`)
    k.focus({ preventScroll: true })
  }, [a])
  const kapat = () => kutu.current?.hidePopover()
  const testte = pathname.startsWith('/coz/') || pathname.includes('/acik-uclu/')
  return (
    <div ref={kutu} popover="auto" className="terim-kutu" role="dialog" aria-label="Terim açıklaması" tabIndex={-1}
      onBeforeToggle={e => { if (e.newState === 'closed' && a) son.current = { capa: a.capa, an: performance.now() } }}
      onToggle={e => { if (e.newState === 'closed') setA(null) }}>
      {a?.idler.map(id => {
        const t = terim(id)
        return t && (
          <section key={id}>
            <h2>{t.tr}{t.en !== t.tr && <small lang="en">{t.en}</small>}</h2>
            <p>{t.aciklama}</p>
            <p><strong>Örnek:</strong> {t.ornek}</p>
            <p className="soluk">{t.kaynakYeri.belge ? `Kaynak: ${t.kaynakYeri.belge}` : `Kaynakta: slayt ${t.kaynakYeri.bolum}, PDF sayfası ${t.kaynakYeri.sayfa}`}</p>
            {t.konu && <Link to={`${t.konu.yol}#${t.konu.bolum}`} onClick={kapat} {...(testte ? { target: '_blank' } : {})}>Konu anlatımında oku{testte && ' (yeni sekme)'}</Link>}
          </section>
        )
      })}
      <button className="dugme sade" onClick={kapat}>Kapat</button>
    </div>
  )
}

/** Metin içindeki terim. Satır içinde bölünebilsin diye düğme öğesi değil, düğme rolünde span. */
export function TerimYazi({ id, children }: { id: string; children: ReactNode }) {
  const ac = (e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => { e.preventDefault(); e.stopPropagation(); kutuyuAc({ idler: [id], capa: e.currentTarget, fare: e.type === 'click' }) }
  return <span className="terim" role="button" tabIndex={0} aria-haspopup="dialog" onClick={ac} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') ac(e) }}>{children}</span>
}

/** Başlık, düğme ve bağlantı satırlarında terim adının yanındaki "?" düğmesi. */
export function TerimSoru({ metin }: { metin: string }) {
  const idler = useMemo(() => [...new Set(terimBul(metin).map(b => b.id))], [metin])
  if (!idler.length) return null
  return <button type="button" className="terim-soru" aria-haspopup="dialog" aria-label={`Terim açıklaması: ${idler.map(i => terim(i)!.tr).join(', ')}`} onClick={e => kutuyuAc({ idler, capa: e.currentTarget, fare: e.detail > 0 })}><span aria-hidden="true">?</span></button>
}

/** Ad ve yanındaki "?": düğme son sözcüğe bağlıdır, tek başına alt satıra düşmez. */
export function TerimliAd({ metin }: { metin: string }) {
  if (!terimBul(metin).length) return <>{metin}</>
  const n = metin.lastIndexOf(' ') + 1
  return <>{metin.slice(0, n)}<span className="bitisik">{metin.slice(n)}<TerimSoru metin={metin} /></span></>
}

// --- İşaretleme ---
const Isaret = createContext<Map<string, string[]>>(new Map())
/** Bir bölüm: verilen metinlerde her terim ilk geçtiği yerde işaretlenir. Listede olmayan metin düz kalır. */
export function TerimBolum({ metinler, children }: { metinler: (string | undefined)[]; children: ReactNode }) {
  const m = metinler.filter(x => x !== undefined), anahtar = m.join('\u0001')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dagilim = useMemo(() => terimDagit(m), [anahtar])
  return <Isaret value={dagilim}>{children}</Isaret>
}
const BOS: string[] = []
export const useIsaretli = (metin: string) => useContext(Isaret).get(metin) ?? BOS

/** Düz yazıyı terimleri işaretli olarak verir. */
export function isaretle(metin: string, izin: (id: string) => boolean): ReactNode[] {
  return parcala(metin, izin).map((p, n) => typeof p === 'string' ? p : <TerimYazi key={n} id={p.id}>{p.metin}</TerimYazi>)
}
export const DuzYazi = ({ children }: { children: string }) => <>{isaretle(children, birKez())}</>

/** Kullanıcının notu: temizlenmiş HTML'den React öğeleri üretir, HTML doğrudan basılmaz. */
const IZINLI = new Set(['h3', 'p', 'div', 'br', 'b', 'strong', 'ul', 'ol', 'li'])
export function NotMetni({ html }: { html: string }) {
  const izin = birKez()
  const cevir = (d: Node, n: number): ReactNode => {
    if (d.nodeType === Node.TEXT_NODE) return isaretle(d.textContent ?? '', izin)
    const ad = d.nodeName.toLowerCase()
    if (!IZINLI.has(ad)) return null
    if (ad === 'br') return <br key={n} />
    const Oge = ad as 'p', ic = [...d.childNodes].map(cevir)
    return <Oge key={n}>{...ic}</Oge>
  }
  return <>{[...new DOMParser().parseFromString(html, 'text/html').body.childNodes].map(cevir)}</>
}

/** Teste başlamadan önceki ekranlarda duran ortak anahtar. */
export function TerimAnahtari() {
  const acik = useTerimTercihi(), degis = useCallback((e: { target: HTMLInputElement }) => terimTercihiYaz(e.target.checked), [])
  if (!terimVar()) return null
  return (
    <div className="terim-ayar">
      <label className="secenek anahtar"><input type="checkbox" role="switch" checked={acik} onChange={degis} />Terim açıklamaları: <strong>{acik ? 'Açık' : 'Kapalı'}</strong></label>
      <p className="soluk">Açıklamalar bazı soruların cevabını ele verebilir.</p>
    </div>
  )
}
