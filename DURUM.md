# Durum

Son güncelleme: 31 Aralık 2026

## Şu an neredeyiz

- [x] Aşama 1: İnceleme
- [x] Aşama 2: Pilot, 10 soru (onaylandı, `yayinda`)
- [x] CPU Çizelgeleme genişletilmiş pilotu: konu anlatımı, 3 açık uçlu soru, 3 görselli test sorusu yazıldı (`yayinda`)
- [x] CPU Çizelgeleme testleri tamamlandı: 2 test, 40 yayındaki soru (s037 `arsiv`, yerine s041)
- [x] Öğrenme odaklı düzenleme: Notlarım, terim açıklamaları (57 terim), derinleştirilmiş gerçek zamanlı bölüm, ilerleme düzeltmeleri. 
- [x] Ünite 1 (Giriş): 2 test (40 soru), 15 bölümlük konu anlatımı, 3 açık uçlu soru, 6 görsel, 47 yeni terim yazıldı ve doğrulandı (`yayinda`)
- [x] Ünite 2, 3, 5, 7 (40'ar soru) ve Ünite 4 (20 soru): test, konu anlatımı ve 3'er açık uçlu soru yazıldı (`yayinda`; proje sahibi 28.12.2026'da yayına alınmasını istedi)
- [x] Aşama 3: Site yerelde çalışıyor; Test, Konu ve Açık uçlu sekmeleri var. Kullanıcı girişi yok
- [x] Aşama 4: Ünite 8 (Ana Bellek) yazıldı ve doğrulandı: 40 soru, 11 bölümlük konu, 3 açık uçlu soru, 25 terim (`yayinda`; proje sahibi 29.12.2026'da onayladı). İşletim Sistemleri kaynağının sekiz ünitesi de tamamlandı
- [ ] Aşama 5: Yayın dosyaları `site/dist/` içinde hazır (Ünite 1-8); sunucuya yüklenmedi, canlı adreste denenmedi

## Dosyalar

- Müfredat: `Doktora Yeterlik Sınavı Ders Liste ve Kapsamları_240209.pdf` (Atatürk Üniversitesi, 09.02.2024, 5 ders başlığı)
- Kaynak: `kaynaklar/bilgisayar/isletim-sistemleri/Isletim_Sistemi_Kavramlari_TR_v2_202612281205_25153.pdf` (508 sayfa)
  - Kitabın kendisi değil; Silberschatz "Operating System Concepts" 9. baskı slaytlarının Türkçesi. Müfredat 10. baskıyı öneriyor.
  - 1-8. bölümler var. Metin okunabiliyor, slaytlar için OCR gerekmiyor.
  - Kod ve şekillerin bir bölümü resim; soru yazarken sayfa görüntüsünden okunacak.
  - 21 sayfa slayt değil, araya eklenmiş kişisel not: 9, 126, 128, 129, 131, 137, 200, 202, 204, 211, 219, 279, 282, 286, 291, 326, 340, 394, 395, 441, 444.

## İçerik planı: İşletim Sistemleri

Sayfalar PDF sayfasıdır.

| Ünite | PDF sayfası | Müfredat konusu | Test | Soru |
|---|---|---|---|---|
| 1. Giriş | 1-60 | 1 (a-d, e-h) | 2 | 40 |
| 2. İşletim Sistemi Yapıları | 61-115 | 1 (c, i), 2 | 2 | 40 |
| 3. Process'ler | 116-195 | 3 | 2 | 40 |
| 4. Thread'ler | 196-248 | 4 | 1 | 20 |
| 5. Process Synchronization | 249-318 | 6 | 2 | 40 |
| 6. CPU Scheduling | 319-388 | 5 | 2 | 40 |
| 7. Deadlock'lar | 389-435 | 7 | 2 | 40 |
| 8. Main Memory | 436-508 | 8 | 2 | 40 |
| **Toplam** | | | **15** | **300** |

Sayılar üst sınırdır; ünite ayrıntılı okununca zayıf soru yazmamak için azalabilir.

## Kaynağı olmayan konular

- İşletim Sistemleri 9, Dosya Sistemi (dosya yapıları, erişim yöntemleri, dosya paylaşımı): yalnızca 39. sayfada kısa değinme var.
- Kısmen karşılananlar: prosesi askıya alma (s. 138-139), hibrit iplik gerçeklemesi (s. 215-216, 242).
- Hiç kaynağı olmayan dersler: Sayısal Tasarım ve Bilgisayar Mimarisi, Veri Yapıları ve Algoritmalar (yalnızca dış kaynak var), Yazılım Mühendisliği, Veri Tabanı Yönetim Sistemleri.

## Kaynakta görülen hatalar (bu noktalardan soru yazılmayacak)

Bu liste ön incelemeden; ünite okumalarında genişleyecek.

- s. 156, Zombie örneği: kodda parent çıkıyor, child sonsuz döngüde kalıyor. Bu zombie değil orphan üretir; s. 154'teki tanımla da çelişir.
- s. 332, SJF örneği: tabloda varış zamanları var ama şema hepsi 0 anında gelmiş gibi çözülmüş (P4 5. anda geliyor, 0'da başlıyor).
- s. 481, Effective Access Time: TLB süresi 20 ns verilmiş, hesaba katılmamış. Slaytın kendi formülüyle sonuçlar 120 ve 101 değil, 140 ve 121 ns olur.
- s. 137, kişisel not: short/long-term scheduler ayrımı "kısa/uzun süren işler" diye yazılmış. Ayrım işin süresiyle değil, scheduler'ın görevi ve çağrılma sıklığıyla ilgilidir (bkz. s. 136).

- s. 41, depolama düzeyleri tablosu: ana bellek için de "CMOS SRAM" yazıyor. Ana bellek normalde DRAM'dir; bu tablodaki teknoloji satırı kullanılmadı.
- s. 190 "XDL" yazıyor, doğrusu XDR; s. 147'de `studio.h` yazıyor, doğrusu `stdio.h`.
- 5.10'daki `turn` algoritması ilerleme koşulunu sağlamıyor; slayt bunu belirtmiyor, anlatımda belirtildi.
- s. 489 (8.52): 1 KB sayfa ve 4 baytlık girdiyle 10 bitlik iç tablo bir sayfaya sığmaz (256 girdi sığar). Bu bölünmeden soru yazılmayacak.
- s. 50, "tek bir sistem yanılsaması" ağ işletim sistemine bağlanmış. Bu özellik genellikle dağıtık işletim sistemi için söylenir; soru yazılmadı.

## Müfredatta olmadığı için konu anlatımında atlananlar

Slayt 6.44-6.60 müfredatın 5. maddesiyle karşılaştırıldı.

- **Eklendi:** 6.45-6.47 POSIX gerçek zamanlı iplik çizelgelemesi (müfredat 5.d, İpliklerin Çizelgelenmesi).
- **Atlandı:** 6.44 oransal pay; 6.48-6.52 Linux (O(1), CFS); 6.53-6.56 Windows; 6.57-6.60 Solaris. Müfredatta işletim sistemi örneği yok.
- 6.37-6.43 gerçek zamanlı çizelgeleme müfredatta ayrıca yazmıyor; proje sahibinin isteğiyle anlatıldı ve derinleştirildi.
- s037 (CFS) proje sahibinin kararıyla `arsiv` yapıldı, yerine müfredat içinden s041 yazıldı; `cfs` ve `vruntime` terimlerinin konu bağlantısı bu yüzden yok.

**Ünite 1'de atlananlar** (müfredatın 1. maddesinde yok): 1.36-1.39 proses, bellek ve depolama yönetimi özetleri (kendi ünitelerinde işlenecek; dosya sistemi hariç); 1.43 koruma ve güvenlik; 1.44-1.46 çekirdek veri yapıları; 1.58 açık kaynak sistemler. Kullanıcı arayüzleri (1.i) Ünite 2'dedir.

**Öteki ünitelerde atlananlar** (müfredatta yok):

- Ünite 2: 2.46-2.54
- Ünite 3: 3.13, 3.19, 3.60 (Mach), 3.63-3.64 (Windows LPC), 3.68 (Java soket kodu)
- Ünite 4: 4.24-4.26, 4.28-4.29, 4.35-4.41, 4.43-4.47
- Ünite 5: 5.57-5.65 (Solaris, Windows, Linux, Pthreads örnekleri; alternatif yaklaşımlar)
- Ünite 8: 8.12-8.13 (dinamik yükleme ve bağlama), 8.27-8.32 (segmentasyon), 8.60-8.70 (Solaris, Intel, ARM). 8.44 (Effective Access Time) kaynaktaki hata nedeniyle kullanılmadı; TLB yalnızca bellek erişimi sayısıyla anlatıldı

## Ünite 1

- 40 sorunun hepsi anahtarı görmeyen bir çözücüye çözdürüldü; 40 cevap da anahtarla aynı. Denetimde beş sorunun (s008, s010, s017, s029, s036) kökü veya şıkları düzeltildi.
- Slayttan çıkarım isteyen sorular açıklamalarında belirtildi (s008, s016, s017, s032, s036).
- Önbellek için ortalama süre formülü slaytta yok; "Kaynak dışı ek bilgi" olarak OSTEP 22.1'e dayandırıldı. s006 ve s025 yöntemi kökte tarif eder.
- "Interrupt" sözcüğü Türkçeye çevrilmedi: "kesme", Ünite 6'da preemption için kullanılıyor ve karışıyordu.

## Ünite 2-5 ve 7

- 180 sorunun hepsi anahtarı görmeyen bir çözücüye çözdürüldü; bütün cevaplar anahtarla aynı. Konu, açık uçlu ve terimler ayrıca denetlendi.
- Denetimde bulunan kusurlar düzeltildi. 29.12.2026'da Ünite 2-4'ün 100 sorusu ile Ünite 5, 6 ve 7'de düzeltilen 16 soru yeniden kör çözdürüldü; 116 cevap da anahtarla aynı. Ardından u02-s016'nın bir yanlış şıkkı düzeltildi.
- Proje sahibi bu üniteleri soru soru incelemeden yayına aldırdı. Bundan sonraki düzeltmelerde bölüm 12'deki kimlik ve sürüm kuralları geçerlidir.

## Ünite 8

- 40 sorunun hepsi kör çözüldü, cevaplar anahtarla aynı. Kökü, şıkları veya sayıları değişen s003, s004, s019, s021 ve s035 yeniden kör çözüldü; sonuç yine aynı.
- `takas` sözcüğü, Ünite 1'deki `takaslama` teriminin eş yazımıdır.

## Pilot (Ünite 6)

- Dosyalar: `icerik/bilgisayar/isletim-sistemleri/silberschatz9-slayt/u06/` içinde `test-01.json` (s001-s020) ve `test-02.json` (s021-s040). Her testte 5 kolay, 10 orta, 5 zor soru var; 11 müfredat konusunun hepsi kapsanıyor.
- Çizelgeleme hesapları benzetimle, öteki sayılar elle ve bağımsız çözücüyle doğrulandı. 40 sorunun hepsi anahtarı görmeyen bir çözücüye çözdürüldü; sonuçlar anahtarla aynı.
- Kör çözümden sonra s014, s029, s030 ve s036 denetim notlarına göre düzeltildi. s036'nın kökü ve şıkları yeniden yazıldı ve yeniden kör çözüldü; sonuç anahtarla aynı.
- s025, s035 ve s036 kaynaktaki ilkeden çıkarım ister; açıklamalarında belirtildi.
- Yayın derlemesi (29.12.2026): 8 ünite, 300 test sorusu, 8 konu, 24 açık uçlu soru, 230 terim.

## Site

- Çalıştırma: `cd site && npm run dev`, adres http://localhost:5173
- Denetim: `node araclar/dogrula.mjs`, `cd site && npm test`, site açıkken `node testler/tarayici.mjs`
- Tarayıcı testi 360, 768, 1024 ve 1440 px genişlikte çalışır.
- Başka üniteyi sınamak için: `UNITE=u01 node testler/tarayici.mjs`. Yayın sınamasında onaysız üniteler dosyanın başındaki `TASLAK_UNITE` listesine yazılır.
- Tek akışı koşmak için: `AKIS=terim,notlar node testler/tarayici.mjs`

## Önizleme ve yayın

- `npm run dev`: `inceleme` durumundakileri de "Taslak" etiketiyle gösterir. `npm run build`: yalnızca `yayinda` olanları alır, çıktı `site/dist/`.
- Yayın: `site/dist/` içeriği proje sahibinin sunucusuna yüklenir. Sunucuda bulunamayan adresler `index.html` dosyasına yönlendirilmelidir; site alan adının kökünde durmalıdır.
- Kişisel derleme (dış kaynak testleriyle): `npm run build:kisisel`, çıktı `site/dist-kisisel/`.
- Yayın sürümünü sınama: `npm run preview`, sonra `YAYIN=1 ADRES=http://localhost:4173 node testler/tarayici.mjs`

## Kararlar

- **Dış kaynak testleri** (31.12.2026): YTÜ Bilgisayar Mühendisliği öğrenci arşivindeki beş dosyadan, tekrarlar birleştirilerek 182 soru Türkçeye çevrildi (`icerik/bilgisayar/isletim-sistemleri/dis-kaynak/`). Ders başarısına, konu listesine ve karma denemeye katılmaz; yanlışları tekrar listesine girer. Depoda lisans yok, bu yüzden git'e ve yayın derlemesine girmez.
  - Metinler `kaynaklar/bilgisayar/dis-kaynak/*.txt` içinde, `araclar/dis-kaynak.py` ile çevrilir. Yayındaki sorunun kimliği sırasına bağlıdır; yeni soru ilgili ünitenin sonuna eklenmeli.
  - Alınmayanlar: Red Hat soruları (müfredat dışı), ağ/akış ve disk biçimlendirme soruları (B89-101, B112-115, B118-120), cevabı belirsiz veya bozuk olanlar (B5, B21, B31, B32, B42, B85, B103, B109, B110; D1-1; V13-14; VT9, VT21; VI7, VI8, VI10), fotoğrafı arşivde olmayan VI1, VI4 ve VT14-20.
  - Anahtarı görmeden yapılan çözümde 182 sorunun 181'i anahtarla uyuştu; uyuşmayan soru ve belirsiz bulunan 11 soru daha açık yazıldı.
- **Veri Yapıları ve Algoritmalar dersi eklendi, dış kaynak olarak** (proje sahibinin isteği, 31.12.2026). Tek kaynağı YTÜ arşividir; yalnızca kişisel derlemede görünür, git'e ve yayına girmez. 9 ünite, her birinde konu anlatımı, 326 test sorusu, 26 açık uçlu soru, 130 terim.
  - Her ünitede iki test var: "Arşiv soruları" (arşivdeki quiz, vize, final, ödev ve ders içi sorular; açık uçlular çoktan seçmeliye uyarlandı) ve "Ders notlarından test" (notlara dayanarak yazılan özgün sorular). Arşivde bu ders için hazır çoktan seçmeli test yoktur.
  - İçerik `icerik/bilgisayar/veri-yapilari/dis-kaynak/`, okunan notlar `kaynaklar/bilgisayar/dis-kaynak/veri-yapilari/` içindedir. Ünite listesini `python3 araclar/dis-ders.py` kurar; terimleri aynı klasördeki `terimler.json` dosyasındadır.
  - Bütün sorular anahtar görülmeden yeniden çözüldü; kalan soruların hepsi anahtarla uyuştu, belirsiz bulunan 20 soru düzeltildi, iki ünitede birden bulunan 6 soru çıkarıldı. Sonradan düzeltilen sorular yeniden kör çözdürülmedi.
  - Notlar ders kaydından yazıya dökülmüş; bulunan hatalar kullanılmadı (ör. O/Θ/Ω'nın durumlarla eşlenmesi, Kruskal'da ters koşul, fib(5) için 17 çağrı).
  - Notlarda olmayıp "Kaynak dışı ek bilgi" diye anlatılanlar: 2-3 ağacı, ağırlık dengesi, AVL çift döndürme, Bellman-Ford, Floyd, Sollin, satır/sütun öncelikli adres. Bunlardan test sorusu yok.
  - Müfredatta olmadığı için alınmayanlar: hashing, metin arama, counting/radix/shell sort, geri izleme, dal-sınır, NP.
  - Konu anlatımı ilk hâliyle çok kısaydı ve anlaşılmıyordu; proje sahibinin isteğiyle bütün bölümler adım adım, çizimli ve kodu satır satır açıklanmış biçimde yeniden yazıldı (31.12.2026). Bölüm kimlikleri aynı kaldı.
  - Bu derste önce İngilizce ad, parantezde Türkçesi yazılır; ünite adları, konu etiketleri ve sorular da buna çevrildi (soru kimliği ve sürümü aynı).
  - Aynı yazım iki sözlükte varsa ("stack": İşletim Sistemleri'nde yığın, burada yığıt) kişisel derlemede dış kaynağın terimi açılır.
  - Derste özgün kaynak bulunmadığı için ders başarısı ve konu listesi dış kaynaktan hesaplanır; ileride özgün kaynak eklenirse yalnızca o sayılır.
- **Okuma ve gezinme düzeni değişti** (proje sahibinin ilettiği yorumlar, 31.12.2026): konu bölüm bölüm açılır, "Tek sayfa" seçeneği vardır; bölümler numaralıdır; "okudum" işareti ve okuma ilerlemesi eklendi, yedek dosyasına girer. Kaynak sayfasında önce Konu sekmesi açılır. Müfredat konuları ünite başlıkları altında müfredat PDF'indeki sırayla durur, alfabetik sıraya geçilebilir.
- Yeni ders eklerken `katalog.json` içindeki derse `mufredat` listesi (müfredat sırasıyla konu adları) yazılır; `dogrula.mjs` listede olmayan etiketi hata sayar.
- Konu bölümü numarası (1.4) ile kaynaktaki slayt numarası (slayt 1.4) ayrı şeylerdir. Yayınlanan bölümün `id` değeri değişmemeli; okuma işareti ona bağlıdır.
- Canlı site https://impalatools.com/yeterlilik/ adresindedir; sunucu ve yükleme işi proje sahibinindir, karışılmayacak (29.12.2026).
- **Supabase kullanılmayacak** (proje sahibi, 29.12.2026, kesin). Paketi, bağlantı kodu ve `supabase/` klasörü silindi. İlerleme ve notlar tarayıcıda durur, yedek dosyasıyla taşınır.
- **Giriş ekranı kodda kaldı** (proje sahibi, 29.12.2026): `site/src/sayfalar/Hesap.tsx`. Arkasında sunucu olmadığı için sitede görünmez; ileride bir sunucu yazılırsa `site/src/lib/sunucu.ts` içindeki ara birimi karşılaması yeter. Geçici sahte sunucuyla kayıt, giriş, şifre yenileme, çıkış ve hesap silme denendi; gerçek sunucuyla denenmedi.
- Test çözerken terimler ve tablolar her saniye (süre sayacı işledikçe) yeniden oluşuyor, klavye odağı kayboluyordu; `site/src/parcalar/Metin.tsx` içinde düzeltildi, tarayıcı testine denetimi eklendi (29.12.2026). 28.12.2026 tarihli `dist` bu hatayı içerir.
- Notlar önce anında yazılan yerel depoya, sonra asıl depoya kaydedilir. Yazdıktan veya sildikten hemen sonra sayfa yenilenince değişiklik kayboluyordu; düzeltildi (28.12.2026).
- Sınav tarihi, sınava kalan gün ve günlük hedef kaldırıldı. Ana sayfada bugün çözülen soru sayısı kaldı.
- Kaynak dışı kullanım oranı bilgisi Liu ve Layland (1973) makalesine dayanır.
- Terim kutusu cihazın kendi açılır katmanını kullanır. Test sırasında "Konu anlatımında oku" yeni sekmede açılır ki test kaybolmasın.
- Notta görseller yazının altında durur. Yaklaşık 5 megapikselden büyük görsel küçültülür.
- Yedek geri yüklenirken cihazdaki daha yeni kayıt korunur; silinmiş not yedekten geri gelir.
- Boş geçilen soruların tekrar listesine girmesi sürüyor; yalnızca hiç cevap verilmeden bitirilen çalışma testi kaydedilmiyor.
- `ekran-goruntuleri/` yalnızca inceleme içindir; siteye girmez.
- Yeni soru, konu ve açık uçlu sorular `inceleme` ile başlar; onaydan sonra `yayinda` olur.
- Açık uçlu ölçütler Yok / Kısmen (yarısı) / Tam olarak puanlanır. Örnek cevap açılınca yazı kilitlenir; "Yeniden yaz" yeni kayıt açar, eskisi durur.
- `kaynaklar/bilgisayar/cikmis-sorular/` açıldı, şu an boş. Doğrulama aracı "çıkmış soru" izlenimi veren ifadeleri hata sayar.
- Test çözerken müfredat konusu ancak cevaptan sonra gösterilir; konu adı ipucu verebiliyor.
- Gantt şemaları `araclar/gorsel.py` benzetiminden üretilir.

- Bilgisayara yerel sunucu veya Supabase kurulmayacak; site webde çalışacak (proje sahibi, 28.12.2026). İzinsiz dosya silinmeyecek.
- Tekrar aralığı yalnızca sorunun günü gelmişse uzar; aynı gün yeniden çözmek uzatmaz.
- Karma denemede soru başına 1,5 dakika verilir.

- Yayın kapsamı şimdilik yalnızca İşletim Sistemleri (proje sahibi, 28.12.2026); Veri Yapıları kişisel derlemede dış kaynakla başladı (31.12.2026).
- Sorularda müfredatın terimleri kullanılıyor (proses, iplik, çizelgeleme); İngilizcesi ilk geçişte parantez içinde.
- s. 338'deki şemanın üstü çizilip "hata var" yazılmış; kontrol edildi, şema ve 8,2 ms doğru (küçük sayı = yüksek öncelik).

- Kişisel not sayfaları soru kaynağı sayılmaz; yalnızca slaytlar esas alınır.
- Kaynak yeri olarak bölüm.slayt numarası ile PDF sayfası birlikte yazılır.
- Thread'ler ünitesine tek test planlandı; bölümün önemli kısmı kod ve sistem örneği.

## Onay bekleyenler

1. `site/dist/` içeriğinin sunucuya yüklenmesi (proje sahibi yapacak); ardından canlı adreste deneme.
