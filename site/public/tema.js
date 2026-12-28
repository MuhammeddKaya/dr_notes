// Sayfa çizilmeden önce kayıtlı temayı uygula (parlama olmasın).
try { const t = localStorage.getItem('yeterlilik:tema'); if (t === 'acik' || t === 'koyu') document.documentElement.dataset.tema = t } catch {}
