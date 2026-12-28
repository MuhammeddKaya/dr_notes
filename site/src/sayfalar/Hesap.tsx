import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Bulunamadi } from '../Uygulama'
import { cikisYap, hesabiSil, profilYaz, useDepo, verimiIndir, yedekYukle } from '../lib/depo'
import { supabase } from '../lib/supabase'
import { useBaslik } from '../parcalar/ortak'

const HATA: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  email_not_confirmed: 'Önce e-postana gelen bağlantıyla adresini doğrula.',
  user_already_exists: 'Bu e-postayla bir hesap var. Giriş yapmayı dene.',
  weak_password: 'Şifre çok zayıf. En az 8 karakterli, tahmin edilmesi zor bir şifre seç.',
  same_password: 'Yeni şifre eskisinden farklı olmalı.',
  over_email_send_rate_limit: 'Çok sık denendi. Birkaç dakika sonra yeniden dene.',
  over_request_rate_limit: 'Çok sık denendi. Birkaç dakika sonra yeniden dene.',
}
const cevir = (e: unknown) => HATA[(e as { code?: string })?.code ?? ''] ?? 'İşlem tamamlanamadı. Bağlantını kontrol edip yeniden dene.'

function Giris() {
  const [kip, setKip] = useState<'giris' | 'kayit' | 'sifre'>('giris')
  const [mesaj, setMesaj] = useState(''), [hata, setHata] = useState(''), [bekle, setBekle] = useState(false)
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget), email = String(f.get('eposta')).trim(), password = String(f.get('sifre') ?? '')
    setHata(''); setMesaj(''); setBekle(true)
    try {
      const a = supabase!.auth
      if (kip === 'giris') { const { error } = await a.signInWithPassword({ email, password }); if (error) throw error }
      else if (kip === 'kayit') {
        const { data, error } = await a.signUp({ email, password, options: { emailRedirectTo: location.origin + '/ayarlar' } })
        if (error) throw error
        if (!data.session) setMesaj('E-postana bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra giriş yapabilirsin.')
      } else {
        const { error } = await a.resetPasswordForEmail(email, { redirectTo: location.origin + '/sifre-yenile' })
        if (error) throw error
        setMesaj('Bu adresle bir hesap varsa şifre yenileme bağlantısı gönderildi.')
      }
    } catch (x) { setHata(cevir(x)) } finally { setBekle(false) }
  }
  const AD = { giris: 'Giriş yap', kayit: 'Kayıt ol', sifre: 'Yenileme bağlantısı gönder' }
  return (
    <section><h2>{kip === 'sifre' ? 'Şifreni yenile' : AD[kip]}</h2>
      <p className="soluk olcu">Giriş yapmadan da çözebilirsin. Hesabın olursa ilerlemen bütün cihazlarında aynı olur; bu cihazdaki ilerlemen hesabına aktarılır.</p>
      <form className="form" onSubmit={gonder}>
        <label className="alan">E-posta<input name="eposta" type="email" autoComplete="email" required /></label>
        {kip !== 'sifre' && <label className="alan">Şifre<input name="sifre" type="password" minLength={kip === 'kayit' ? 8 : undefined} autoComplete={kip === 'kayit' ? 'new-password' : 'current-password'} required />{kip === 'kayit' && <small>En az 8 karakter</small>}</label>}
        {hata && <p className="uyari" role="alert">{hata}</p>}{mesaj && <p role="status">{mesaj}</p>}
        <button className="dugme" disabled={bekle}>{AD[kip]}</button>
        <div className="arac-sira">
          {kip !== 'giris' && <button type="button" className="baglanti" onClick={() => setKip('giris')}>Giriş yap</button>}
          {kip !== 'kayit' && <button type="button" className="baglanti" onClick={() => setKip('kayit')}>Hesap oluştur</button>}
          {kip === 'giris' && <button type="button" className="baglanti" onClick={() => setKip('sifre')}>Şifremi unuttum</button>}
        </div>
      </form>
    </section>
  )
}

