import type { Veri } from './tipler'
import type { Not } from './notlar'

/*
 * Giriş ekranının ve hesap eşitlemesinin arkasındaki sunucu. Şu an sunucu yok (null):
 * giriş ekranı görünmez, her şey tarayıcıda durur. İleride bir sunucu yazılırsa bu ara birimi karşılar.
 * İşlemler başarısız olunca hata fırlatır; `code` alanı Hesap.tsx içindeki HATA listesinden biri olabilir.
 */
export type Kullanici = { id: string; email: string }
export type UzakNot = Omit<Not, 'sahip' | 'kirli'>
export interface Sunucu {
  /** Açılışta bir kez, sonra her giriş ve çıkışta çağırır. */
  kullaniciDinle(f: (u: Kullanici | null) => void): void
  girisYap(eposta: string, sifre: string): Promise<void>
  kayitOl(eposta: string, sifre: string): Promise<{ dogrulamaGerekli: boolean }>
  sifreBaglantisiGonder(eposta: string): Promise<void>
  sifreDegistir(sifre: string): Promise<void>
  cikisYap(): Promise<void>
  /** Hesabı ve sunucudaki bütün verisini, not görselleriyle birlikte siler. */
  hesabiSil(): Promise<void>
  veriAl(): Promise<Veri>
  /** Yalnızca `kirli` listesindeki kayıtları yazar; yarıda kesilirse yeniden gönderilebilmelidir. */
  veriGonder(v: Veri, kirli: string[]): Promise<void>
  notlariAl(): Promise<UzakNot[]>
  notGonder(n: UzakNot): Promise<void>
  gorselAl(id: string): Promise<Blob>
  gorselGonder(id: string, blob: Blob): Promise<void>
  gorselSil(id: string): Promise<void>
}

export const sunucu: Sunucu | null = null
