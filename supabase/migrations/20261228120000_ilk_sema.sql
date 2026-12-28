-- Yeterlilik: kullanıcı verisi. Sorular burada değil, icerik/ klasöründedir.

create table public.profiller (
  kullanici_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  gorunen_ad text not null default '' check (char_length(gorunen_ad) <= 80),
  guncellendi timestamptz not null default now()
);

create table public.denemeler (
  id uuid primary key,
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  test_id text,                       -- karma, tekrar gibi çalışmalarda boş
  tur text not null check (tur in ('test', 'yanlislar', 'tekrar', 'konu', 'isaretli', 'karma')),
  baslik text not null check (char_length(baslik) <= 200),
  mod text not null check (mod in ('calisma', 'sinav')),
  baslangic timestamptz not null,
  bitis timestamptz,
  puan numeric(5, 2) check (puan between 0 and 100),
  durum jsonb not null,               -- soru ve şık sırası, konum, geçen süre, terim açıklaması seçimi
  guncellendi timestamptz not null default now(),
  unique (id, kullanici_id)
);
create index denemeler_kullanici on public.denemeler (kullanici_id, id);

create table public.cevaplar (
  deneme_id uuid not null,
  soru_id text not null,
  kullanici_id uuid not null default auth.uid(),
  soru_surum integer not null,
  secilen text,                       -- boş bırakıldıysa null
  dogru boolean not null,
  sure_ms integer not null default 0 check (sure_ms >= 0),
  zaman timestamptz not null,
  primary key (deneme_id, soru_id),
  -- Cevap yalnızca aynı kullanıcının denemesine bağlanabilir.
  foreign key (deneme_id, kullanici_id) references public.denemeler (id, kullanici_id) on delete cascade
);
create index cevaplar_kullanici on public.cevaplar (kullanici_id, deneme_id, soru_id);

create table public.soru_durumu (
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  soru_id text not null,
  aralik_gun integer not null check (aralik_gun in (1, 3, 7, 16, 35)),
  sonraki_tekrar date not null,
  son_dogru boolean not null,
  guncellendi timestamptz not null default now(),
  primary key (kullanici_id, soru_id)
);

create table public.isaretler (
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  soru_id text not null,
  kisisel_not text not null default '' check (char_length(kisisel_not) <= 4000),
  silindi boolean not null default false,
  guncellendi timestamptz not null default now(),
  primary key (kullanici_id, soru_id)
);

create table public.hata_bildirimleri (
  id uuid primary key,
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  soru_id text not null,
  soru_surum integer not null,
  aciklama text not null check (char_length(aciklama) between 1 and 2000),
  durum text not null default 'yeni' check (durum in ('yeni', 'inceleniyor', 'cozuldu', 'reddedildi')),
  olusturuldu timestamptz not null default now()
);
create index hata_bildirimleri_kullanici on public.hata_bildirimleri (kullanici_id);

-- Satır düzeyi güvenlik: herkes yalnızca kendi satırlarını görür ve yazar.
do $$
declare t text;
begin
  foreach t in array array['profiller', 'denemeler', 'cevaplar', 'soru_durumu', 'isaretler'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy kendi_verisi on public.%I for all to authenticated
         using ((select auth.uid()) = kullanici_id) with check ((select auth.uid()) = kullanici_id)', t);
  end loop;
end $$;

-- Bildirimi kullanıcı ekler ve görür; durumunu değiştiremez.
alter table public.hata_bildirimleri enable row level security;
revoke all on public.hata_bildirimleri from anon, authenticated;
grant select on public.hata_bildirimleri to authenticated;
grant insert (id, kullanici_id, soru_id, soru_surum, aciklama, olusturuldu) on public.hata_bildirimleri to authenticated;
create policy kendi_bildirimi_gor on public.hata_bildirimleri for select to authenticated
  using ((select auth.uid()) = kullanici_id);
create policy kendi_bildirimi_ekle on public.hata_bildirimleri for insert to authenticated
  with check ((select auth.uid()) = kullanici_id);

-- Kullanıcı kendi hesabını siler; bağlı bütün satırlar da silinir.
create function public.hesabimi_sil() returns void
language sql security definer set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()) $$;
revoke all on function public.hesabimi_sil() from public, anon;
grant execute on function public.hesabimi_sil() to authenticated;
