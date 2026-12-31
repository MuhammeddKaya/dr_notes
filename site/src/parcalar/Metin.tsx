import { useMemo } from 'react'
import DOMPurify from 'dompurify'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import type { Blok, Gorsel } from '../lib/tipler'
import { parcala } from '../lib/terim'
import { TerimYazi, useIsaretli } from './Terim'

const uzunluk = (d: any): number => d.type === 'text' ? d.value.length : [d.properties?.className].flat().includes('katex-mathml') ? 0 : (d.children ?? []).reduce((n: number, c: any) => n + uzunluk(c), 0)
/** "$P_1$'in" gibi yazımda formül ile eki satır sonunda ayrılmasın. Uzun formül bölünebilmeli, yoksa telefonda taşar. */
function ekiBirlestir() {
  const gez = (d: any) => {
    for (let i = 0; i < (d.children?.length ?? 0); i++) {
      const a = d.children[i], b = d.children[i + 1]
      const ek = b?.type === 'text' && [a.properties?.className].flat().includes('katex') && uzunluk(a) <= 20 && /^['’]\p{L}+/u.exec(b.value)
      if (ek) {
        b.value = b.value.slice(ek[0].length)
        d.children[i] = { type: 'element', tagName: 'span', properties: { className: ['bitisik'] }, children: [a, { type: 'text', value: ek[0] }] }
      } else gez(a)
    }
  }
  return gez
}
/** İzin verilen terimleri ilk geçtikleri yerde işaretler; kod, formül ve bağlantılara dokunmaz. */
function terimIsaretle({ idler }: { idler: string[] }) {
  return (kok: any) => {
    const kalan = new Set(idler), izin = (id: string) => kalan.delete(id)
    const gez = (d: any) => {
      if (!kalan.size || !d.children || ['code', 'pre', 'a'].includes(d.tagName) || [d.properties?.className].flat().some((c: unknown) => /^(katex|bitisik)/.test(String(c)))) return
      d.children = d.children.flatMap((c: any) => {
        if (c.type !== 'text') { gez(c); return [c] }
        return parcala(c.value, izin).map(p => typeof p === 'string' ? { type: 'text', value: p } : { type: 'element', tagName: 'terim', properties: { id: p.id }, children: [{ type: 'text', value: p.metin }] })
      })
    }
    gez(kok)
  }
}
// Önce temizle, sonra formül ve kodu çiz: içerikten gelen HTML ekrana ulaşmaz.
const sema = { ...defaultSchema, attributes: { ...defaultSchema.attributes, code: [['className', /^language-./, 'math-inline', 'math-display']] } } as typeof defaultSchema
// Bileşenler sabit durmalı: her çizimde yeniden tanımlanırsa süre sayacı işledikçe
// terimler ve tablolar baştan oluşur, klavye odağı ve yatay kaydırma kaybolur.
const TAM = {
  table: ({ node: _, ...p }: any) => <div className="kaydir" tabIndex={0} role="region" aria-label="Tablo"><table {...p} /></div>,
  terim: ({ id, children: c }: any) => <TerimYazi id={id}>{c}</TerimYazi>,
} as Components
const SATIR = { ...TAM, p: ({ children: c }) => <>{c}</> } as Components
/** "2. adımda..." diye başlayan cümle liste maddesi değildir: sıra sayısından sonra küçük harf gelirse nokta düz yazıdır. */
const siraSayisi = (m: string) => m.replace(/^( {0,3}\d+)\. (?=[a-zçğıöşü])/gm, '$1\\. ')
export function Metin({ children, satir }: { children: string; satir?: boolean }) {
  const idler = useIsaretli(children)
  return useMemo(() => (
    <Markdown
      remarkPlugins={[[remarkGfm, { singleTilde: false }], remarkMath]}
      rehypePlugins={[[rehypeSanitize, sema], [rehypeKatex, { trust: false }], ekiBirlestir, [rehypeHighlight, { detect: false }], [terimIsaretle, { idler }]]}
      components={satir ? SATIR : TAM}
    >{siraSayisi(children)}</Markdown>
  ), [children, satir, idler])
}

export function Sekil({ gorsel }: { gorsel: Gorsel }) {
  const svg = useMemo(() => DOMPurify.sanitize(gorsel.svg, { USE_PROFILES: { svg: true }, FORBID_TAGS: ['style', 'image', 'a'], FORBID_ATTR: ['style', 'href', 'xlink:href'] }), [gorsel.svg])
  return <div className="sekil" role="img" aria-label={gorsel.alt} dangerouslySetInnerHTML={{ __html: svg }} />
}
export const Govde = ({ metin, gorsel }: { metin: string; gorsel?: Gorsel }) => <div className="soru-metin"><Metin>{metin}</Metin>{gorsel && <Sekil gorsel={gorsel} />}</div>
export const Bloklar = ({ bloklar }: { bloklar: Blok[] }) => <div className="yazi">{bloklar.map((b, n) => <div key={n} className={b.ekBilgi && 'ek-bilgi'}>{b.ekBilgi && <p className="ek-ad">Kaynak dışı ek bilgi</p>}{b.metin && <Metin>{b.metin}</Metin>}{b.gorsel && <Sekil gorsel={b.gorsel} />}{b.ekBilgi && <p className="kaynak-yeri">Bu ek bilginin kaynağı: {b.ekBilgi.url ? <a href={b.ekBilgi.url} target="_blank" rel="noreferrer">{b.ekBilgi.kaynak}</a> : b.ekBilgi.kaynak}</p>}</div>)}</div>
