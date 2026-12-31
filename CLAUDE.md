# Doktora Yeterlilik Hazırlık Platformu

Bu dosya projenin ana talimatıdır. Her oturumda önce bunu, sonra `DURUM.md` dosyasını oku.

## 1. Amaç

Doktora yeterlilik sınavına hazırlananlar için bir web platformu kur. Ana klasördeki müfredata ve `kaynaklar/` içindeki dökümanlara dayanarak her ders için ünite ünite test, konu anlatımı ve açık uçlu sorular üret ve bunları ilerlemeyi tarayıcıda tutan bir sitede yayınla.

Sistemin amacı öğrenmektir. Hedef ezber ölçmek değildir. Sorular kavramayı, karşılaştırmayı, uygulamayı ve yorumlamayı ölçmelidir.

**İçerik üç türdür: test, konu anlatımı, açık uçlu soru.** Bunları terim açıklamaları ve kullanıcının kendi notları tamamlar. Konu kartı, video gibi türler sonra eklenebilir; arayüzde boş menü, boş sekme veya "yakında" yazısı gösterme.

Site, tarayıcıdan kullanılan bir **web uygulamasıdır**. Derlenen dosyaları proje sahibi kendi sunucusuna yükler. Telefon, tablet ve bilgisayara uyumlu olmalıdır; cihaza kurulum gerekmez.

## 2. Ayarlar (proje sahibi değiştirebilir)

| Ayar | Değer |
|---|---|
| Platform adı | Yeterlilik (geçici) |
| İlk alan | Bilgisayar |
| Arayüz ve soru dili | Türkçe; teknik terimlerin İngilizcesi ilk geçişte parantez içinde. Veri Yapıları dersinde tersi: önce İngilizce ad, parantezde Türkçesi: "Selection Sort (seçmeli sıralama)" (proje sahibinin kararı, 31.12.2026) |
| Test başına soru | 20 |
| Ünite başına test | 2 (kaynak yeterli değilse daha az) |
| Şık sayısı | 5 |
| Zorluk dağılımı | %25 kolay, %50 orta, %25 zor |
| Yanlış doğruyu götürür mü | Hayır |
| Başarı eşiği | %70 |
| Sorulara erişim | Herkese açık; giriş yoktur, ilerleme kullanılan tarayıcıda tutulur |

## 3. İçerik hiyerarşisi

```
Alan (Bilgisayar)
└── Ders (İşletim Sistemleri)
    └── Kaynak (ders kitabı, ders notu, makale)
        ├── Konu       → Ünite → Konu anlatımı
        ├── Test       → Ünite → Test → Soru
        └── Açık uçlu  → Ünite → Soru
```

- Kaynak sayfasında sırayla Konu, Test ve Açık uçlu sekmeleri olur, önce Konu açılır; her sekmede üniteler listelenir. İçeriği olmayan sekme ve ünite gösterilmez.
- Her ünitenin Konu sayfasında, konu anlatımının altında kullanıcının kendi "Notlarım" alanı bulunur.
- Her soru tek bir kaynağa bağlıdır ve müfredattaki bir konuyla etiketlenir. Böylece kullanıcı hem kaynağa göre hem de konuya göre, bütün kaynaklardan karışık çalışabilir.
- Üniteler kaynağın kendi bölümlerinden alınır. Kaynakta bölüm yoksa müfredat konularına göre ayrılır.
- Yeni alan, ders veya kaynak eklemek kod değişikliği gerektirmemelidir.

## 4. Klasör yapısı

```
/
├── CLAUDE.md              bu dosya
├── DURUM.md               ne bitti, ne kaldı, alınan kararlar
├── <müfredat dosyası>     proje sahibi koyar (pdf, docx, md...)
├── kaynaklar/             proje sahibi koyar; ASLA yayınlanmaz
│   ├── bilgisayar/<ders>/<kaynak dosyası>
│   └── bilgisayar/cikmis-sorular/   çıkmış sınav soruları (bölüm 6)
├── icerik/                üretilen içerik, tek doğru kaynak
│   ├── katalog.json       alan, ders, kaynak, ünite, test listesi
│   ├── kaynak-kayit.json  işlenen dosyalar ve SHA-256 özetleri
│   ├── bilgisayar/terimler.json   terim sözlüğü
│   └── bilgisayar/<ders>/<kaynak>/<unite>/
│       ├── test-01.json, konu.json, acik-uclu.json
│       └── gorsel/*.svg
├── araclar/               doğrulama ve içerik betikleri
└── site/                  web uygulaması
```