export function Ayarlar() {
  useBaslik(supabase ? 'Hesap' : 'Ayarlar')
  const { veri, kullanici } = useDepo(), p = veri.profil
  const [hata, setHata] = useState(''), [mesaj, setMesaj] = useState(''), dosya = useRef<HTMLInputElement>(null)
  const dene = async (f: () => Promise<string>) => { setHata(''); setMesaj(''); try { setMesaj(await f()) } catch (e) { setHata(e instanceof Error && !(e instanceof DOMException) ? e.message : 'İşlem tamamlanamadı. Cihazda yer olduğundan emin olup yeniden dene.') } }
  return (
    <>
      <h1>{supabase ? 'Hesap' : 'Ayarlar'}</h1>
      {supabase && !kullanici && <Giris />}
      {kullanici && <section><h2>Profil</h2>
        <div className="form"><label className="alan">Görünen ad<input key={p.ad} maxLength={80} autoComplete="nickname" defaultValue={p.ad} onBlur={e => { if (e.target.value !== p.ad) profilYaz({ ad: e.target.value }) }} /></label></div>
      </section>}
      <section><h2>Verilerin</h2>
        <p className="olcu">{kullanici ? `${kullanici.email} hesabına kaydediliyor.` : 'İlerlemen ve notların yalnızca bu cihazdaki tarayıcıda duruyor. Tarayıcı verilerini silersen kaybolur.'}</p>
        <p className="soluk olcu">İndirdiğin dosyada ilerlemen, notların ve görsellerin bulunur. Geri yüklediğinde şu anki kayıtların silinmez, dosyadakiler eklenir.</p>
        <div className="arac-sira">
          <button className="dugme sade" onClick={() => void dene(async () => { await verimiIndir(); return 'Yedek dosyan indirildi.' })}>Verilerimi indir</button>
          <button className="dugme sade" onClick={() => dosya.current?.click()}>Yedeği geri yükle</button>
          <input ref={dosya} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void dene(async () => { const s = await yedekYukle(f); return `Yedek yüklendi: ${s.test} test ve ${s.not} not eklendi veya güncellendi.` }) }} />
          {kullanici && <button className="dugme sade" onClick={() => void cikisYap()}>Çıkış yap</button>}
          {kullanici && <button className="dugme sade tehlike" onClick={() => { if (confirm('Hesabın, bütün ilerlemen ve notların kalıcı olarak silinecek. Bu geri alınamaz. Silinsin mi?')) hesabiSil().catch(e => setHata(cevir(e))) }}>Hesabımı sil</button>}
        </div>
        {mesaj && <p role="status">{mesaj}</p>}{hata && <p className="uyari" role="alert">{hata}</p>}
      </section>
    </>
  )
}

export function SifreYenile() {
  useBaslik('Yeni şifre')
  const { kullanici, hazir } = useDepo()
  const [hata, setHata] = useState(''), [bitti, setBitti] = useState(false)
  if (!supabase) return <Bulunamadi />
  if (!hazir) return <p className="bos" role="status">Yükleniyor…</p>
  if (bitti) return <div className="bos"><h1>Şifren değişti</h1><Link className="dugme" to="/">Derslere dön</Link></div>
  if (!kullanici) return <div className="bos"><h1>Bağlantı geçersiz</h1><p>Süresi dolmuş veya başka bir tarayıcıda açılmış olabilir. Yeni bir bağlantı iste.</p><Link className="dugme" to="/ayarlar">Hesap sayfasına git</Link></div>
  return (
    <><h1>Yeni şifre belirle</h1>
      <form className="form" onSubmit={async e => { e.preventDefault(); setHata(''); const { error } = await supabase!.auth.updateUser({ password: String(new FormData(e.currentTarget).get('sifre')) }); if (error) setHata(cevir(error)); else setBitti(true) }}>
        <label className="alan">Yeni şifre<input name="sifre" type="password" minLength={8} autoComplete="new-password" required /><small>En az 8 karakter</small></label>
        {hata && <p className="uyari" role="alert">{hata}</p>}<button className="dugme">Şifreyi değiştir</button>
      </form></>
  )
}
