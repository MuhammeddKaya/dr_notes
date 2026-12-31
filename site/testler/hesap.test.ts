import { describe, expect, it } from 'vitest'
import { dengeliSec, gun, hakimiyet, konuDurumlari, konuGruplari, sonCevaplar, sureYaz, tekrarGuncelle } from '../src/lib/hesap'
import { birlestir, bosVeri } from '../src/lib/birlestir'
import type { Cevap, Deneme } from '../src/lib/tipler'

const c = (dogru: boolean, zaman: string, surum = 1): Cevap => ({ surum, secilen: 'a', dogru, sureMs: 1, zaman })
const deneme = (id: string, cevaplar: Record<string, Cevap>, ek: Partial<Deneme> = {}): Deneme => ({
  id, testId: 't', tur: 'test', baslik: 't', mod: 'calisma', baslangic: '2026-01-01T00:00:00Z', bitis: null, puan: null,
  sira: [], konum: 0, gecenMs: 0, sinirMs: null, cevaplar, guncel: '2026-01-01T00:00:00Z', ...ek,
})

describe('aralıklı tekrar', () => {
  it('aralık 1, 3, 7, 16, 35 diye uzar, 35te kalır, yanlışta 1e döner', () => {
    let t = new Date(2026, 0, 1, 23, 30)
    let d = tekrarGuncelle(undefined, false, t)!
    expect(d).toMatchObject({ aralik: 1, sonraki: '2026-01-02', sonDogru: false })
    for (const a of [3, 7, 16, 35, 35]) {
      const [y, m, g] = d.sonraki.split('-').map(Number); t = new Date(y, m - 1, g, 0, 5)
      d = tekrarGuncelle(d, true, t)!
      expect(d.aralik).toBe(a); expect(d.sonraki).toBe(gun(t, a))
    }
    expect(tekrarGuncelle(d, false, t)!.aralik).toBe(1)
  })
  it('günü gelmeden doğru cevap aralığı uzatmaz', () => {
    const t = new Date(2026, 0, 1), d = tekrarGuncelle(undefined, false, t)!
    expect(tekrarGuncelle(d, true, t)).toMatchObject({ aralik: 1, sonraki: '2026-01-02', sonDogru: true })
  })
  it('hiç yanlış yapılmamış soru listeye girmez', () => expect(tekrarGuncelle(undefined, true)).toBeNull())
})

describe('konu grupları', () => {
  it('ünite sırasını korur, ünite içinde müfredat sırasını izler, listede olmayanı sona koyar', () => {
    const s = (...k: string[]) => [{ id: 't', baslik: 't', sorular: k.map((konu, i) => ({ id: konu + i, surum: 1, konu })) }]
    const g = konuGruplari({ id: 'd', ad: 'd', mufredat: ['Z', 'B', 'A'], kaynaklar: [{ id: 'k', ad: 'k', uniteler: [{ id: 'u01', ad: '1', testler: s('Yok', 'A', 'Z', 'A') }, { id: 'u02', ad: '2', testler: [] }, { id: 'u03', ad: '3', testler: s('B') }] }] })
    expect(g.map(x => [x.anahtar, x.konular.map(k => k.konu)])).toEqual([['k/u01', ['Z', 'A', 'Yok']], ['k/u03', ['B']]])
    expect(g[0].konular[1].sorular).toHaveLength(2)
  })
})

describe('hâkimiyet', () => {
  const sorular = [{ id: 's1', surum: 1, konu: 'A' }, { id: 's2', surum: 2, konu: 'A' }, { id: 's3', surum: 1, konu: 'B' }]
  it('son cevabı esas alır, eski sürümü ve bitmemiş sınavı saymaz', () => {
    const v = bosVeri()
    v.denemeler = {
      d1: deneme('d1', { s1: c(false, '2026-01-01T10:00:00Z'), s2: c(true, '2026-01-01T10:00:00Z', 1) }),
      d2: deneme('d2', { s1: c(true, '2026-01-02T10:00:00Z') }),
      d3: deneme('d3', { s3: c(true, '2026-01-03T10:00:00Z') }, { mod: 'sinav' }),
    }
    expect(hakimiyet(sorular, sonCevaplar(v))).toMatchObject({ dogru: 1, toplam: 3 })
    v.denemeler.d3.bitis = '2026-01-03T11:00:00Z'
    expect(hakimiyet(sorular, sonCevaplar(v)).dogru).toBe(2)
  })
  it('5ten az cevapta oran vermez', () => {
    const v = bosVeri()
    for (let i = 0; i < 4; i++) v.denemeler['d' + i] = deneme('d' + i, { s1: c(i > 0, `2026-01-0${i + 1}T10:00:00Z`) })
    expect(konuDurumlari(v, sorular).find(k => k.konu === 'A')).toMatchObject({ cevap: 4, oran: null })
    v.denemeler.d9 = deneme('d9', { s1: c(true, '2026-01-09T10:00:00Z') })
    expect(konuDurumlari(v, sorular).find(k => k.konu === 'A')!.oran).toBe(0.8)
  })
})

it('dengeli seçim konuları eşit dağıtır ve tekrar etmez', () => {
  const s = ['A', 'B', 'C'].flatMap(k => Array.from({ length: 10 }, (_, i) => ({ id: k + i, surum: 1, konu: k })))
  const x = dengeliSec(s, 9)
  expect(new Set(x).size).toBe(9)
  for (const k of 'ABC') expect(x.filter(i => i.startsWith(k)).length).toBe(3)
  expect(dengeliSec(s, 100).length).toBe(30)
})
it('birleştirmede yeni olan kazanır, gönderilecekler korunur', () => {
  const a = bosVeri(), b = bosVeri()
  a.denemeler.d = deneme('d', {}, { konum: 1, guncel: '2026-01-02T00:00:00+00:00' }); a.kirli = ['d:d']
  b.denemeler.d = deneme('d', {}, { konum: 5, guncel: '2026-01-01T00:00:00.000Z' }); b.kirli = ['p']
  expect(birlestir(a, b).denemeler.d.konum).toBe(1); expect(birlestir(b, a).denemeler.d.konum).toBe(1)
  expect(birlestir(a, b).kirli).toEqual(['d:d', 'p'])
})
it('gün ve süre', () => {
  expect(sureYaz(65_000)).toBe('1:05'); expect(sureYaz(3_661_000)).toBe('1:01:01')
})