Müfredat dosyasını ana klasörde kendin bul. Birden fazla aday varsa veya hiç yoksa sor. Kaynaklar derslere ayrılmadan konmuşsa eşleştirmeyi öner, onay almadan dosya taşıma.

## 5. Çalışma aşamaları

Her aşamanın sonunda `DURUM.md` dosyasını güncelle.

1. **İnceleme.** Müfredatı ve kaynakları oku. Şu tabloyu çıkar: ders, kaynak, ünite, sayfa aralığı, karşıladığı müfredat konusu, planlanan soru sayısı. Kaynağı olmayan müfredat konularını ayrıca listele. **Dur, onay al.**
2. **Pilot.** Tek üniteden 10 soru üret, bölüm 6 ve 7'yi uygula, soruları okunur biçimde göster. **Dur, soruların düzeyi ve üslubu için onay al.**
3. **Site.** Pilot sorularla çalışan siteyi kur: test çözme, sonuç, ilerleme. Yerelde çalıştır ve göster.
4. **Kalan içerik.** Üniteleri sırayla işle. Bir üniteyi doğrulanıp kaydedilmeden bitmiş sayma. Oturum kesilirse `DURUM.md` üzerinden kaldığın yerden devam et.
5. **Yayın.** Bölüm 13'teki kontrolleri yap, yayınlama adımlarını anlat. Hesap açma, ücretli hizmet ve canlıya alma için **onay al.**

## 6. Soru yazma kuralları

**Kaynağa bağlılık**
- Üniteyi baştan sona okumadan soru yazma.
- Her sorunun cevabı kaynaktan gösterilebilmeli; sayfa veya bölüm bilgisi zorunludur. Sayfa numarası uydurma, bulamıyorsan bölüm başlığını yaz.
- Kaynakta bir hata veya güncelliğini yitirmiş bilgi görürsen o konuda soru yazma, `DURUM.md` dosyasına not et.
- Taranmış PDF'lerde OCR kullan. Formül, tablo ve şekilleri sayfa görüntüsünden kontrol et.
- Kaynaktaki cümleleri veya hazır soruları kopyalama; özgün soru yaz.

**Düzey**
- Tanım soruları testin en fazla %20'si olsun.
- Ağırlık şunlarda olsun: yöntem karşılaştırma, varsayım değişince ne olacağı, verilen durumda doğru yaklaşımı seçme, algoritma veya kod izleme, karmaşıklık ve hesap, hatalı akıl yürütmeyi bulma.
- Ünitenin önemli her konusunu en az bir soru kapsasın.

**Şıklar**
- Yalnızca bir şık doğru olsun.
- Yanlış şıklar gerçek kavram yanılgılarından gelsin.
- Doğru şık diğerlerinden belirgin biçimde uzun veya ayrıntılı olmasın.
- "Hepsi", "hiçbiri", "A ve B" kullanma; şıklar karıştırılarak gösterilecek.
- Hiçbir yanlış şık, soru kökündeki bilgiyle çelişerek elenemesin. Konuyu bilmeyen biri doğru cevabı yalnızca mantıkla bulabiliyorsa şıkları yeniden yaz.
- Sayısal öncelik kullanan sorularda küçük sayının mı büyük sayının mı yüksek öncelik olduğunu kökte belirt.
- Olumsuz kökleri az kullan, kullandığında **değildir** gibi vurgula.

**Açıklama**
- Doğru cevabın nedenini 2-4 cümlede açıkla.
- Her yanlış şık için neden yanlış olduğunu bir cümleyle yaz.

**Konu anlatımı**
- Konuyu ilk kez gören biri tek başına anlayabilmeli (proje sahibinin kararı, 31.12.2026): ne işe yarar, günlük hayattan fikir, adım adım çizimli örnek, satır satır Türkçesi verilen kod, maliyetin sayarak anlatımı. Örnek bölüm: Veri Yapıları, Insertion Sort. Özet not biçiminde yazma.
- Kaynağa dayalı ama özgün cümlelerle yaz. Şunları içersin: ana fikirler, karşılaştırma tablosu, çözümlü örnek, sık yapılan hatalar. Her bölümde kaynak sayfası olsun.
- Ders kaynağında olmayan bilgi `ekBilgi` bloğuna yazılır; sitede "Kaynak dışı ek bilgi" diye görünür ve güvenilir kaynağı belirtilir.
- Kaynakta olup müfredatta olmayan bölüm anlatılmaz, atlandığı `DURUM.md` dosyasına yazılır.
- Sonunda ünitenin testine ve açık uçlu sorularına bağlantı bulunur (site kendisi ekler).

