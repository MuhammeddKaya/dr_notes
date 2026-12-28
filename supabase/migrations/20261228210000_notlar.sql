-- Kişisel ünite notları. Görseller "notlar" adlı özel depolama alanında <kullanıcı>/<görsel> yolunda durur.
create table public.notlar (
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null,
  unite text not null check (char_length(unite) <= 200),   -- alan/ders/kaynak/ünite; içerik güncellense de değişmez
  sira double precision not null default 0,
  html text not null default '' check (char_length(html) <= 200000),
  gorseller jsonb not null default '[]',                   -- [{ id, aciklama }]
  silindi boolean not null default false,
  olusturuldu timestamptz not null,
  guncellendi timestamptz not null,
  primary key (kullanici_id, id)
);
alter table public.notlar enable row level security;
revoke all on public.notlar from anon, authenticated;
grant select, insert, update, delete on public.notlar to authenticated;
create policy kendi_verisi on public.notlar for all to authenticated
  using ((select auth.uid()) = kullanici_id) with check ((select auth.uid()) = kullanici_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notlar', 'notlar', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
create policy notlar_kendi_gorselleri on storage.objects for all to authenticated
  using (bucket_id = 'notlar' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'notlar' and (storage.foldername(name))[1] = (select auth.uid())::text);
