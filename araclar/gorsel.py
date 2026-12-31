"""İçerik görselleri: çizelgeleme benzetimi ve SVG üretimi. Renkler sitedeki g-... sınıflarından gelir."""
from html import escape

def cizelgele(J, alg, q=None):
    """J: {ad: (varış, süre[, öncelik])}; küçük sayı yüksek öncelik. alg: FCFS, SJF, SRTF, PP (preemptive öncelikli), RR.
    Eşitlikte çalışan proses sürer. RR'de aynı anda gelen yeni proses, dilimi biten prosesten önce kuyruğa girer.
    Döner: [(ad, baş, son)], bekleme, yanıt, tamamlanma"""
    kalan = {k: v[1] for k, v in J.items()}; t = 0; seg = []; bitis = {}; ilk = {}; kuyruk = []; giren = set(); cur = None; dilim = 0
    def ekle():
        for k, v in sorted(J.items(), key=lambda x: x[1][0]):
            if v[0] <= t and k not in giren: kuyruk.append(k); giren.add(k)
    ekle()
    while len(bitis) < len(J):
        if cur is None or alg in ('SRTF', 'PP'):
            hazir = kuyruk + ([cur] if cur else [])
            if not hazir: t += 1; ekle(); continue
            olcu = {'FCFS': lambda k: (J[k][0],), 'SJF': lambda k: (kalan[k], J[k][0]), 'SRTF': lambda k: (kalan[k], k != cur, J[k][0]), 'PP': lambda k: (J[k][2], k != cur)}
            y = kuyruk[0] if alg == 'RR' else min(hazir, key=olcu[alg])
            if y != cur:
                kuyruk.remove(y)
                if cur: kuyruk.append(cur)
                cur = y; dilim = q or 0
        ilk.setdefault(cur, t)
        if seg and seg[-1][0] == cur and seg[-1][2] == t: seg[-1][2] = t + 1
        else: seg.append([cur, t, t + 1])
        kalan[cur] -= 1; t += 1; dilim -= 1; ekle()
        if kalan[cur] == 0: bitis[cur] = t; cur = None
        elif alg == 'RR' and dilim == 0: kuyruk.append(cur); cur = None
    return seg, {k: bitis[k] - J[k][0] - J[k][1] for k in J}, {k: ilk[k] - J[k][0] for k in J}, {k: bitis[k] - J[k][0] for k in J}

ort = lambda d: sum(d.values()) / len(d)

def svg(yukseklik, ic, ad=''):
    """ad: ok ucu kimliğini sayfada benzersiz tutar."""
    ok = f'<defs><marker id="ok-{ad}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path class="g-ok" d="M0 0L10 5L0 10z"/></marker></defs>' if ad else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 328 {yukseklik}">{ok}{ic}</svg>\n'

def yazi(x, y, s, sinif='', capa='middle'):
    if not s: return ''
    return f'<text x="{x:g}" y="{y:g}" font-size="16" text-anchor="{capa}" class="g-yazi {sinif}">{escape(s)}</text>'

def cizge(dugum, kenar, yukseklik, ad='', yaricap=18, vurgu=()):
    """Çizge veya ağaç. dugum: {etiket: (x, y)}; kenar: [(a, b[, ağırlık])]. ad verilirse kenarlar yönlüdür (ok).
    vurgu: farklı renkle gösterilecek düğüm etiketleri. Aynı etiket iki kez gerekiyorsa sonuna boşluk eklenir."""
    ic = ''
    for a, b, *w in kenar:
        (x1, y1), (x2, y2) = dugum[a], dugum[b]; u = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5; dx, dy = (x2 - x1) / u, (y2 - y1) / u
        r2 = yaricap + (3 if ad else 0)
        ic += f'<path class="g-cizgi"' + (f' marker-end="url(#ok-{ad})"' if ad else '') + f' d="M{x1 + dx * yaricap:.1f} {y1 + dy * yaricap:.1f}L{x2 - dx * r2:.1f} {y2 - dy * r2:.1f}"/>'
        if w: ic += yazi((x1 + x2) / 2 + dy * 13, (y1 + y2) / 2 - dx * 13 + 6, str(w[0]))
    for e, (x, y) in dugum.items(): ic += f'<circle class="{"g-p2" if e in vurgu else "g-p1"}" cx="{x}" cy="{y}" r="{yaricap}"/>' + yazi(x, y + 6, e.strip())
    return svg(yukseklik, ic, ad)

