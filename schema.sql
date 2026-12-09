-- Safe to run more than once.
create table if not exists public.qr_shops(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users on delete cascade,
  shop_name text not null check(length(shop_name) between 1 and 80),
  owner_name text not null default '', phone text not null default '',
  category text not null default 'Other', address text default '',
  token text not null unique default replace(gen_random_uuid()::text,'-','') check(length(token)>=32),
  created_at timestamptz not null default now());
create table if not exists public.qr_feedback(
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.qr_shops on delete cascade,
  rating int not null check(rating between 1 and 5),
  category text not null check(category in('Product quality','Customer service','Pricing','Cleanliness','Product availability','Other')),
  comment text not null default '' check(length(comment)<=500),
  status text not null default 'Pending' check(status in('Pending','In progress','Resolved')),
  created_at timestamptz not null default now());
create index if not exists qr_feedback_shop_created on public.qr_feedback(shop_id,created_at desc);
alter table public.qr_shops enable row level security;
alter table public.qr_feedback enable row level security;
revoke all on public.qr_shops, public.qr_feedback from anon, authenticated;
grant select, insert on public.qr_shops to authenticated;
grant update(shop_name,owner_name,phone,category,address,token) on public.qr_shops to authenticated;
grant select, update(status) on public.qr_feedback to authenticated;
drop policy if exists own_shop on public.qr_shops;
create policy own_shop on public.qr_shops to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists own_read on public.qr_feedback;
create policy own_read on public.qr_feedback for select to authenticated using(shop_id in(select id from public.qr_shops where owner_id=auth.uid()));
drop policy if exists own_status on public.qr_feedback;
create policy own_status on public.qr_feedback for update to authenticated using(shop_id in(select id from public.qr_shops where owner_id=auth.uid()));
create or replace function public.qr_shop_name(p_token text) returns text language sql security definer set search_path='' as
$$ select shop_name from public.qr_shops where token=p_token $$;
create or replace function public.qr_submit(p_token text,p_rating int,p_category text,p_comment text) returns void language plpgsql security definer set search_path='' as $$
declare s uuid;
begin
  select id into s from public.qr_shops where token=p_token for update;
  if s is null then raise exception 'This QR code is not active.'; end if;
  if (select count(*) from public.qr_feedback where shop_id=s and created_at>now()-interval '1 minute')>=10
    then raise exception 'Too many responses just now. Try again in a minute.'; end if;
  insert into public.qr_feedback(shop_id,rating,category,comment) values(s,p_rating,p_category,trim(coalesce(p_comment,'')));
end $$;
create or replace function public.qr_new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb := new.raw_user_meta_data;
begin
  if coalesce(m->>'shop_name','')<>'' then
    insert into public.qr_shops(owner_id,shop_name,owner_name,phone,category,address)
    values(new.id,left(m->>'shop_name',80),coalesce(m->>'owner_name',''),coalesce(m->>'phone',''),coalesce(m->>'category','Other'),coalesce(m->>'address',''));
  end if;
  return new;
end $$;
drop trigger if exists qr_on_signup on auth.users;
create trigger qr_on_signup after insert on auth.users for each row execute function public.qr_new_user();
grant execute on function public.qr_shop_name(text), public.qr_submit(text,int,text,text) to anon, authenticated;
revoke execute on function public.qr_new_user() from public, anon, authenticated;
