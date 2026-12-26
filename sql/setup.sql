-- =====================================================================
--  ReelShelfMovie — setup v2 (real accounts, no anonymous sign-in)
--  Run the WHOLE file once in: Supabase Dashboard → SQL Editor → New query.
--  It is safe to run more than once.
-- =====================================================================

-- ---------- 1) profiles: one row per user (username, name, phone) ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name  text not null check (char_length(last_name)  between 1 and 40),
  phone      text check (phone is null or phone ~ '^09[0-9]{9}$'),
  created_at timestamptz not null default now()
);

-- username must be unique, ignoring upper/lower case ("Ali" = "ali")
create unique index if not exists profiles_username_key
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (username, first_name, last_name, phone) on public.profiles to authenticated;  -- the user may edit these 4 fields

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------- 2) auto-create the profile when someone signs up ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- users created without our sign-up form (e.g. from the dashboard) get no profile
  if new.raw_user_meta_data ->> 'username' is null then
    return new;
  end if;

  insert into public.profiles (id, username, first_name, last_name, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 3) "is this username free?" (callable before sign-up) ----------
create or replace function public.username_available(u text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(u));
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------- 4) favorites: saved per account ----------
create table if not exists public.favorites (
  user_id      uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  movie_id     bigint not null,
  created_at   timestamptz not null default now(),
  primary key (user_id, movie_id)
);

alter table public.favorites enable row level security;

grant select, insert, delete on public.favorites to authenticated;

drop policy if exists "favorites_select_own" on public.favorites;
drop policy if exists "favorites_insert_own" on public.favorites;
drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_select_own" on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "favorites_insert_own" on public.favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favorites_delete_own" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- 5) comments: only users WITH a phone number can write ----------
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  movie_id   bigint not null,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null check (char_length(name) <= 40),
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_movie_idx on public.comments (movie_id, created_at desc);

-- the old table had default 'Anonymous' for name; the name now always comes from the profile
alter table public.comments alter column name drop default;

-- fill user_id and name from the logged-in account (the browser can't fake them)
create or replace function public.comments_fill()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  select p.username into new.name from public.profiles p where p.id = auth.uid();
  return new;
end;
$$;

drop trigger if exists comments_fill_trg on public.comments;
create trigger comments_fill_trg
  before insert on public.comments
  for each row execute function public.comments_fill();

alter table public.comments enable row level security;

grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;

drop policy if exists "comments_select_all"  on public.comments;
drop policy if exists "comments_insert_own"  on public.comments;
drop policy if exists "comments_delete_own"  on public.comments;

create policy "comments_select_all" on public.comments
  for select using (true);

create policy "comments_insert_own" on public.comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.phone is not null
    )
  );

create policy "comments_delete_own" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- 6) comment votes: like / dislike ----------
alter table public.comments
  add column if not exists likes_count    integer not null default 0,
  add column if not exists dislikes_count integer not null default 0;

create table if not exists public.comment_votes (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  vote       text not null check (vote in ('like', 'dislike')),
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);

alter table public.comment_votes enable row level security;

grant select on public.comment_votes to anon, authenticated;
grant insert, delete on public.comment_votes to authenticated;
grant update (vote) on public.comment_votes to authenticated;

drop policy if exists "votes_select_all" on public.comment_votes;
drop policy if exists "votes_insert_own" on public.comment_votes;
drop policy if exists "votes_update_own" on public.comment_votes;
drop policy if exists "votes_delete_own" on public.comment_votes;

create policy "votes_select_all" on public.comment_votes
  for select using (true);

create policy "votes_insert_own" on public.comment_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.phone is not null
    )
  );

create policy "votes_update_own" on public.comment_votes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.phone is not null
    )
  );

create policy "votes_delete_own" on public.comment_votes
  for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.sync_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    update public.comments
       set likes_count    = likes_count    - (old.vote = 'like')::int,
           dislikes_count = dislikes_count - (old.vote = 'dislike')::int
     where id = old.comment_id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    update public.comments
       set likes_count    = likes_count    + (new.vote = 'like')::int,
           dislikes_count = dislikes_count + (new.vote = 'dislike')::int
     where id = new.comment_id;
  end if;

  return null;
end;
$$;

drop trigger if exists comment_votes_sync on public.comment_votes;
create trigger comment_votes_sync
  after insert or update or delete on public.comment_votes
  for each row execute function public.sync_vote_counts();

-- when a username changes, update the name shown on the old comments too
create or replace function public.sync_comment_names()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.username is distinct from old.username then
    update public.comments set name = new.username where user_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_sync_names on public.profiles;
create trigger profiles_sync_names
  after update of username on public.profiles
  for each row execute function public.sync_comment_names();


-- ---------- 7) the ratings table is not used anymore ----------
drop table if exists public.ratings;

-- ---------- OPTIONAL clean-up of the old anonymous era ----------
-- Old comments written by anonymous visitors can no longer be deleted by anyone.
-- If you want to remove them, uncomment the next line:
-- delete from public.comments where user_id in (select id from auth.users where is_anonymous);
-- (Anonymous users themselves: Dashboard → Authentication → Users → filter "Anonymous" → delete.)
alter table public.favorites
  drop column title,
  drop column poster_path,
  drop column vote_average,
  drop column release_date;