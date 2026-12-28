import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { DenemeTuru, Mod } from '../lib/tipler'
import { denemeBaslat } from '../lib/depo'
import { sorulariYukle } from '../lib/icerik'
import { useKatalog } from '../Uygulama'
import { TerimSoru } from './Terim'

export function useBaslik(b: string) { useEffect(() => { document.title = b ? `${b} | Yeterlilik` : 'Yeterlilik' }, [b]) }

export function Cubuk({ oran, etiket }: { oran: number; etiket: string }) {
  const y = Math.round(oran * 100)
  return (
    <div className="cubuk">
      <div className="cubuk-yol" role="progressbar" aria-label={etiket} aria-valuenow={y} aria-valuemin={0} aria-valuemax={100}><span style={{ inlineSize: `${y}%` }} /></div>
      <span className="cubuk-yazi">%{y}</span>
    </div>
  )
}

export function useBaslat() {
  const katalog = useKatalog(), git = useNavigate()
  const [hata, setHata] = useState('')
  const baslat = async (p: { idler: string[]; tur: DenemeTuru; baslik: string; mod: Mod; testId?: string; sinirMs?: number }) => {
    setHata('')
    try {
      const m = await sorulariYukle(katalog, p.idler)
      if (!m.size) return setHata('Bu sorular artık yayında değil.')
      git('/coz/' + denemeBaslat({ ...p, sorular: [...m.values()] }))
    } catch { setHata('Sorular yüklenemedi. Bağlantını kontrol edip yeniden dene.') }
  }
  return { baslat, hata: hata && <p className="uyari" role="alert">{hata}</p> }
}

export const Taslak = () => <span className="taslak">Taslak</span>

export const tarihYaz = (s: string) => new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Tıklanınca sayfaya götüren satır; terim adının yanındaki "?" ayrı bir düğmedir. */
export function Satir({ ad, alt, ek, sag, to, onClick }: { ad: string; alt?: ReactNode; ek?: ReactNode; sag?: ReactNode; to?: string; onClick?: () => void }) {
  return (
    <div className="satir tiklanir">
      {to !== undefined ? <Link className="ortu" to={to} aria-label={ad} /> : <button className="ortu" aria-label={ad} onClick={onClick} />}
      <span className="satir-ad">{ad}<TerimSoru metin={ad} />{ek}{alt && <small>{alt}</small>}</span>{sag}
    </div>
  )
}
