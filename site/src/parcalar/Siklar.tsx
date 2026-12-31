import type { Cevap, KaynakYeri, Soru } from '../lib/tipler'
import { Metin } from './Metin'

const HARF = 'ABCDEFGH'
/** Bir sorunun ekranda göründüğü sırayla metinleri; terimler bu sırada ilk geçtikleri yerde işaretlenir. */
export const soruMetinleri = (s: Soru, sira: string[], soruda: boolean, aciklama: boolean) => [
  ...(soruda ? [s.soru] : []),
  ...sira.flatMap(id => { const x = s.siklar.find(y => y.id === id); return x ? [...(soruda ? [x.metin] : []), ...(aciklama && id !== s.dogru && x.aciklama ? [x.aciklama] : [])] : [] }),
  ...(aciklama ? [s.aciklama] : []),
]
/** goster: doğru cevap ve açıklamalar açık. sec yoksa şıklar yalnızca okunur. */
export function Siklar({ soru, sira, cevap, goster, sec }: { soru: Soru; sira: string[]; cevap?: Cevap; goster: boolean; sec?: (id: string) => void }) {
  return (
    <ol className="siklar" aria-label="Şıklar">
      {sira.map((id, n) => {
        const s = soru.siklar.find(x => x.id === id)
        if (!s) return null
        const secili = cevap?.secilen === id, dogru = soru.dogru === id
        const hal = goster ? (dogru ? 'dogru' : secili ? 'yanlis' : '') : secili ? 'secili' : ''
        const ic = (
          <>
            <span className="harf" aria-hidden="true">{goster && dogru ? '✓' : goster && secili ? '✕' : HARF[n]}</span>
            <span className="sik-metin" id={`sik-${soru.id}-${id}`}>
              <span className="gizli">{HARF[n]} şıkkı: </span><Metin satir>{s.metin}</Metin>
              {goster && (dogru || secili) && <strong className="sik-hal">{dogru ? (secili ? 'Doğru, senin cevabın' : 'Doğru cevap') : 'Senin cevabın, yanlış'}</strong>}
              {goster && !dogru && s.aciklama && <span className="sik-aciklama"><Metin satir>{s.aciklama}</Metin></span>}
            </span>
          </>
        )
        return <li key={id}><div className={`sik ${hal}`}>{!goster && sec && <button className="ortu" aria-pressed={secili} aria-labelledby={`sik-${soru.id}-${id}`} onClick={() => sec(id)} />}{ic}</div></li>
      })}
    </ol>
  )
}
export function Kaynakta({ yer: { bolum, sayfa, belge } }: { yer: KaynakYeri }) {
  if (belge) return <p className="kaynak-yeri">Kaynak: {belge}</p>
  return <p className="kaynak-yeri">Kaynakta: {[bolum && `slayt ${bolum}`, sayfa && `PDF sayfası ${sayfa}`].filter(Boolean).join(', ')}</p>
}
export function Aciklama({ soru }: { soru: Soru }) {
  return (
    <section className="aciklama" aria-label="Açıklama">
      <h2>Neden?</h2>
      <Metin>{soru.aciklama}</Metin>
      <Kaynakta yer={soru.kaynakYeri} />
    </section>
  )
}
