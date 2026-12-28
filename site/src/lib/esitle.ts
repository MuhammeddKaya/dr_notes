import type { SupabaseClient } from '@supabase/supabase-js'
import type { AcikCevap, Cevap, Deneme, Veri } from './tipler'
import { bosVeri } from './birlestir'

const SAYFA = 1000 // PostgREST tek istekte en çok bu kadar satır verir

async function hepsi(sb: SupabaseClient, tablo: string, sira: string[]): Promise<any[]> {
  const sonuc: any[] = []
  for (let i = 0; ; i += SAYFA) {
    let q = sb.from(tablo).select('*')
    for (const s of sira) q = q.order(s)
    const { data, error } = await q.range(i, i + SAYFA - 1)
    if (error) throw error
    sonuc.push(...data)
    if (data.length < SAYFA) return sonuc
  }
}

export async function sunucudanAl(sb: SupabaseClient): Promise<Veri> {
  const [p, d, c, t, i, a] = await Promise.all([
    hepsi(sb, 'profiller', ['kullanici_id']), hepsi(sb, 'denemeler', ['id']), hepsi(sb, 'cevaplar', ['deneme_id', 'soru_id']),
    hepsi(sb, 'soru_durumu', ['soru_id']), hepsi(sb, 'isaretler', ['soru_id']), hepsi(sb, 'acik_cevaplar', ['id']),
  ])
  const v = bosVeri()
  if (p[0]) v.profil = { ad: p[0].gorunen_ad, guncel: p[0].guncellendi }
  for (const x of d) {
    v.denemeler[x.id] = {
      id: x.id, testId: x.test_id, tur: x.tur, baslik: x.baslik, mod: x.mod, baslangic: x.baslangic, bitis: x.bitis,
      puan: x.puan === null ? null : Number(x.puan), ...x.durum, cevaplar: {}, guncel: x.guncellendi,
    } as Deneme
  }
  for (const x of c) {
    const cevap: Cevap = { surum: x.soru_surum, secilen: x.secilen, dogru: x.dogru, sureMs: x.sure_ms, zaman: x.zaman }
    if (v.denemeler[x.deneme_id]) v.denemeler[x.deneme_id].cevaplar[x.soru_id] = cevap
  }
  for (const x of t) v.tekrar[x.soru_id] = { aralik: x.aralik_gun, sonraki: x.sonraki_tekrar, sonDogru: x.son_dogru, guncel: x.guncellendi }
  for (const x of i) v.isaretler[x.soru_id] = { not: x.kisisel_not, silindi: x.silindi, guncel: x.guncellendi }
  for (const x of a) {
    v.acik[x.id] = {
      id: x.id, soruId: x.soru_id, surum: x.soru_surum, metin: x.metin, acildi: x.acildi, puanlar: x.puanlar ?? {},
      puan: x.puan === null ? null : Number(x.puan), sureMs: x.sure_ms, terim: x.terim, olusturuldu: x.olusturuldu, guncel: x.guncellendi,
    } satisfies AcikCevap
  }
  return v
}

/** Bekleyen kayıtları gönderir. Hepsi upsert olduğu için yarıda kesilirse yeniden gönderilebilir. */
export async function sunucuyaGonder(sb: SupabaseClient, kullanici: string, v: Veri, kirli: string[]) {
  const sec = (o: string) => kirli.filter(k => k.startsWith(o + ':')).map(k => k.slice(2))
  const yaz = async (tablo: string, satirlar: object[], anahtar: string, yoksay = false) => {
    for (let i = 0; i < satirlar.length; i += 500) {
      const { error } = await sb.from(tablo).upsert(satirlar.slice(i, i + 500), { onConflict: anahtar, ignoreDuplicates: yoksay })
      if (error) throw error
    }
  }
  const k = { kullanici_id: kullanici }
  if (kirli.includes('p')) await yaz('profiller', [{ ...k, gorunen_ad: v.profil.ad, guncellendi: v.profil.guncel }], 'kullanici_id')
  const silinen = sec('x')
  if (silinen.length) { const { error } = await sb.from('denemeler').delete().in('id', silinen); if (error) throw error }
  const d = sec('d').map(id => v.denemeler[id]).filter(Boolean)
  // Önce cevaplar sonra deneme gönderilseydi yabancı anahtar engellerdi; sıra önemli.
  await yaz('denemeler', d.map(x => ({
    ...k, id: x.id, test_id: x.testId, tur: x.tur, baslik: x.baslik, mod: x.mod, baslangic: x.baslangic, bitis: x.bitis, puan: x.puan,
    durum: { sira: x.sira, konum: x.konum, gecenMs: x.gecenMs, sinirMs: x.sinirMs, terim: x.terim }, guncellendi: x.guncel,
  })), 'id')
  await yaz('cevaplar', d.flatMap(x => Object.entries(x.cevaplar).map(([soru, c]) => ({
    ...k, deneme_id: x.id, soru_id: soru, soru_surum: c.surum, secilen: c.secilen, dogru: c.dogru, sure_ms: Math.round(c.sureMs), zaman: c.zaman,
  }))), 'deneme_id,soru_id')
  await yaz('soru_durumu', sec('t').filter(id => v.tekrar[id]).map(id => { const x = v.tekrar[id]; return { ...k, soru_id: id, aralik_gun: x.aralik, sonraki_tekrar: x.sonraki, son_dogru: x.sonDogru, guncellendi: x.guncel } }), 'kullanici_id,soru_id')
  await yaz('isaretler', sec('i').filter(id => v.isaretler[id]).map(id => { const x = v.isaretler[id]; return { ...k, soru_id: id, kisisel_not: x.not, silindi: x.silindi, guncellendi: x.guncel } }), 'kullanici_id,soru_id')
  await yaz('acik_cevaplar', sec('a').filter(id => v.acik[id]).map(id => { const x = v.acik[id]; return { ...k, id, soru_id: x.soruId, soru_surum: x.surum, metin: x.metin, acildi: x.acildi, puanlar: x.puanlar, puan: x.puan, sure_ms: Math.round(x.sureMs), terim: !!x.terim, olusturuldu: x.olusturuldu, guncellendi: x.guncel } }), 'id')
  for (const id of sec('b')) {
    const x = v.bildirimler[id]
    if (!x) continue
    const { error } = await sb.from('hata_bildirimleri').insert({ ...k, id, soru_id: x.soruId, soru_surum: x.surum, aciklama: x.aciklama, olusturuldu: x.zaman })
    if (error && error.code !== '23505') throw error // 23505: daha önce ulaşmış
  }
}
