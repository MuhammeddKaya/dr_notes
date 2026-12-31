"""Tek kaynağı dış arşiv olan dersin kaynak.json dosyasını klasördeki ünitelerden kurar (yalnızca kişisel derlemeye girer).
Kullanım: python3 araclar/dis-ders.py   Yeni ünite için ADLAR listesine satır eklenir."""
import json, pathlib
IC = pathlib.Path(__file__).resolve().parent.parent / 'icerik'
YOL = 'bilgisayar/veri-yapilari/dis-kaynak'
ADLAR = ['Diziler ve Linked List (Bağlantılı Liste)', 'Stack (Yığıt) ve Queue (Kuyruk)', 'Tree (Ağaçlar)', 'Graph (Graflar)', 'Complexity (Algoritma Karmaşıklığı)', 'Recursion (Özyineleme)', 'Sorting (Sıralama Algoritmaları)', 'Searching (Arama Algoritmaları)', 'Algoritma Tasarım Yaklaşımları']
k = {'id': 'dis-kaynak', 'ad': 'Dış kaynak: ders notları ve testler', 'yazar': 'YTÜ Bilgisayar Mühendisliği öğrenci arşivi', 'uniteler': []}
for n, ad in enumerate(ADLAR, 1):
    u = f'u{n:02}'; d = IC / YOL / u; x = {'id': u, 'ad': ad, 'testler': [f'{YOL}/{u}/{t.name}' for t in sorted(d.glob('test-*.json'))]}
    for alan, dosya in (('konu', 'konu.json'), ('acikUclu', 'acik-uclu.json')):
        if (d / dosya).exists(): x[alan] = f'{YOL}/{u}/{dosya}'
    k['uniteler'].append(x)
(IC / YOL / 'kaynak.json').write_text(json.dumps(k, ensure_ascii=False, indent=2) + '\n')
