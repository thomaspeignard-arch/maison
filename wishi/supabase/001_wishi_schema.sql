-- Wishi : schéma (tables préfixées wishi_ dans public, projet partagé "kind")

create table public.wishi_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'self' check (kind in ('self','kid')),
  name text not null check (char_length(name) between 1 and 40),
  avatar text not null default 'knight',
  color text not null default '#2EE6A6',
  birthday date,
  she boolean,
  facts text,
  approval boolean not null default true,
  budget int not null default 50,
  xp int not null default 0,
  created_at timestamptz not null default now()
);
create unique index wishi_profiles_one_self on public.wishi_profiles(owner_user) where kind = 'self';

create table public.wishi_managers (
  profile_id uuid not null references public.wishi_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (profile_id, user_id)
);
create index on public.wishi_managers(user_id);

create table public.wishi_friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index on public.wishi_friends(friend_id);

create table public.wishi_invites (
  code text primary key,
  inviter uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.wishi_logins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text not null unique,
  email text not null,
  updated_at timestamptz not null default now()
);

create table public.wishi_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.wishi_profiles(id) on delete cascade,
  kind text not null default 'thing' check (kind in ('thing','moment')),
  title text not null check (char_length(title) between 1 and 140),
  store text,
  price numeric(10,2),
  url text,
  image_url text,
  note text,
  when_label text,
  likes int not null default 2 check (likes between 1 and 3),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  received_at timestamptz,
  given_by uuid references auth.users(id) on delete set null,
  thanked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.wishi_items(profile_id);

create table public.wishi_reservations (
  item_id uuid primary key references public.wishi_items(id) on delete cascade,
  reserver uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode text not null default 'offline' check (mode in ('offline','wishi','moment')),
  when_label text,
  message text check (message is null or char_length(message) <= 500),
  card_style int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.wishi_reservations(reserver);

create table public.wishi_suggestions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.wishi_profiles(id) on delete cascade,
  from_user uuid not null default auth.uid() references auth.users(id) on delete cascade,
  is_proposal boolean not null default false,
  title text not null check (char_length(title) between 1 and 140),
  store text, price numeric(10,2), url text, image_url text, note text,
  status text not null default 'pending' check (status in ('pending','accepted','declined','has','auto')),
  reason text,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index on public.wishi_suggestions(profile_id);

create table public.wishi_hearts (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  message text check (message is null or char_length(message) <= 120),
  created_at timestamptz not null default now()
);
create index on public.wishi_hearts(to_user);

create table public.wishi_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.wishi_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  date date not null,
  created_at timestamptz not null default now()
);

create table public.wishi_notifs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  actor uuid references auth.users(id) on delete set null,
  text text not null,
  actor_name text,
  link jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.wishi_notifs(user_id, created_at desc);

-- ---------- helpers ----------
create or replace function public.wishi_is_manager(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from wishi_managers where profile_id = p and user_id = auth.uid());
$$;

create or replace function public.wishi_are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from wishi_friends where user_id = a and friend_id = b);
$$;

create or replace function public.wishi_can_view(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from wishi_managers m
    where m.profile_id = p
      and (m.user_id = auth.uid()
           or exists (select 1 from wishi_friends f where f.user_id = auth.uid() and f.friend_id = m.user_id))
  );
$$;

create or replace function public.wishi_is_subject(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from wishi_profiles where id = p and kind = 'self' and owner_user = auth.uid());
$$;

create or replace function public.wishi_item_profile(i uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select profile_id from wishi_items where id = i;
$$;

create or replace function public.wishi_user_name(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select name from wishi_profiles where owner_user = u and kind = 'self'), 'Quelqu''un');
$$;

create or replace function public.wishi_notify(target uuid, k text, who uuid, msg text, lnk jsonb)
returns void language sql security definer set search_path = public as $$
  insert into wishi_notifs(user_id, kind, actor, text, link)
  select target, k, who, msg, lnk where target is not null and target is distinct from who;
$$;

-- ---------- RLS ----------
alter table public.wishi_profiles enable row level security;
alter table public.wishi_managers enable row level security;
alter table public.wishi_friends enable row level security;
alter table public.wishi_invites enable row level security;
alter table public.wishi_logins enable row level security;
alter table public.wishi_items enable row level security;
alter table public.wishi_reservations enable row level security;
alter table public.wishi_suggestions enable row level security;
alter table public.wishi_hearts enable row level security;
alter table public.wishi_events enable row level security;
alter table public.wishi_notifs enable row level security;

