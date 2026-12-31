"""Dış kaynak sorularını (kaynaklar/bilgisayar/dis-kaynak/*.txt) test dosyalarına çevirir.
Yalnızca ilk kurulum içindir: yeniden çalıştırmak kimlikleri sıraya göre verir; soru eklenecekse listenin SONUNA eklenmeli."""
import json, re, pathlib
KOK = pathlib.Path(__file__).resolve().parent.parent
K = dict(org='Bilgisayar-Sistem Organizasyonu', mim='Bilgisayar-Sistem Mimarisi', yapi='İşletim Sistemi Yapısı', kay='Kaynak Paylaşımı', arayuz='Kullanıcı ve İşletim Sistemi Arayüzleri',
  ilis='Sistem Çağrıları ve İşletim Sistemi Arasındaki İlişki', param='Sistem Çağrısına Parametre Gönderme', tur='Sistem Çağrısı Türleri', pk='Proses Kavramı ve Özellikleri', pkk='İplik Kütüphaneleri', mes='Mesaj Gönderimi',
  ol='Proses Oluşturma', son='Proses Sonlandırma', zombi='Zombi Proses', aski='Prosesi Askıya Alma', model='Proses Çalışma Sürecinin Modellenmesi', ia='İpliklerin Avantajları', kut='İplik Kütüphaneleri',
  kul='Kullanıcı Uzayında Gerçekleme', cek='Çekirdek Uzayında Gerçekleme', m1='Çoğa Bir Model (Many-to-One)', mm='Çoğa Çok Model (Many-to-Many)', kr='Çizelgeleme Kriterleri', fifo='FIFO Çizelgeleme',
  onc='Öncelik Tabanlı Çizelgeleme', rr='Round-Robin Çizelgeleme', cdk='Çok Düzeyli Kuyruklar', cdg='Çok Düzeyli Geri Beslemeli Kuyruklar', kk='Kritik Kısım Problemi', sem='Semaforlar', mut='Kritik Kısım Problemi',
  kav='Ölümcül Kilitlenme Kavramı', dur='Ölümcül Kilitlenme Durumları', onl='Ölümcül Kilitlenme Durumlarını Önleme', guv='Güvenli Durum', graf='Kaynak Tahsisi Graf Algoritmaları', ban='Banker Algoritması',
  tes='Ölümcül Kilitlenme Tespit ve Kurtarma', tah='Bellek Tahsisi', say='Sayfalama (Paging)', tab='Page Tablosunun Yapısı', tak='Takas İşlemi (Swapping)') | {'11': 'Bire Bir Model (One-to-One)'}
BELGE = {'B': 'İngilizce çoktan seçmeli sorular', 'V13': '2013 vizesi', 'VT': 'tarihsiz vize', 'VI': 'İngilizce vize', 'D': 'deadlock soruları'}
def belge(k):
    p = []
    for x in k.split(', '):
        m = re.match(r'(V13|VT|VI|B|D)-?(.+)', x); a, n = m[1], m[2]
        p.append(f'{BELGE[a]}, ' + (f'sayfa {n.split("-")[0]}, soru {n.split("-")[1]}' if a == 'D' else f'soru {n}'))
    return 'YTÜ Bilgisayar Mühendisliği arşivi: ' + '; '.join(p)
AD = {}; S = {}; u = None
for f in sorted((KOK / 'kaynaklar/bilgisayar/dis-kaynak').glob('*.txt')):
    for l in f.read_text().splitlines():
        if not l: continue
        if re.fullmatch(r'@u\d\d', l): u = l[1:]; S.setdefault(u, []); continue
        if l[0] == '#': k, b, s = l[1:].split('|', 2); q = dict(konu=K[k], belge=belge(b), soru=s, sik=[]); S[u].append(q)
        elif l[0] == '>': q['aciklama'] = l[1:]
        else: q['sik'].append(l)
kat = json.loads((KOK / 'icerik/katalog.json').read_text()); ders = kat['alanlar'][0]['dersler'][0]
ana = {x['id']: x['ad'] for x in ders['kaynaklar'][0]['uniteler']}
kaynak = {'id': 'dis-kaynak', 'ad': 'Dış kaynak testleri', 'yazar': 'YTÜ Bilgisayar Mühendisliği öğrenci arşivi', 'uniteler': []}
for u, L in S.items():
    n = max(1, round(len(L) / 20)); yol = f'bilgisayar/isletim-sistemleri/dis-kaynak/{u}'; (KOK / 'icerik' / yol).mkdir(parents=True, exist_ok=True); testler = []
    for t in range(n):
        sorular = []
        for i in range(t * len(L) // n, (t + 1) * len(L) // n):
            q = L[i]; d = [j for j, x in enumerate(q['sik']) if x[0] == '*']; assert len(d) == 1, q
            duz = q['aciklama'].startswith('!')
            siklar = [{'id': 'abcdefgh'[j], 'metin': x.lstrip('*')} for j, x in enumerate(q['sik'])]
            s = {'id': f'blg-isl-dis-{u}-s{i + 1:03}', 'surum': 1, 'durum': 'yayinda', 'tip': 'coktan-secmeli', 'zorluk': 'kolay', 'duzey': 'hatirlama', 'mufredatKonusu': q['konu'], 'soru': q['soru'], 'siklar': siklar,
                 'dogru': 'abcdefgh'[d[0]], 'aciklama': q['aciklama'].lstrip('!') + ('\n\n**Not:** Arşivde işaretli cevap yanlıştı ya da eksikti; burada düzeltildi.' if duz else ''), 'kaynakYeri': {'belge': q['belge']}}
            if any(re.match(r'(Yukarıdakilerin )?[Hh]epsi|Hiçbiri|İkisi de|Her iki|Doğru$', x['metin']) for x in siklar): s['sabitSik'] = True
            sorular.append(s)
        ad = f'{ana[u]} - Dış kaynak testi' + (f' {t + 1}' if n > 1 else '')
        (KOK / 'icerik' / yol / f'test-{t + 1:02}.json').write_text(json.dumps({'id': f'blg-isl-dis-{u}-t{t + 1:02}', 'tur': 'test', 'baslik': ad, 'alan': 'bilgisayar', 'ders': 'isletim-sistemleri', 'kaynak': 'dis-kaynak', 'unite': u, 'surum': 1, 'sorular': sorular}, ensure_ascii=False, indent=2) + '\n')
        testler.append(f'{yol}/test-{t + 1:02}.json')
    kaynak['uniteler'].append({'id': u, 'ad': ana[u], 'testler': testler}); print(u, len(L), n)
(KOK / 'icerik/bilgisayar/isletim-sistemleri/dis-kaynak/kaynak.json').write_text(json.dumps(kaynak, ensure_ascii=False, indent=2) + '\n')