**Açık uçlu sorular**
- Yeterlilik yazılısı düzeyinde olsun: karşılaştır, tasarla, hesapla ve yorumla, eleştir.
- Her soruda puan, önerilen süre, örnek cevap, puanlama ölçütü ve jürinin sorabileceği 2-3 devam sorusu bulunur. Ölçüt puanlarının toplamı soru puanına eşittir.
- Örnek cevap kaynaktan gösterilebilmeli; kaynağın ötesine geçen çıkarım varsa açıkça belirtilir.

**Terim sözlüğü**
- Her alan için tek sözlük vardır: `icerik/<alan>/terimler.json`. Yeni ünite işlenirken ünitenin terimleri eklenir.
- Her terimde Türkçe ad, İngilizce ad, eş yazımlar, 1-3 cümlelik açıklama, kısa örnek, ilgili konu bölümü ve kaynak sayfası bulunur. Anlatımı olmayan terimde konu bağlantısı boş bırakılır.
- Açıklama ve örnek, var olan bir sorunun sayılarını veya cevabını doğrudan vermesin.

**Görsel**
- Yalnızca çözüme veya anlamaya katkısı varsa özgün SVG çiz: Gantt şeması, durum diyagramı, kuyruk, çizge, bellek düzeni. Slayttaki şekli kopyalama.
- Görsel cevabı ele vermesin; metindeki sayılarla birebir uyuşsun. Çizelgeleri elle değil benzetim çıktısından üret (`araclar/gorsel.py`).
- Alternatif metin zorunludur; görseli göremeyen de soruyu çözebilmeli, ama metin cevabı söylememeli.
- Telefonda ve koyu temada okunmalı: genişlik en çok 328 birim, yazı en az 16 birim, renkler sabit değil sitenin sınıflarıyla (`g-...`).

**Çıkmış sorular**
- `kaynaklar/bilgisayar/cikmis-sorular/` klasöründeki soruları yayınlama ve uyarlayıp çoğaltma; yalnızca biçim, düzey ve konu ağırlığını örnek al.
- **Dış kaynak testleri** bu kuralın istisnasıdır (proje sahibinin kararı, 31.12.2026): yalnızca kendi çalışması içindir. Sorular Türkçeye çevrilir, cevapları yeniden çözülür, ayrı bir kaynak olarak durur. `icerik/.../dis-kaynak/` klasörü git'e girmez; `npm run build` bunları almaz, `npm run build:kisisel` alır.
- Klasör boşsa sitede "gerçek sınav sorusu" veya "çıkmış soru" izlenimi veren ifade kullanma.

## 7. Soru doğrulama

1. **Kör çözüm:** Soruyu cevap anahtarına bakmadan, kaynağa dayanarak yeniden çöz. Sonuç anahtarla uyuşmuyorsa soruyu düzelt veya at.
2. **Tek doğru kontrolü:** Her yanlış şık için "bu da savunulabilir mi?" diye sor.
3. **Hesap ve kod:** Sayısal sonuçları ve kod çıktılarını gerçekten çalıştırarak doğrula.
4. **Otomatik kontrol** (`araclar/dogrula`): şema, benzersiz kimlik, geçerli doğru şık, eksik açıklama, eksik kaynak yeri, tekrar eden soru, doğru şıkkın uzunluk eğilimi.

Emin olamadığın soruyu `"durum": "inceleme"` olarak işaretle; bunlar yayınlanan sitede görünmez, yalnızca yerel önizlemede "Taslak" etiketiyle görünür. Kota doldurmak için zayıf soru yazma.

## 8. Test dosyası biçimi

Aşağıdaki kaynak yeri yalnızca biçim örneğidir.