create policy p_sel on public.wishi_profiles for select to authenticated using (public.wishi_can_view(id) or owner_user = auth.uid());
create policy p_ins on public.wishi_profiles for insert to authenticated with check (owner_user = auth.uid());
create policy p_upd on public.wishi_profiles for update to authenticated using (public.wishi_is_manager(id)) with check (public.wishi_is_manager(id));
create policy p_del on public.wishi_profiles for delete to authenticated using (owner_user = auth.uid() and kind = 'kid');

create policy m_sel on public.wishi_managers for select to authenticated using (public.wishi_can_view(profile_id));
create policy m_ins on public.wishi_managers for insert to authenticated with check (
  public.wishi_is_manager(profile_id) and public.wishi_are_friends(auth.uid(), user_id));
create policy m_del on public.wishi_managers for delete to authenticated using (public.wishi_is_manager(profile_id) and user_id <> (select owner_user from public.wishi_profiles where id = profile_id));

create policy f_sel on public.wishi_friends for select to authenticated using (user_id = auth.uid() or friend_id = auth.uid());

create policy inv_sel on public.wishi_invites for select to authenticated using (inviter = auth.uid());
create policy inv_ins on public.wishi_invites for insert to authenticated with check (inviter = auth.uid());

create policy i_sel on public.wishi_items for select to authenticated using (public.wishi_can_view(profile_id));
create policy i_ins on public.wishi_items for insert to authenticated with check (public.wishi_is_manager(profile_id));
create policy i_upd on public.wishi_items for update to authenticated using (public.wishi_is_manager(profile_id)) with check (public.wishi_is_manager(profile_id));
create policy i_del on public.wishi_items for delete to authenticated using (public.wishi_is_manager(profile_id));

create policy r_sel on public.wishi_reservations for select to authenticated using (
  reserver = auth.uid()
  or (public.wishi_can_view(public.wishi_item_profile(item_id)) and not public.wishi_is_subject(public.wishi_item_profile(item_id))));
create policy r_ins on public.wishi_reservations for insert to authenticated with check (
  reserver = auth.uid()
  and public.wishi_can_view(public.wishi_item_profile(item_id))
  and not public.wishi_is_subject(public.wishi_item_profile(item_id)));
create policy r_upd on public.wishi_reservations for update to authenticated using (reserver = auth.uid()) with check (reserver = auth.uid());
create policy r_del on public.wishi_reservations for delete to authenticated using (reserver = auth.uid());

create policy s_sel on public.wishi_suggestions for select to authenticated using (from_user = auth.uid() or public.wishi_is_manager(profile_id));
create policy s_ins on public.wishi_suggestions for insert to authenticated with check (
  from_user = auth.uid() and public.wishi_can_view(profile_id) and status = 'pending');
create policy s_del on public.wishi_suggestions for delete to authenticated using (from_user = auth.uid() and status = 'pending');

create policy h_sel on public.wishi_hearts for select to authenticated using (from_user = auth.uid() or to_user = auth.uid());
create policy h_ins on public.wishi_hearts for insert to authenticated with check (from_user = auth.uid() and public.wishi_are_friends(auth.uid(), to_user));

create policy e_sel on public.wishi_events for select to authenticated using (public.wishi_can_view(profile_id));
create policy e_ins on public.wishi_events for insert to authenticated with check (public.wishi_is_manager(profile_id));
create policy e_del on public.wishi_events for delete to authenticated using (public.wishi_is_manager(profile_id));

create policy n_sel on public.wishi_notifs for select to authenticated using (user_id = auth.uid());
create policy n_upd on public.wishi_notifs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy n_del on public.wishi_notifs for delete to authenticated using (user_id = auth.uid());

-- ---------- triggers ----------
create or replace function public.wishi_profile_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into wishi_managers(profile_id, user_id) values (new.id, new.owner_user) on conflict do nothing;
  return new;
end $$;
create trigger wishi_profile_ai after insert on public.wishi_profiles for each row execute function public.wishi_profile_after_insert();

