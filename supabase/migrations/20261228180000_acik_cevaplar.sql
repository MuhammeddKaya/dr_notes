-- Açık uçlu soruların cevapları. Test başarısından ayrı tutulur.
create table public.acik_cevaplar (
  id uuid primary key,
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  soru_id text not null,
  soru_surum integer not null,
  metin text not null default '' check (char_length(metin) <= 50000),
  acildi timestamptz,                 -- örnek cevabın açıldığı an; sonrasında metin değişmez
  puanlar jsonb,                      -- { ölçüt kimliği: puan }
  puan numeric(6, 2) check (puan >= 0),
  sure_ms integer not null default 0 check (sure_ms >= 0),
  terim boolean not null default false, -- terim açıklamaları açıkken mi yazıldı
  olusturuldu timestamptz not null,
  guncellendi timestamptz not null default now()
);
create index acik_cevaplar_kullanici on public.acik_cevaplar (kullanici_id, id);
alter table public.acik_cevaplar enable row level security;
revoke all on public.acik_cevaplar from anon, authenticated;
grant select, insert, update, delete on public.acik_cevaplar to authenticated;
create policy kendi_verisi on public.acik_cevaplar for all to authenticated
  using ((select auth.uid()) = kullanici_id) with check ((select auth.uid()) = kullanici_id);
