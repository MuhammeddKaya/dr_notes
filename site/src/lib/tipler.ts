export type SoruOzeti = { id: string; surum: number; konu: string }
export type TestOzeti = { id: string; baslik: string; sorular: SoruOzeti[] }
export type AcikOzeti = SoruOzeti & { puan: number }
export type Unite = { id: string; ad: string; testler: TestOzeti[]; konu?: { id: string; bolumler: string[] }; acikUclu?: { id: string; sorular: AcikOzeti[] } }
export type Kaynak = { id: string; ad: string; yazar?: string; disKaynak?: boolean; uniteler: Unite[] }
export type Ders = { id: string; ad: string; mufredat?: string[]; kaynaklar: Kaynak[] }
export type Alan = { id: string; ad: string; dersler: Ders[] }
export type Katalog = { alanlar: Alan[] }

export type Gorsel = { svg: string; alt: string }
export type Blok = { metin?: string; gorsel?: Gorsel; ekBilgi?: { kaynak: string; url?: string } } // ekBilgi: ders kaynağında olmayan bilgi
export type Terim = {
  id: string; tr: string; en: string; esYazimlar: string[]; aciklama: string; ornek: string
  konu?: { yol: string; bolum: string; ad: string }; kaynakYeri: KaynakYeri
}
export type KaynakYeri = { bolum?: string; sayfa?: string; belge?: string } // belge: dış kaynak sorusunun geldiği yer
export type Durumu = 'yayinda' | 'inceleme'
export type Konu = { id: string; baslik: string; durum: Durumu; bolumler: { id: string; baslik: string; bloklar: Blok[]; kaynakYeri: KaynakYeri }[] }
export type AcikSoru = {
  id: string; surum: number; durum: Durumu; zorluk: 'kolay' | 'orta' | 'zor'; duzey: string; mufredatKonusu: string; puan: number; sureDk: number
  soru: string; gorsel?: Gorsel; ornekCevap: Blok[]; olcutler: { id: string; metin: string; puan: number }[]
  devamSorulari: { soru: string; yon: string }[]; kaynakYeri: KaynakYeri
}
export type Sik = { id: string; metin: string; aciklama?: string }
export type Soru = {
  id: string; surum: number; durum: Durumu; zorluk: 'kolay' | 'orta' | 'zor'; mufredatKonusu: string
  soru: string; gorsel?: Gorsel; siklar: Sik[]; dogru: string; aciklama: string; sabitSik?: boolean // "hepsi" gibi şıkları olan soruda sıra karıştırılmaz
  kaynakYeri: KaynakYeri
}

export type Mod = 'calisma' | 'sinav'
export type DenemeTuru = 'test' | 'yanlislar' | 'tekrar' | 'konu' | 'isaretli' | 'karma'
export type Cevap = { surum: number; secilen: string | null; dogru: boolean; sureMs: number; zaman: string }
export type Deneme = {
  id: string; testId: string | null; tur: DenemeTuru; baslik: string; mod: Mod
  baslangic: string; bitis: string | null; puan: number | null
  sira: { soru: string; siklar: string[] }[]
  konum: number; gecenMs: number; sinirMs: number | null
  terim?: boolean // soruda ve şıklarda terim açıklamaları açık mı
  cevaplar: Record<string, Cevap>
  guncel: string
}
export type SoruDurumu = { aralik: number; sonraki: string; sonDogru: boolean; guncel: string }
export type Okuma = { okundu: boolean; guncel: string }
export type Isaret = { not: string; silindi: boolean; guncel: string }
export type AcikCevap = {
  id: string; soruId: string; surum: number; metin: string
  acildi: string | null; puanlar: Record<string, number>; puan: number | null // puan: bütün ölçütler puanlanınca dolar
  sureMs: number; terim?: boolean; olusturuldu: string; guncel: string
}
export type Bildirim = { id: string; soruId: string; surum: number; aciklama: string; zaman: string }
export type Profil = { ad: string; guncel: string }
export type Veri = {
  profil: Profil
  denemeler: Record<string, Deneme>
  tekrar: Record<string, SoruDurumu>
  isaretler: Record<string, Isaret>
  bildirimler: Record<string, Bildirim>
  acik: Record<string, AcikCevap>
  okunan: Record<string, Okuma> // anahtar: "<konu id>/<bölüm id>"
  kirli: string[] // sunucuya henüz gönderilmemiş kayıtlar: "d:<id>", "t:<soru>", "i:<soru>", "b:<id>", "a:<id>", "o:<bölüm>", "p"; "x:<id>": silinecek deneme
}