create or replace function public.wishi_item_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare pr wishi_profiles; who text; msg text;
begin
  if new.created_by is distinct from auth.uid() then return new; end if; -- validated proposals notify elsewhere
  select * into pr from wishi_profiles where id = new.profile_id;
  who := wishi_user_name(auth.uid());
  msg := case when pr.kind = 'self' then 'a ajouté « ' || new.title || ' » à sa liste'
              else 'a ajouté « ' || new.title || ' » à la liste de ' || pr.name end;
  insert into wishi_notifs(user_id, kind, actor, text, link)
  select distinct f.friend_id, 'list', auth.uid(), msg, jsonb_build_object('profile', pr.id)
  from wishi_managers m join wishi_friends f on f.user_id = m.user_id
  where m.profile_id = pr.id and f.friend_id <> auth.uid()
    and not exists (select 1 from wishi_managers m2 where m2.profile_id = pr.id and m2.user_id = f.friend_id);
  return new;
end $$;
create trigger wishi_item_ai after insert on public.wishi_items for each row execute function public.wishi_item_after_insert();

create or replace function public.wishi_heart_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform wishi_notify(new.to_user, 'heart', new.from_user,
    'vous a envoyé un cœur' || coalesce(' : « ' || new.message || ' »', ''), null);
  return new;
end $$;
create trigger wishi_heart_ai after insert on public.wishi_hearts for each row execute function public.wishi_heart_after_insert();

-- suggestions & propositions: auto-validation, validation désactivée, ou notification aux parents
create or replace function public.wishi_suggestion_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare pr wishi_profiles; who text; existing uuid; new_item uuid;
begin
  select * into pr from wishi_profiles where id = new.profile_id;
  who := wishi_user_name(new.from_user);
  if new.is_proposal then
    select i.id into existing from wishi_items i
      where i.profile_id = pr.id and i.received_at is null and lower(trim(i.title)) = lower(trim(new.title))
        and not exists (select 1 from wishi_reservations r where r.item_id = i.id) limit 1;
    if existing is not null then
      insert into wishi_reservations(item_id, reserver, mode) values (existing, new.from_user, 'offline');
      update wishi_suggestions set status = 'auto', answered_at = now() where id = new.id;
      perform wishi_notify(new.from_user, 'proposal', pr.owner_user, 'C''est validé ! « ' || new.title || ' » était déjà sur la liste de ' || pr.name || ', il est réservé pour vous.', jsonb_build_object('profile', pr.id));
      perform wishi_notify(m.user_id, 'proposal', new.from_user, 'offre « ' || new.title || ' » à ' || pr.name || ' (déjà sur sa liste, validé automatiquement)', jsonb_build_object('profile', pr.id))
        from wishi_managers m where m.profile_id = pr.id;
      return new;
    end if;
    if not pr.approval then
      insert into wishi_items(profile_id, title, store, price, url, image_url, note, created_by)
        values (pr.id, new.title, new.store, new.price, new.url, new.image_url, new.note, new.from_user) returning id into new_item;
      insert into wishi_reservations(item_id, reserver, mode) values (new_item, new.from_user, 'offline');
      update wishi_suggestions set status = 'accepted', answered_at = now() where id = new.id;
      perform wishi_notify(new.from_user, 'proposal', pr.owner_user, 'C''est validé ! « ' || new.title || ' » est réservé pour vous.', jsonb_build_object('profile', pr.id));
      return new;
    end if;
    perform wishi_notify(m.user_id, 'proposal', new.from_user, 'aimerait offrir « ' || new.title || ' » à ' || pr.name, jsonb_build_object('profile', pr.id))
      from wishi_managers m where m.profile_id = pr.id;
  else
    perform wishi_notify(m.user_id, 'suggest', new.from_user,
      case when pr.kind = 'self' then 'vous suggère « ' || new.title || ' »' else 'suggère « ' || new.title || ' » pour ' || pr.name end,
      jsonb_build_object('profile', pr.id))
      from wishi_managers m where m.profile_id = pr.id;
  end if;
  return new;
end $$;
create trigger wishi_suggestion_ai after insert on public.wishi_suggestions for each row execute function public.wishi_suggestion_after_insert();

create or replace function public.wishi_notif_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.actor is not null and new.actor_name is null then new.actor_name := wishi_user_name(new.actor); end if;
  return new;
end $$;
create trigger wishi_notif_bi before insert on public.wishi_notifs for each row execute function public.wishi_notif_before_insert();