def agac(a, adim=56, ust=26, vurgu=()):
    """İkili ağaç: a = (etiket, sol, sağ) iç içe; yaprak yalnızca etiket, boş çocuk None. En çok 8-9 düğüm genişliği telefona sığar."""
    d, k, sira = {}, [], [0]
    def gez(x, der):
        if x is None: return None
        e, l, r = x if isinstance(x, tuple) else (x, None, None); e = str(e)
        while e in d: e += ' '
        d[e] = None; s = gez(l, der + 1); d[e] = (sira[0], ust + der * adim); sira[0] += 1; t = gez(r, der + 1)
        for c in (s, t):
            if c: k.append((e, c))
        return e
    gez(a, 0); n = sira[0]; w = min(44, 288 / max(1, n - 1)); bas = 164 - w * (n - 1) / 2
    d = {e: (round(bas + i * w, 1), y) for e, (i, y) in d.items()}
    return cizge(d, k, int(max(y for _, y in d.values()) + 26), yaricap=min(18, int(w / 2 + 6)) if n > 8 else 18, vurgu=vurgu)

def dizi(deger, vurgu=(), indis=True, ust=''):
    """Dizi kutuları; en çok 10 göz. vurgu: renkli gözlerin indisleri."""
    n = len(deger); w = min(44, 308 / n); x0 = 164 - w * n / 2; y0 = 26 if ust else 4; ic = yazi(164, 18, ust, 'g-soluk')
    for i, v in enumerate(deger):
        ic += f'<rect class="{"g-p2" if i in vurgu else "g-kutu"}" x="{x0 + i * w:.1f}" y="{y0}" width="{w:.1f}" height="36"/>' + yazi(x0 + (i + .5) * w, y0 + 24, str(v))
        if indis: ic += yazi(x0 + (i + .5) * w, y0 + 56, str(i), 'g-soluk')
    return svg(y0 + (64 if indis else 40), ic)

def kareler(adimlar):
    """Dizinin adım adım hâli, alt alta. adimlar: [(açıklama, değerler, renkli, eldeki eleman ya da None)].
    renkli: baştan kaç gözün renkleneceği (sayı) ya da {indis: 1..4} renk sözlüğü. Değer None ise göz boştur.
    Eldeki eleman sağda ayrı durur. Açıklama en çok 36 karakter; en çok 10 göz."""
    ic, y = '', 0; elli = any(e is not None for *_, e in adimlar); n = max(len(d) for _, d, *_ in adimlar); w = min(42, (236 if elli else 316) / n)
    for ac, deg, renk, el in adimlar:
        ic += yazi(6, y + 20, ac, '', 'start'); renk = renk if isinstance(renk, dict) else {i: 1 for i in range(renk) if deg[i] is not None}
        for i, v in enumerate(deg):
            ic += f'<rect class="{"g-p%d" % renk[i] if i in renk else "g-kutu"}" x="{6 + i * w:.1f}" y="{y + 30}" width="{w:.1f}" height="38"/>' + yazi(6 + (i + .5) * w, y + 55, '' if v is None else str(v))
        if el is not None: ic += yazi(260, y + 55, 'elde', 'g-soluk') + f'<rect class="g-p2" x="280" y="{y + 30}" width="42" height="38"/>' + yazi(301, y + 55, str(el))
        y += 92
    return svg(y - 16, ic)

def liste(deger, vurgu=(), ad='l', cift=False, dairesel=False, bas='head'):
    """Bağlı liste: kutular ve oklar; en çok 5 düğüm. vurgu: renkli düğüm indisleri. cift: iki yönlü, dairesel: sondan başa ok."""
    n = len(deger); w = 44; ara = min(34, (300 - n * w) / max(1, n - (0 if dairesel else 0))); x0 = 10; ic = yazi(x0 + w / 2, 18, bas, 'g-soluk') if bas else ''; ok = f'marker-end="url(#ok-{ad})"'; ic += f'<path class="g-cizgi" {ok} d="M{x0 + w / 2} 24L{x0 + w / 2} 40"/>' if bas else ''
    for i, v in enumerate(deger):
        x = x0 + i * (w + ara); ic += f'<rect class="{"g-p2" if i in vurgu else "g-p1"}" x="{x:.1f}" y="42" width="{w}" height="38"/>' + yazi(x + w / 2, 67, str(v))
        if i < n - 1:
            ic += f'<path class="g-cizgi" {ok} d="M{x + w:.1f} {54 if cift else 61}L{x + w + ara - 1:.1f} {54 if cift else 61}"/>'
            if cift: ic += f'<path class="g-cizgi" {ok} d="M{x + w + ara:.1f} 69L{x + w + 1:.1f} 69"/>'
        elif dairesel: ic += f'<path class="g-cizgi" {ok} d="M{x + w / 2:.1f} 80L{x + w / 2:.1f} 102L{x0 + w / 2} 102L{x0 + w / 2} 82"/>'
        else: ic += f'<path class="g-cizgi" {ok} d="M{x + w:.1f} 61L{x + w + 12:.1f} 61"/>' + yazi(x + w + 15, 67, '∅', 'g-soluk', 'start')
    return svg(112 if dairesel else 88, ic, ad)

