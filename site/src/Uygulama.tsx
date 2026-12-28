import { createContext, lazy, Suspense, useContext, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import type { Katalog } from './lib/tipler'
import { katalogYukle, terimleriYukle } from './lib/icerik'
import { terimleriKur } from './lib/terim'
import { TerimKutusu } from './parcalar/Terim'
import { useDepo, type EsitDurumu } from './lib/depo'
import { supabase } from './lib/supabase'
import { Ana } from './sayfalar/Ana'
import { DersSayfasi, KaynakSayfasi, UniteSayfasi } from './sayfalar/Icerik'
import { Tekrar } from './sayfalar/Tekrar'
import { KarmaDeneme } from './sayfalar/KarmaDeneme'
import { Ilerleme } from './sayfalar/Ilerleme'
import { Ayarlar, SifreYenile } from './sayfalar/Hesap'

// Formül ve kod renklendirme kitaplıkları yalnızca soru ekranında yüklenir.
const Coz = lazy(() => import('./sayfalar/Coz'))
const Sonuc = lazy(() => import('./sayfalar/Sonuc'))
const KonuSayfasi = lazy(() => import('./sayfalar/KonuSayfasi'))
const AcikUnite = lazy(() => import('./sayfalar/AcikUclu').then(m => ({ default: m.AcikUnite })))
const AcikCoz = lazy(() => import('./sayfalar/AcikUclu').then(m => ({ default: m.AcikCoz })))

const KatalogBaglam = createContext<Katalog>({ alanlar: [] })
export const useKatalog = () => useContext(KatalogBaglam)

const ESIT: Record<EsitDurumu, string> = {
  yerel: '', bekliyor: 'Kaydediliyor', tamam: 'Hesabına kaydedildi',
  cevrimdisi: 'Çevrimdışı, cihaza kaydedildi', hata: 'Cihaza kaydedildi, hesaba yeniden denenecek',
}

function TemaDugmesi() {
  const sistem = () => matchMedia('(prefers-color-scheme: dark)').matches
  const [koyu, setKoyu] = useState(() => { const t = document.documentElement.dataset.tema; return t ? t === 'koyu' : sistem() })
  const degis = () => {
    const y = !koyu
    setKoyu(y)
    document.documentElement.dataset.tema = y ? 'koyu' : 'acik'
    try { localStorage.setItem('yeterlilik:tema', y ? 'koyu' : 'acik') } catch { /* gizli pencere */ }
  }
  return (
    <button className="simge-dugme" onClick={degis} aria-label={koyu ? 'Açık temaya geç' : 'Koyu temaya geç'}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {koyu ? <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></> : <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />}
      </svg>
    </button>
  )
}

export function Uygulama() {
  const [katalog, setKatalog] = useState<Katalog | null>(null)
  const [hata, setHata] = useState(false)
  const { esit } = useDepo()
  const { pathname } = useLocation()
  const yukle = () => { setHata(false); Promise.all([katalogYukle(), terimleriYukle()]).then(([k, t]) => { terimleriKur(t); setKatalog(k) }, () => setHata(true)) }
  useEffect(yukle, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <a className="atla" href="#icerik">İçeriğe geç</a>
      <header className="ust">
        <div className="ust-ic">
          <Link to="/" className="marka">Yeterlilik</Link>
          <nav aria-label="Ana menü">
            <NavLink to="/" end>Dersler</NavLink>
            <NavLink to="/tekrar">Tekrar</NavLink>
            <NavLink to="/deneme">Deneme</NavLink>
            <NavLink to="/ilerleme">İlerleme</NavLink>
            <NavLink to="/ayarlar">{supabase ? 'Hesap' : 'Ayarlar'}</NavLink>
          </nav>
          <TemaDugmesi />
        </div>
        {ESIT[esit] && <p className="esit" role="status">{ESIT[esit]}</p>}
      </header>
      <main id="icerik" tabIndex={-1}>
        {hata ? <div className="bos"><p>Dersler yüklenemedi. Bağlantını kontrol edip yeniden dene.</p><button className="dugme" onClick={yukle}>Yeniden dene</button></div>
          : !katalog ? <p className="bos" role="status">Yükleniyor…</p>
          : (
            <KatalogBaglam value={katalog}>
              <Suspense fallback={<p className="bos" role="status">Yükleniyor…</p>}>
                <Routes>
                  <Route path="/" element={<Ana />} />
                  <Route path="/ders/:alan/:ders" element={<DersSayfasi />} />
                  <Route path="/ders/:alan/:ders/:kaynak/:sekme?" element={<KaynakSayfasi />} />
                  <Route path="/ders/:alan/:ders/:kaynak/test/:unite" element={<UniteSayfasi />} />
                  <Route path="/ders/:alan/:ders/:kaynak/konu/:unite" element={<KonuSayfasi />} />
                  <Route path="/ders/:alan/:ders/:kaynak/acik-uclu/:unite" element={<AcikUnite />} />
                  <Route path="/ders/:alan/:ders/:kaynak/acik-uclu/:unite/:soru" element={<AcikCoz />} />
                  <Route path="/coz/:id" element={<Coz />} />
                  <Route path="/sonuc/:id" element={<Sonuc />} />
                  <Route path="/tekrar" element={<Tekrar />} />
                  <Route path="/deneme" element={<KarmaDeneme />} />
                  <Route path="/ilerleme" element={<Ilerleme />} />
                  <Route path="/ayarlar" element={<Ayarlar />} />
                  <Route path="/sifre-yenile" element={<SifreYenile />} />
                  <Route path="*" element={<Bulunamadi />} />
                </Routes>
              </Suspense>
            </KatalogBaglam>
          )}
      </main>
      <TerimKutusu />
    </>
  )
}
export function Bulunamadi() {
  return <div className="bos"><h1>Bu sayfa bulunamadı</h1><p>Adres değişmiş olabilir. Testlerin hepsine dersler sayfasından ulaşabilirsin.</p><Link className="dugme" to="/">Derslere dön</Link></div>
}
