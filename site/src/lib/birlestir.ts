import type { Veri } from './tipler'

export const bosVeri = (): Veri => ({
  profil: { ad: '', guncel: new Date(0).toISOString() },
  denemeler: {}, tekrar: {}, isaretler: {}, bildirimler: {}, acik: {}, okunan: {}, kirli: [],
})

const zaman = (s: string) => Date.parse(s) || 0

/** b, a'nın üstüne eklenir; aynı kayıtta sonradan güncellenen kazanır. */
export function birlestir(a: Veri, b: Veri): Veri {
  const sec = <T extends { guncel: string }>(x: Record<string, T>, y: Record<string, T>) => {
    const s = { ...x }
    for (const [k, v] of Object.entries(y)) if (!s[k] || zaman(v.guncel) > zaman(s[k].guncel)) s[k] = v
    return s
  }
  const p = zaman(b.profil.guncel) > zaman(a.profil.guncel) ? b.profil : a.profil, kirli = [...new Set([...a.kirli, ...b.kirli])]
  const denemeler = sec(a.denemeler, b.denemeler)
  for (const k of kirli) if (k.startsWith('x:')) delete denemeler[k.slice(2)] // cihazda silindi, sunucudan geri gelmesin
  return {
    profil: { ad: p.ad, guncel: p.guncel },
    denemeler,
    tekrar: sec(a.tekrar, b.tekrar),
    isaretler: sec(a.isaretler, b.isaretler),
    bildirimler: { ...a.bildirimler, ...b.bildirimler },
    acik: sec(a.acik, b.acik),
    okunan: sec(a.okunan, b.okunan),
    kirli,
  }
}