def altalta(parcalar):
    """Birkaç çizimi başlıklarıyla alt alta tek görsel yapar (ağaç, çizge, liste adımları). parcalar: [(başlık, svg metni)]. Başlık en çok 36 karakter."""
    import re
    ic, y = '', 0
    for baslik, s in parcalar:
        h = int(re.search(r'viewBox="0 0 \d+ (\d+)"', s)[1]); govde = re.sub(r'^<svg[^>]*>|</svg>\s*$', '', s)
        ic += yazi(6, y + 20, baslik, '', 'start') + f'<g transform="translate(0 {y + 30})">{govde}</g>'; y += h + 42
    return svg(y - 8, ic)

def gantt(seg):
    """Her prosese bir satır; dikey çizgiler birer ms."""
    adlar = sorted({s[0] for s in seg}); son = max(s[2] for s in seg)
    x0, w, h = 34, 328 - 34 - 12, 34; u = w / son; alt = 6 + h * len(adlar)
    ic = ''.join(f'<line class="g-izgara" x1="{x0 + i * u:.2f}" y1="6" x2="{x0 + i * u:.2f}" y2="{alt}"/>' for i in range(son + 1))
    for n, a in enumerate(adlar):
        ic += yazi(x0 - 8, 6 + h * n + 23, a, capa='end')
        for s, b, e in seg:
            if s == a: ic += f'<rect class="g-p{n + 1}" x="{x0 + b * u:.2f}" y="{6 + h * n + 5}" width="{(e - b) * u:.2f}" height="{h - 10}" rx="3"/>'
    ic += f'<line class="g-cizgi" x1="{x0}" y1="{alt}" x2="{328 - 12}" y2="{alt}"/>'
    ic += ''.join(yazi(x0 + i * u, alt + 20, str(i)) for i in range(0, son + 1, 2))
    return svg(alt + 46, ic + yazi(x0 + w / 2, alt + 40, 'zaman (ms)', 'g-soluk'))

def periyodik(T, alg, son):
    """T: {ad: (periyot, süre)}, deadline = periyot sonu. alg: RM veya EDF. Eşitlikte çalışan sürer.
    Döner: [(ad, baş, son, geç mi)], [(ad, kaçan deadline)]"""
    isler = []; seg = []; cur = None
    for t in range(son):
        isler += [dict(ad=a, d=t + p, kalan=c) for a, (p, c) in T.items() if t % p == 0]
        hazir = [i for i in isler if i['kalan']]
        if not hazir: cur = None; continue
        cur = min(hazir, key=lambda i: ((T[i['ad']][0] if alg == 'RM' else i['d']), i is not cur, i['d']))
        gec = t >= cur['d']; cur['kalan'] -= 1
        if not cur['kalan']: cur['bitti'] = t + 1
        if seg and seg[-1][0] == cur['ad'] and seg[-1][2] == t and seg[-1][3] == gec and seg[-1][4] is cur: seg[-1][2] = t + 1
        else: seg.append([cur['ad'], t, t + 1, gec, cur])
    return [tuple(s[:4]) for s in seg], [(i['ad'], i['d']) for i in isler if i['d'] <= son and i.get('bitti', son + 1) > i['d']]

def gantt_periyodik(seg, kacan, T, son, ad):
    """Her göreve bir satır; aşağı oklar deadline, kesikli kutu geç kalan iş."""
    x0, w, h = 34, 328 - 34 - 12, 56; u = w / son; alt = 6 + h * len(T)
    ic = ''.join(f'<line class="g-izgara" x1="{x0 + i * u:.2f}" y1="6" x2="{x0 + i * u:.2f}" y2="{alt}"/>' for i in range(son + 1))
    for n, (a, (p, _)) in enumerate(T.items()):
        y = 6 + h * n
        ic += yazi(x0 - 8, y + 44, a, capa='end')
        ic += ''.join(f'<path class="g-cizgi" marker-end="url(#ok-{ad})" d="M{x0 + d * u:.2f} {y + 2}V{y + 24}"/>' for d in range(p, son + 1, p))
        for s, b, e, gec in seg:
            if s == a: ic += f'<rect class="g-p{n + 1}{" g-kesik" if gec else ""}" x="{x0 + b * u:.2f}" y="{y + 27}" width="{(e - b) * u:.2f}" height="24" rx="3"/>'
        for s, d in kacan:
            if s == a: ic += yazi(x0 + d * u + 8, y + 18, 'kaçtı', capa='start')
    ic += f'<line class="g-cizgi" x1="{x0}" y1="{alt}" x2="{328 - 12}" y2="{alt}"/>'
    ic += ''.join(yazi(x0 + i * u, alt + 20, str(i)) for i in range(0, son + 1, 2))
    return svg(alt + 46, ic + yazi(x0 + w / 2, alt + 40, 'zaman (ms), ok: deadline', 'g-soluk'), ad)