-- ---------- RPC ----------
create or replace function public.wishi_bootstrap(p_name text, p_avatar text, p_birthday date)
returns public.wishi_profiles language plpgsql security definer set search_path = public as $$
declare pr wishi_profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into pr from wishi_profiles where owner_user = auth.uid() and kind = 'self';
  if pr.id is null then
    insert into wishi_profiles(owner_user, kind, name, avatar, birthday)
      values (auth.uid(), 'self', p_name, coalesce(p_avatar, 'knight'), p_birthday) returning * into pr;
  end if;
  return pr;
end $$;

create or replace function public.wishi_create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select code into c from wishi_invites where inviter = auth.uid() order by created_at desc limit 1;
  if c is null then
    c := lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    insert into wishi_invites(code, inviter) values (c, auth.uid());
  end if;
  return c;
end $$;

create or replace function public.wishi_invite_info(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('name', p.name, 'avatar', p.avatar, 'color', p.color)
  from wishi_invites i join wishi_profiles p on p.owner_user = i.inviter and p.kind = 'self'
  where i.code = lower(p_code);
$$;

create or replace function public.wishi_accept_invite(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare inv uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select inviter into inv from wishi_invites where code = lower(p_code);
  if inv is null then return json_build_object('ok', false, 'error', 'invitation inconnue'); end if;
  if inv = auth.uid() then return json_build_object('ok', false, 'error', 'self'); end if;
  if exists (select 1 from wishi_friends where user_id = auth.uid() and friend_id = inv) then
    return json_build_object('ok', true, 'already', true, 'name', wishi_user_name(inv));
  end if;
  insert into wishi_friends(user_id, friend_id) values (auth.uid(), inv), (inv, auth.uid()) on conflict do nothing;
  perform wishi_notify(inv, 'friend', auth.uid(), 'a rejoint vos proches sur Wishi', null);
  return json_build_object('ok', true, 'name', wishi_user_name(inv));
end $$;

create or replace function public.wishi_remove_friend(p_friend uuid) returns void
language sql security definer set search_path = public as $$
  delete from wishi_friends where (user_id = auth.uid() and friend_id = p_friend) or (user_id = p_friend and friend_id = auth.uid());
$$;

create or replace function public.wishi_answer_suggestion(p_id uuid, p_status text, p_reason text)
returns json language plpgsql security definer set search_path = public as $$
declare s wishi_suggestions; pr wishi_profiles; new_item uuid; msg text;
begin
  select * into s from wishi_suggestions where id = p_id;
  if s.id is null or not wishi_is_manager(s.profile_id) then raise exception 'not allowed'; end if;
  if s.status <> 'pending' then return json_build_object('ok', false, 'error', 'déjà répondu'); end if;
  if p_status not in ('accepted','declined','has') then raise exception 'bad status'; end if;
  select * into pr from wishi_profiles where id = s.profile_id;
  update wishi_suggestions set status = p_status, reason = p_reason, answered_at = now() where id = p_id;
  if p_status = 'accepted' then
    insert into wishi_items(profile_id, title, store, price, url, image_url, note, created_by)
      values (s.profile_id, s.title, s.store, s.price, s.url, s.image_url, s.note, s.from_user) returning id into new_item;
    if s.is_proposal then
      insert into wishi_reservations(item_id, reserver, mode) values (new_item, s.from_user, 'offline');
    end if;
  end if;
  msg := case
    when p_status = 'accepted' and s.is_proposal then 'a validé votre cadeau « ' || s.title || ' » pour ' || pr.name || ' : il est réservé pour vous'
    when p_status = 'accepted' then 'a ajouté votre idée « ' || s.title || ' » à sa liste'
    when p_status = 'has' then 'vous répond : ' || pr.name || ' a déjà « ' || s.title || ' ». Merci ! Jetez un œil à sa liste'
    else 'vous répond pour « ' || s.title || ' » : ' || coalesce(p_reason, 'merci, mais on préfère autre chose')
  end;
  perform wishi_notify(s.from_user, 'proposal', auth.uid(), msg, jsonb_build_object('profile', s.profile_id));
  return json_build_object('ok', true, 'item', new_item);
end $$;

create or replace function public.wishi_mark_received(p_item uuid) returns json
language plpgsql security definer set search_path = public as $$
declare it wishi_items; pr wishi_profiles; r wishi_reservations; owner_name text;
begin
  select * into it from wishi_items where id = p_item;
  if it.id is null or not wishi_is_manager(it.profile_id) then raise exception 'not allowed'; end if;
  select * into pr from wishi_profiles where id = it.profile_id;
  select * into r from wishi_reservations where item_id = p_item;
  update wishi_items set received_at = now(), given_by = r.reserver, gift_message = r.message, gift_card = r.card_style where id = p_item;
  if r.reserver is not null then
    owner_name := pr.name;
    perform wishi_notify(r.reserver, 'gift', auth.uid(),
      case when pr.kind = 'self' then 'a reçu votre cadeau « ' || it.title || ' »' else 'indique que ' || pr.name || ' a reçu votre cadeau « ' || it.title || ' »' end,
      jsonb_build_object('profile', pr.id));
    -- "un tel a offert à une telle" : aux proches communs, sans dire quoi
    insert into wishi_notifs(user_id, kind, actor, text, link)
    select distinct f.friend_id, 'gift', r.reserver,
      case when it.kind = 'moment' then 'a offert un moment à ' || owner_name else 'a offert un cadeau à ' || owner_name end, null::jsonb
    from wishi_managers m join wishi_friends f on f.user_id = m.user_id
    where m.profile_id = pr.id and f.friend_id <> r.reserver and f.friend_id <> auth.uid()
      and not exists (select 1 from wishi_managers m2 where m2.profile_id = pr.id and m2.user_id = f.friend_id);
  end if;
  return json_build_object('ok', true, 'given_by', r.reserver, 'given_by_name', case when r.reserver is null then null else wishi_user_name(r.reserver) end);
end $$;

create or replace function public.wishi_thank(p_item uuid, p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare it wishi_items;
begin
  select * into it from wishi_items where id = p_item;
  if it.id is null or not wishi_is_manager(it.profile_id) or it.given_by is null then raise exception 'not allowed'; end if;
  update wishi_items set thanked_at = now() where id = p_item;
  perform wishi_notify(it.given_by, 'thanks', auth.uid(), 'vous remercie pour « ' || it.title || ' »' || coalesce(' : « ' || nullif(p_message, '') || ' »', ''), null);
end $$;

create or replace function public.wishi_log_visit(p_profile uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pr wishi_profiles;
begin
  if not wishi_can_view(p_profile) or wishi_is_manager(p_profile) then return; end if;
  select * into pr from wishi_profiles where id = p_profile;
  insert into wishi_notifs(user_id, kind, actor, text, link)
  select m.user_id, 'visit', auth.uid(),
    case when pr.kind = 'self' then 'consulte votre liste de vœux' else 'consulte la liste de ' || pr.name end,
    jsonb_build_object('profile', pr.id)
  from wishi_managers m
  where m.profile_id = p_profile
    and not exists (select 1 from wishi_notifs n where n.user_id = m.user_id and n.actor = auth.uid() and n.kind = 'visit'
                    and n.link->>'profile' = p_profile::text and n.created_at > now() - interval '12 hours');
end $$;

create or replace function public.wishi_add_xp(p_xp int) returns int
language sql security definer set search_path = public as $$
  update wishi_profiles set xp = xp + least(greatest(p_xp, 0), 50)
  where owner_user = auth.uid() and kind = 'self' returning xp;
$$;

-- les fonctions RPC ne sont utilisables que connecté
revoke execute on function public.wishi_bootstrap(text, text, date), public.wishi_create_invite(), public.wishi_accept_invite(text),
  public.wishi_remove_friend(uuid), public.wishi_answer_suggestion(uuid, text, text), public.wishi_mark_received(uuid),
  public.wishi_thank(uuid, text), public.wishi_log_visit(uuid), public.wishi_add_xp(int), public.wishi_notify(uuid, text, uuid, text, jsonb)
  from public, anon;
grant execute on function public.wishi_bootstrap(text, text, date), public.wishi_create_invite(), public.wishi_accept_invite(text),
  public.wishi_remove_friend(uuid), public.wishi_answer_suggestion(uuid, text, text), public.wishi_mark_received(uuid),
  public.wishi_thank(uuid, text), public.wishi_log_visit(uuid), public.wishi_add_xp(int)
  to authenticated;
revoke execute on function public.wishi_notify(uuid, text, uuid, text, jsonb) from authenticated;
grant execute on function public.wishi_invite_info(text) to anon, authenticated;

-- ---------- images ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wishi-images', 'wishi-images', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy wishi_img_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'wishi-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy wishi_img_del on storage.objects for delete to authenticated
  using (bucket_id = 'wishi-images' and (storage.foldername(name))[1] = auth.uid()::text);
