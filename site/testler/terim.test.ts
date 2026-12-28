import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { birlestir, bosVeri } from '../src/lib/birlestir'
import { bosDeneme, konuDurumlari, sureMetni } from '../src/lib/hesap'
import { birKez, parcala, terimBul, terimDagit, terimleriKur } from '../src/lib/terim'
import type { Deneme } from '../src/lib/tipler'

const bul = (s: string) => terimBul(s).map(b => `${b.id}:${s.slice(b.bas, b.son)}`)
beforeAll(() => terimleriKur(JSON.parse(readFileSync('../icerik/bilgisayar/terimler.json', 'utf8')).terimler))

describe('terim tanıma', () => {
  it.each([
    ["round-robin'de sıra", ["round-robin:round-robin'de"]], ['Round-robin genellikle', ['round-robin:Round-robin']],
    ['hazır kuyruğunda bekler', ['hazir-kuyrugu:hazır kuyruğunda']], ['Hazır kuyruktaki', ['hazir-kuyrugu:Hazır kuyruktaki']],
    ['İplikler ve ipliğin', ['iplik:İplikler', 'iplik:ipliğin']], ['AÇLIK riski, açlığı önler', ['aclik:AÇLIK', 'aclik:açlığı']],
    ['tamamlanma süreleri', ['tamamlanma:tamamlanma süreleri']], ['konvoy etkisinden', ['konvoy:konvoy etkisinden']],
    ['zaman dilimlerini', ['zaman-dilimi:zaman dilimlerini']], ['CPU patlamalarının', ['cpu-patlamasi:CPU patlamalarının']],
    ['çok düzeyli geri beslemeli kuyruğa', ['mlfq:çok düzeyli geri beslemeli kuyruğa']], ["I/O'ya bağımlı prosesler", ["io-bagimli:I/O'ya bağımlı prosesler"]],
    ['nonpreemptive düzen', ['nonpreemptive:nonpreemptive']], ["FCFS'nin", ["fcfs:FCFS'nin"]], ["RM’nin", ['rm:RM’nin']],
  ])('%s', (s, b) => expect(bul(s)).toEqual(b))
  it('benzer sözcükleri terim saymaz', () => { for (const s of ['prosesör', 'karma', 'program', 'iplikçi', 'fifocu', 'smplar', 'Merm']) expect(bul(s), s).toEqual([]) })
  it('bölümde yalnızca ilk geçişi verir; kod ve formüle bakmaz', () => {
    const m = terimDagit(['`FCFS` ve $RM$ **açlık**', "Açlık ve round-robin'de", 'round-robin'])
    expect([...m.values()]).toEqual([['aclik'], ['round-robin'], []])
  })
  it('parçalar birleşince özgün metni verir', () => {
    const s = "İki iplik, İPLİK ve round-robin'de açlık."
    expect(parcala(s, birKez()).map(p => typeof p === 'string' ? p : p.metin).join('')).toBe(s)
    expect(parcala(s, birKez()).filter(p => typeof p !== 'string')).toHaveLength(3)
  })
})

const d = (ek: Partial<Deneme>): Deneme => ({ id: 'd', testId: 't', tur: 'test', baslik: 't', mod: 'calisma', baslangic: '2026-01-01T00:00:00Z', bitis: '2026-01-01T01:00:00Z', puan: 0, sira: [], konum: 0, gecenMs: 0, sinirMs: null, cevaplar: {}, guncel: '2026-01-01T00:00:00Z', ...ek })
const c = (secilen: string | null, dogru = false) => ({ surum: 1, secilen, dogru, sureMs: 1, zaman: '2026-01-01T00:00:00Z' })
describe('boş kayıtlar', () => {
  it('hiç cevap verilmemiş çalışma testi boştur, süresi dolan sınav değildir', () => {
    expect(bosDeneme(d({ cevaplar: { s1: c(null) } }))).toBe(true); expect(bosDeneme(d({}))).toBe(true)
    expect(bosDeneme(d({ mod: 'sinav', cevaplar: { s1: c(null) } }))).toBe(false); expect(bosDeneme(d({ cevaplar: { s1: c('a') } }))).toBe(false)
  })
  it('boşlar cevap sayılmaz ve 5 eşiğine katılmaz', () => {
    const v = bosVeri(), s = ['1', '2', '3', '4', '5', '6'].map(id => ({ id, surum: 1, konu: 'K' }))
    v.denemeler.d = d({ cevaplar: { 1: c('a', true), 2: c(null), 3: c(null), 4: c(null), 5: c(null), 6: c(null) } })
    expect(konuDurumlari(v, s)[0]).toMatchObject({ cevap: 1, bos: 5, oran: null })
  })
  it('cihazda silinen deneme birleştirmede geri gelmez', () => {
    const a = { ...bosVeri(), kirli: ['x:d'] }, b = { ...bosVeri(), denemeler: { d: d({}) } }
    expect(birlestir(a, b).denemeler).toEqual({})
  })
  it('süre okunur yazılır', () => { expect(sureMetni(97_000)).toBe('1 dk 37 sn'); expect(sureMetni(0)).toBe('0 sn'); expect(sureMetni(3_600_000)).toBe('1 sa') })
})
