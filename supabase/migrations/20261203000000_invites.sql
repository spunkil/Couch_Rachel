-- הזמנות: הרשמה מותרת רק למי שהוזמן (מתאמן עם כרטיס, או מאמנת שהוזמנה).
-- הבוטסטראפ: המשתמש הראשון, כל עוד אין סביבת עבודה, יכול להירשם.

create table public.coach_invites (
  id         uuid primary key default gen_random_uuid(),
  coach_id   uuid not null references public.coaches(id) on delete restrict,
  email      text not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create unique index coach_invites_email on public.coach_invites (lower(email));
alter table public.coach_invites enable row level security;
create policy coach_select on public.coach_invites for select to authenticated using (public.is_coach(coach_id));
create policy coach_insert on public.coach_invites for insert to authenticated with check (public.is_coach(coach_id));
create policy coach_delete on public.coach_invites for delete to authenticated
  using (public.is_coach(coach_id) and claimed_at is null);
grant select, insert, delete on public.coach_invites to authenticated;

-- חוסם הרשמה של מייל שלא הוזמן
create function public.enforce_invited_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.coaches) then return new; end if;
  if exists (select 1 from public.clients c where lower(c.email) = lower(new.email) and c.status <> 'archived') then return new; end if;
  if exists (select 1 from public.coach_invites i where lower(i.email) = lower(new.email) and i.claimed_at is null) then return new; end if;
  raise exception 'EMAIL_NOT_INVITED';
end $$;

create trigger enforce_invited_signup before insert on auth.users
  for each row execute function public.enforce_invited_signup();

-- מאמנת שהוזמנה: מצטרפת לסביבה לפי מייל מאומת
create function public.claim_coach_invite() returns int
language plpgsql security definer set search_path = '' as $$
declare v_email text; v_count int := 0; r record;
begin
  select u.email into v_email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  for r in select * from public.coach_invites where lower(email) = lower(v_email) and claimed_at is null loop
    insert into public.coach_members (coach_id, user_id, role) values (r.coach_id, auth.uid(), 'coach')
      on conflict (coach_id, user_id) do nothing;
    update public.coach_invites set claimed_at = now() where id = r.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

revoke all on function public.claim_coach_invite() from public, anon;
grant execute on function public.claim_coach_invite() to authenticated;

-- פתיחת סביבה רק כשאין עדיין סביבה (מאמנות נוספות מצטרפות בהזמנה)
create or replace function public.create_coach_workspace(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from public.coaches) then
    raise exception 'workspace already exists';
  end if;
  insert into public.coaches (name) values (p_name) returning id into v_id;
  insert into public.coach_members (coach_id, user_id, role) values (v_id, auth.uid(), 'coach');
  return v_id;
end $$;
