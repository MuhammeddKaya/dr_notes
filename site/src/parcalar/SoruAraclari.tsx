import { useRef, useState } from 'react'
import type { Soru } from '../lib/tipler'
import { hataBildir, isaretle, useDepo } from '../lib/depo'

export function SoruAraclari({ soru, isaretsiz }: { soru: Pick<Soru, 'id' | 'surum'>; isaretsiz?: boolean }) {
  const { veri, kullanici } = useDepo()
  const i = veri.isaretler[soru.id]
  const isaretli = !!i && !i.silindi
  const pencere = useRef<HTMLDialogElement>(null)
  const [metin, setMetin] = useState('')
  const [bitti, setBitti] = useState(false)
  return (
    <div className="araclar">
      <div className="arac-sira">
        {!isaretsiz && <button className="dugme sade" aria-pressed={isaretli} onClick={() => isaretle(soru.id, { silindi: isaretli })}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill={isaretli ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M6 3h12v18l-6-4.5L6 21Z" /></svg>
          {isaretli ? 'İşaretlendi' : 'İşaretle'}
        </button>}
        <button className="dugme sade" onClick={() => { setBitti(false); pencere.current?.showModal() }}>Bu soruda hata var</button>
      </div>
      {isaretli && !isaretsiz && (
        <label className="alan">Kişisel not
          <textarea key={soru.id} rows={2} maxLength={4000} defaultValue={i.not} onBlur={e => { if (e.target.value !== i.not) isaretle(soru.id, { not: e.target.value }) }} />
        </label>
      )}
      <dialog ref={pencere} aria-labelledby="hata-baslik">
        <h2 id="hata-baslik">Hata bildir</h2>
        {bitti ? (
          <><p role="status">{kullanici ? 'Teşekkürler, bildirimin kaydedildi.' : 'Bildirimin bu cihazda saklandı. Henüz bir hesaba bağlı olmadığı için bize ulaşmadı.'}</p>
            <button className="dugme" onClick={() => pencere.current?.close()}>Kapat</button></>
        ) : (
          <form onSubmit={e => { e.preventDefault(); if (metin.trim()) { hataBildir(soru, metin.trim()); setMetin(''); setBitti(true) } }}>
            <label className="alan">Yanlış olan ne?
              <textarea required rows={4} maxLength={2000} value={metin} onChange={e => setMetin(e.target.value)} />
            </label>
            <div className="arac-sira"><button className="dugme">Bildir</button><button type="button" className="dugme sade" onClick={() => pencere.current?.close()}>Vazgeç</button></div>
          </form>
        )}
      </dialog>
    </div>
  )
}