```json
{
  "id": "blg-algo-kitap1-u03-t01",
  "tur": "test",
  "baslik": "Çizge Algoritmaları - Test 1",
  "alan": "bilgisayar",
  "ders": "algoritmalar",
  "kaynak": "kitap1",
  "unite": "u03",
  "surum": 1,
  "sorular": [
    {
      "id": "blg-algo-kitap1-u03-s001",
      "surum": 1,
      "durum": "yayinda",
      "tip": "coktan-secmeli",
      "zorluk": "orta",
      "duzey": "uygulama",
      "mufredatKonusu": "Çizge dolaşma",
      "soru": "Komşuluk listesiyle tutulan bir çizgede genişlik öncelikli aramanın (BFS) en kötü durum zaman karmaşıklığı nedir?",
      "siklar": [
        { "id": "a", "metin": "O(V)", "aciklama": "Kenarların taranmasını hesaba katmaz." },
        { "id": "b", "metin": "O(V + E)", "aciklama": "Doğru." },
        { "id": "c", "metin": "O(V²)", "aciklama": "Komşuluk matrisi kullanıldığında geçerlidir." },
        { "id": "d", "metin": "O(E log V)", "aciklama": "Öncelik kuyruğu maliyeti içerir; BFS sıradan kuyruk kullanır." },
        { "id": "e", "metin": "O(V · E)", "aciklama": "Kenarların her düğüm için yeniden tarandığını varsayar." }
      ],
      "dogru": "b",
      "aciklama": "Her düğüm kuyruğa en çok bir kez girer. Komşuluk listeleri toplamda O(E) kez taranır, düğüm işlemleri O(V) tutar.",
      "kaynakYeri": { "bolum": "3.2", "sayfa": "94-97" }
    }
  ]
}
```

- `tur`: `test`, `konu` veya `acik-uclu`. İleride `kart`, `video` gibi değerler alabilir.
- `tip`: `coktan-secmeli` veya `klasik` (açık uçlu).
- Görsel: `"gorsel": { "dosya": "gorsel/ad.svg", "alt": "..." }`. Test sorusunda, açık uçlu soruda ve metin bloklarında kullanılabilir.
- `konu.json`: `bolumler` listesi; her bölümde `id`, `baslik`, `bloklar` ve `kaynakYeri`. Blok: `metin` (Markdown) ve/veya `gorsel`; kaynak dışı bilgide ayrıca `"ekBilgi": { "kaynak": "...", "url": "..." }`.
- `acik-uclu.json`: `sorular` listesi; her soruda `puan`, `sureDk`, `soru`, `ornekCevap` (bloklar), `olcutler` (`id`, `metin`, `puan`), `devamSorulari` (`soru`, `yon`) ve `kaynakYeri`. Kimlik `...-a001` biçimindedir.
- `terimler.json`: `terimler` listesi; her terimde `id`, `tr`, `en`, `esYazimlar`, `aciklama`, `ornek`, `durum`, `konu` (`ders`, `kaynak`, `unite`, `bolum`) ve `kaynakYeri`.
- Ayrı satırda duran formülde `$$` işaretleri kendi satırlarında olur.
- Formüller LaTeX (`$...$`), kodlar Markdown kod bloğu olarak yazılsın. Şekil gerekiyorsa özgün SVG çiz.

## 9. Teknik yapı

- **Arayüz:** Vite + React + TypeScript. Çıktı statik HTML/CSS/JS olur ve her statik barındırma hizmetinde çalışır.
- **Sunucu ve veritabanı yoktur.** Supabase kullanılmayacak (proje sahibinin kesin kararı, 29.12.2026); önerme, bağlama, bunun için hesap açtırma.
- **Giriş ekranı kodda kalır** (proje sahibinin kararı, 29.12.2026); silme. Arkasında sunucu olmadığı için sitede görünmez. Bağlantı noktası `site/src/lib/sunucu.ts` dosyasıdır.
- **İçerik:** `icerik/` klasöründeki JSON dosyaları derleme sırasında siteye kopyalanır. Kullanıcı verisi tarayıcıda, içerik dosyalarda durur.
- **Kişisel notlar:** Yazı ve görseller tarayıcının IndexedDB deposunda durur. Başka cihaza "Verilerimi indir" dosyasıyla taşınır.
- **Formül ve kod:** KaTeX ve sözdizimi renklendirme. İçerikten gelen HTML'yi temizlemeden ekrana basma.
- Sürümleri ezberden yazma; kurulumda güncel kararlı sürümleri ve resmî belgeleri kontrol et.

İçerik statik olduğu için soru dosyalarını teknik bilgisi olan biri doğrudan görebilir. Bu, bireysel çalışma için kabul edilmiştir.

## 10. Özellikler

**Gezinme**
- Alan → Ders → Kaynak → [Konu | Test | Açık uçlu] → Ünite. Test tarafında her düzeyde ilerleme çubuğu, Konu tarafında okuma ilerlemesi.
- Müfredat konuları öğrenme sırasıyla ünite başlıkları altında listelenir; istenirse alfabetik sıraya geçilir. Sıra `katalog.json` içindeki dersin `mufredat` listesinden gelir.
- Ana sayfada en üstte "Kaldığın yerden devam et", bugün çözülen soru sayısı ve bugünkü tekrarlar.
- Sınav tarihi, sınava kalan gün ve günlük soru hedefi yoktur.

**Konu okuma**
- Konu anlatımı bölüm bölüm açılır; istenirse tek sayfa görünümüne geçilir, seçim hatırlanır.
- Bölümler numaralıdır (1.1, 1.2). Okunan bölüm işaretlenir; konu kaldığı bölümden açılır.

**Test çözme**
- *Çalışma modu:* cevaptan hemen sonra açıklama gösterilir.
- *Sınav modu:* süre tutulur, sonuç ve açıklamalar sonda gösterilir.
- Boş bırakma, işaretleme, soru listesinden atlama, yarıda bırakıp devam etme.
- Sorular ve şıklar karışık sırada gelsin; yarım kalan testte sıra korunsun.
- Bilgisayarda klavye kısayolları: 1-5 şık seçimi, ok tuşlarıyla geçiş.

- Hiç soru cevaplanmadan bitirilen çalışma testi kaydedilmez.

**Sonuç**
- Puan, süre, konu bazında başarı, yanlışların açıklaması ve kaynakta dönülecek yer.
- "Yalnızca yanlışları tekrar çöz" düğmesi.

**Kullanıcı ve ilerleme**
- Kayıt ve giriş yoktur; ilerleme kullanılan tarayıcıda tutulur, "Verilerimi indir" dosyasıyla yedeklenir ve taşınır.
- *Ünite hâkimiyeti* = son cevabı doğru olan soru sayısı / ünitedeki toplam yayındaki soru sayısı.
- Zayıf konular listesi. 5'ten az cevap verilmiş konuda "yeterli veri yok" yaz. Boş bırakılan soru cevap sayılmaz, ayrı gösterilir: "1 cevap, 3 boş".
- Bitirilen testlerde tarih ve süre etiketli yazılır: "28 Aralık 2026, süre 1 dk 37 sn".

**Notlarım**
- Yazı notunda başlık, kalın ve liste olur; kendiliğinden kaydedilir. Birden çok not eklenir, sırası değiştirilir.
- Görsel Ctrl+V, sürükleyip bırakma veya dosya seçmeyle eklenir; telefonda galeri ve kamera kullanılır. Görsele dokununca büyür, altına açıklama yazılır. Büyük görsel okunurluğu bozmadan küçültülür.
- Silmeden önce sorulur. Notlar kişiye özeldir.
- Not, değişmeyen ünite yoluna (`alan/ders/kaynak/ünite`) bağlıdır; içerik güncellenince kaybolmaz.
- "Verilerimi indir" ilerlemeyi, notları ve görselleri tek dosyada verir. Bu dosya geri yüklenebilir; geri yükleme var olan kayıtları silmez.

**Terim açıklamaları**
- Sitenin her yerinde çalışır: konu, test ve açık uçlu sorular, şıklar, açıklamalar, sonuç, tekrar, ilerleme ve notlar. Hepsi aynı sözlüğü ve aynı bileşeni kullanır.
- Metinde terimin altı noktalı çizgilidir. Her bölümde yalnızca ilk geçtiği yerde işaretlenir; her soru ayrı bölüm sayılır. Türkçe ekler tanınır; kod ve formül içinde işaretlenmez.
- Başlık, düğme ve bağlantı satırlarında terim adının yanında küçük "?" düğmesi olur; satıra tıklamak yine sayfaya götürür. Düğme tek başına alt satıra düşmez. Konu anlatımının içindekiler listesinde "?" bulunmaz.
- Kutu bilgisayarda terimin yanında, telefonda ekranın altından açılır. Dışına dokununca ve Esc ile kapanır, klavyeyle kullanılır.
- Teste başlamadan önceki her ekranda "Terim açıklamaları: Açık / Kapalı" anahtarı ve "Açıklamalar bazı soruların cevabını ele verebilir." notu bulunur. İlk değer kapalıdır, sonra son seçim hatırlanır. Seçim o test boyunca geçerlidir ve yarım kalan testte korunur.
- Kapalıyken soru ve şıklar düz metindir; cevap açıklamalarında ve sonuç sayfasında terimler her durumda açılır. Terimler açıkken çözülen testin sonucunda bu yazar.
- Şıkta terime dokunmak şıkkı seçmez, yalnızca açıklamayı açar.

**Açık uçlu**
- Kullanıcı cevabını yazar; yazdıkça kaydedilir. Sonra örnek cevabı açar ve ölçütlere göre kendini puanlar. Örnek cevap açılınca o yazı kilitlenir; isteyen yeniden yazar, eski cevap durur.
- Bu puanlar test başarısından ve ünite hâkimiyetinden ayrı gösterilir.

**Yanlışlar ve aralıklı tekrar**
- Yanlış veya boş bırakılan sorular tekrar listesine girer.
- Doğru cevaplandıkça aralık 1, 3, 7, 16, 35 gün olur; yanlışta 1 güne döner.

**Deneme sınavı**
- Seçilen derslerden, müfredat konularına dengeli dağılan, süreli karma deneme.

**Hata bildirimi**
- Her soruda "Bu soruda hata var" düğmesi.

## 11. Tasarım

- ilk olarak desktop cihazlar daha sonra  mobil cihazlar için tasarla; 360 px genişlikten geniş ekrana kadar yatay kaydırma olmadan çalışsın. Uzun kod ve formüller kendi kutusunda kaysın.
- Sakin ve okunaklı bir çalışma ortamı: rahat satır aralığı, en az 16 px metin, en az 44 px dokunma alanı.
- Açık ve koyu tema.
- Doğru ve yanlış yalnızca renkle değil, simge ve metinle de belirtilsin.
- Klavye ve ekran okuyucuyla kullanılabilsin (WCAG 2.2 AA).
- Türkçe karakterler, sıralama ve arama doğru çalışsın (İ/ı, Ş, Ğ).
- Bağlantı koparsa verilen cevap kaybolmasın; bağlantı gelince eşitlensin.

## 12. Yeni döküman ekleme ve güncelleme

Proje sahibi "yeni kaynak ekledim, güncelle" dediğinde:

1. `kaynaklar/` klasörünü `kaynak-kayit.json` ile karşılaştır; yeni, değişen ve silinen dosyaları listele.
2. Hangi ünitelerin etkileneceğini ve kaç soru ekleneceğini göster, onay al.
3. Yalnızca etkilenen üniteleri işle.
4. Soruları doğrula, katalogu güncelle, ne değiştiğini özetle.

**Kullanıcı ilerlemesini koru:**
- Yayınlanmış bir sorunun `id` değeri asla değişmez ve başka soruya verilmez.
- Yazım düzeltmesinde `id` ve `surum` aynı kalır.
- Doğru cevap veya anlam değişirse `surum` artar; eski cevap hâkimiyet hesabına girmez.
- Kaldırılan soru silinmez, `"durum": "arsiv"` yapılır.
- Müfredat değişirse soruları yeniden yazmak yerine konu etiketlerini güncelle.

## 13. Yayın öncesi kontrol

- [ ] `kaynaklar/` klasörü `.gitignore` içinde; ne depoda ne derlenen sitede var.
- [ ] İçerik doğrulama hatasız geçiyor.
- [ ] Test çözme, yarıda bırakıp devam etme ve yedek indirip geri yükleme canlı adreste denendi.
- [ ] Telefon, tablet ve bilgisayar genişliklerinde denendi.
- [ ] Sayfa yenilenince veya doğrudan bağlantı açılınca hata vermiyor.
- [ ] Verisini indirme ve silme var; site kullanıcı verisini sunucuya göndermiyor.

## 14. Sonraki sürümler (şimdi yapma)

1. **Sözlü sınav provası:** rastgele soru, süre ve jürinin sorabileceği devam soruları.
2. Konu kartları ve videolar.
3. Telefona uygulama gibi kurulum ve çevrimdışı kullanım.
4. Yönetim paneli: hata bildirimleri, soru düzenleme, soru istatistikleri.
5. Bilgisayar dışındaki alanlar.

## 15. Çalışma ilkeleri

- Türkçe ve sade anlat; proje sahibinin yazılımcı olduğunu varsayma.
- Bu dosyada cevabı olan şeyi sorma. Küçük teknik kararları kendin ver ve `DURUM.md` dosyasına yaz.
- Denemediğin bir şeye "çalışıyor" deme.
- Kaynak dosyalarını değiştirme veya silme.