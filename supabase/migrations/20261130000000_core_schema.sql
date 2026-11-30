-- CoachOS · שלב A · סכמת ליבה
-- מריצים פעם אחת ב-Supabase: SQL Editor -> New query -> הדבקה -> Run.
-- עקרונות: UUID, Foreign Keys, תוכנית ≠ ביצוע, Snapshot בפתיחת אימון,
-- ארכוב במקום מחיקה, הרשאות ב-RLS.

-- ---------------------------------------------------------------- Enums
create type public.member_role     as enum ('coach', 'client');
create type public.client_status   as enum ('active', 'paused', 'archived');
create type public.measure_type    as enum ('strength', 'flexibility', 'cardio', 'skill', 'bodyweight');
create type public.program_status  as enum ('draft', 'active', 'completed', 'archived');
create type public.scheduled_status as enum ('planned', 'in_progress', 'completed', 'partial', 'skipped', 'cancelled');
create type public.session_status  as enum ('in_progress', 'completed', 'partial');
-- pending: טרם בוצע | as_planned: כמתוכנן | partial: חלקי | modified: בשינוי
-- substituted: הוחלף (השורה היא התרגיל שבוצע בפועל) | skipped: לא בוצע
create type public.exercise_status as enum ('pending', 'as_planned', 'partial', 'modified', 'substituted', 'skipped');
create type public.reason_code     as enum ('pain', 'equipment_busy', 'difficulty', 'no_time', 'fatigue', 'coach_decision', 'other');
create type public.change_scope    as enum ('one_time', 'suggestion', 'permanent');
create type public.note_level      as enum ('session', 'section', 'exercise', 'set');

-- ------------------------------------------------- Workspace והרשאות (מאמנת)
create table public.coaches (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table public.coach_members (
  id         uuid primary key default gen_random_uuid(),
  coach_id   uuid not null references public.coaches(id) on delete restrict,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       public.member_role not null default 'coach',
  created_at timestamptz not null default now(),
  unique (coach_id, user_id)
);
create index on public.coach_members (user_id);

-- ------------------------------------------------------------------ מתאמנים
create table public.clients (
  id                      uuid primary key default gen_random_uuid(),
  coach_id                uuid not null references public.coaches(id) on delete restrict,
  user_id                 uuid references auth.users(id) on delete set null, -- מתמלא כשהמתאמן מתחבר
  full_name               text not null,
  phone                   text,
  email                   text,
  status                  public.client_status not null default 'active',
  joined_at               date not null default current_date,
  goals                   text,
  experience              text,
  fitness_level           text,
  weekly_frequency        int,
  training_location       text,
  equipment               text[] not null default '{}',
  limitations             text,
  notes                   text,
  weight_tracking_enabled boolean not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index on public.clients (coach_id, status);
create index on public.clients (user_id);
create unique index clients_user_per_coach on public.clients (coach_id, user_id) where user_id is not null;

create table public.client_goals (
  id           uuid primary key default gen_random_uuid(),
  coach_id     uuid not null references public.coaches(id),
  client_id    uuid not null references public.clients(id) on delete restrict,
  title        text not null,
  target_value numeric,
  unit         text,
  target_date  date,
  achieved_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.client_goals (client_id);

create table public.body_measurements (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.coaches(id),
  client_id   uuid not null references public.clients(id) on delete restrict,
  measured_at timestamptz not null default now(),
  weight_kg   numeric,
  note        text,
  created_at  timestamptz not null default now()
);
create index on public.body_measurements (client_id, measured_at desc);

-- ------------------------------------------------------------------ תרגילים
create table public.exercises (
  id            uuid primary key default gen_random_uuid(),
  coach_id      uuid not null references public.coaches(id) on delete restrict,
  name          text not null,
  category      text,
  muscle_groups text[] not null default '{}',
  equipment     text[] not null default '{}',
  description   text,
  instructions  text,
  cues          text,
  measure_type  public.measure_type not null default 'strength',
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- שם ייחודי בבנק (בלי שכפול: ההיסטוריה לא תתפצל). לארכוב משתמשים ב-archived_at.
create unique index exercises_unique_name on public.exercises (coach_id, lower(name)) where archived_at is null;

create table public.exercise_alternatives (
  id             uuid primary key default gen_random_uuid(),
  exercise_id    uuid not null references public.exercises(id) on delete cascade,
  alternative_id uuid not null references public.exercises(id) on delete cascade,
  note           text,
  unique (exercise_id, alternative_id),
  check (exercise_id <> alternative_id)
);

create table public.exercise_media (
  id          uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  kind        text not null check (kind in ('image', 'video')),
  storage_path text not null,
  created_at  timestamptz not null default now()
);

-- -------------------------------------------------------------- תבניות אימון
create table public.workout_templates (
  id              uuid primary key default gen_random_uuid(),
  coach_id        uuid not null references public.coaches(id) on delete restrict,
  name            text not null,
  description     text,
  current_version int not null default 1,
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.workout_templates (coach_id) where archived_at is null;

create table public.workout_template_versions (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.coaches(id),
  template_id uuid not null references public.workout_templates(id) on delete restrict,
  version_no  int not null,
  snapshot    jsonb not null,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  unique (template_id, version_no)
);

-- חלקי אימון: kind חופשי (warmup, mobility, strength, cardio, custom...) עד שנסגור מודל סופי
create table public.workout_sections (
  id          uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.workout_templates(id) on delete cascade,
  position    int not null,
  kind        text not null default 'custom',
  title       text not null,
  unique (template_id, position) deferrable initially deferred
);

-- פריט באימון. group_key משותף = סופרסט/טרי-סט/סבב. הפרמטרים הרלוונטיים בלבד ממולאים.
create table public.workout_items (
  id           uuid primary key default gen_random_uuid(),
  section_id   uuid not null references public.workout_sections(id) on delete cascade,
  exercise_id  uuid not null references public.exercises(id) on delete restrict,
  position     int not null,
  group_key    uuid,
  group_type   text not null default 'single' check (group_type in ('single', 'superset', 'triset', 'circuit', 'timed')),
  sets         int,
  reps_min     int,
  reps_max     int,
  weight_kg    numeric,
  duration_sec int,
  distance_m   numeric,
  rest_sec     int,
  rpe          numeric,
  notes        text,
  params       jsonb not null default '{}'::jsonb,  -- מדדים מותאמים בלבד
  unique (section_id, position) deferrable initially deferred
);
create index on public.workout_items (exercise_id);

-- ----------------------------------------------------- תוכניות ואימונים מתוכננים
create table public.programs (
  id         uuid primary key default gen_random_uuid(),
  coach_id   uuid not null references public.coaches(id) on delete restrict,
  client_id  uuid not null references public.clients(id) on delete restrict,
  name       text not null,
  goals      text,
  start_date date,
  weeks      int,
  status     public.program_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.programs (client_id, status);

create table public.program_weeks (
  id         uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  week_no    int not null,
  notes      text,
  unique (program_id, week_no)
);

-- אימון מתוכנן: תאריך מתוכנן (גמיש אפשרי) נפרד מתאריך הביצוע בפועל
create table public.scheduled_workouts (
  id              uuid primary key default gen_random_uuid(),
  coach_id        uuid not null references public.coaches(id) on delete restrict,
  client_id       uuid not null references public.clients(id) on delete restrict,
  program_id      uuid references public.programs(id) on delete restrict,
  program_week_id uuid references public.program_weeks(id) on delete restrict,
  template_id     uuid references public.workout_templates(id) on delete restrict,
  name            text not null,
  planned_date    date,
  is_flexible     boolean not null default false,
  status          public.scheduled_status not null default 'planned',
  actual_date     timestamptz,  -- תאריך ביצוע בפועל (נפרד מהמתוכנן)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.scheduled_workouts (client_id, planned_date);
create index on public.scheduled_workouts (client_id, status);

-- ------------------------------------------------------------ ביצוע בפועל
create table public.workout_sessions (
  id                   uuid primary key default gen_random_uuid(),
  coach_id             uuid not null references public.coaches(id) on delete restrict,
  client_id            uuid not null references public.clients(id) on delete restrict,
  scheduled_workout_id uuid references public.scheduled_workouts(id) on delete restrict,
  template_id          uuid references public.workout_templates(id) on delete restrict,
  name                 text not null,
  status               public.session_status not null default 'in_progress',
  performed_at         timestamptz not null default now(),
  started_at           timestamptz not null default now(),
  ended_at             timestamptz,
  plan_snapshot        jsonb not null,  -- צילום מצב של האימון בעת הפתיחה; לא משתנה לעולם
  created_by           uuid references auth.users(id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index on public.workout_sessions (client_id, performed_at desc);
create unique index one_open_session_per_scheduled on public.workout_sessions (scheduled_workout_id) where status = 'in_progress';

-- בסיס לתמיכה עתידית באימון זוגי (היום משתתף אחד)
create table public.session_participants (
  session_id uuid not null references public.workout_sessions(id) on delete restrict,
  client_id  uuid not null references public.clients(id) on delete restrict,
  coach_id   uuid not null references public.coaches(id),
  primary key (session_id, client_id)
);

create table public.session_exercises (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references public.workout_sessions(id) on delete restrict,
  coach_id            uuid not null references public.coaches(id),
  client_id           uuid not null references public.clients(id),
  exercise_id         uuid not null references public.exercises(id) on delete restrict,   -- מה שבוצע בפועל
  planned_exercise_id uuid references public.exercises(id) on delete restrict,             -- מה שתוכנן (שונה בהחלפה)
  section_title       text,
  position            int not null,
  status              public.exercise_status not null default 'pending',
  reason              public.reason_code,
  change_scope        public.change_scope not null default 'one_time',
  planned             jsonb,   -- היעד המתוכנן כפי שהיה בעת הפתיחה
  note                text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on public.session_exercises (session_id, position);
create index on public.session_exercises (client_id, exercise_id);

create table public.session_sets (
  id                  uuid primary key default gen_random_uuid(),
  session_exercise_id uuid not null references public.session_exercises(id) on delete restrict,
  session_id          uuid not null references public.workout_sessions(id),
  coach_id            uuid not null references public.coaches(id),
  client_id           uuid not null references public.clients(id),
  exercise_id         uuid not null references public.exercises(id),
  set_no              int not null,
  performed_at        timestamptz not null default now(),
  is_completed        boolean not null default true,
  weight_kg           numeric,
  reps                int,
  duration_sec        int,
  distance_m          numeric,
  rpe                 numeric,
  rir                 numeric,
  assist_level        text,
  side                text,
  custom              jsonb not null default '{}'::jsonb,
  pain_flag           boolean not null default false,
  note                text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (session_exercise_id, set_no)   -- מונע כפילות בתיעוד סט
);
-- האינדקס שמאפשר "ביצוע אחרון" לפי מתאמן ותרגיל בכל האימונים
create index session_sets_last_perf on public.session_sets (client_id, exercise_id, performed_at desc);

create table public.notes (
  id                  uuid primary key default gen_random_uuid(),
  coach_id            uuid not null references public.coaches(id),
  client_id           uuid not null references public.clients(id) on delete restrict,
  level               public.note_level not null,
  session_id          uuid references public.workout_sessions(id) on delete restrict,
  session_exercise_id uuid references public.session_exercises(id) on delete restrict,
  set_id              uuid references public.session_sets(id) on delete restrict,
  body                text not null,
  is_pain_report      boolean not null default false,
  visible_to_client   boolean not null default true,
  author_id           uuid references auth.users(id),
  created_at          timestamptz not null default now()
);
create index on public.notes (client_id, created_at desc);

create table public.change_events (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.coaches(id),
  client_id   uuid references public.clients(id) on delete restrict,
  session_id  uuid references public.workout_sessions(id) on delete restrict,
  entity_type text not null,
  entity_id   uuid,
  action      text not null,
  scope       public.change_scope not null default 'one_time',
  reason      public.reason_code,
  before      jsonb,
  after       jsonb,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now()
);
create index on public.change_events (client_id, created_at desc);

-- ----------------------------------------------------------- פונקציות עזר
create function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

do $$ declare t text; begin
  foreach t in array array['clients','exercises','workout_templates','programs','scheduled_workouts',
                           'workout_sessions','session_exercises','session_sets'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- פונקציות הרשאה (security definer כדי למנוע רקורסיית RLS)
create function public.is_coach(p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_members m
                 where m.coach_id = p_coach and m.user_id = auth.uid() and m.role = 'coach')
$$;

create function public.is_my_client(p_client uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clients c where c.id = p_client and c.user_id = auth.uid())
$$;

create function public.is_client_of_coach(p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clients c where c.coach_id = p_coach and c.user_id = auth.uid())
$$;

create function public.client_sees_template(p_template uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.scheduled_workouts s
                 join public.clients c on c.id = s.client_id
                 where s.template_id = p_template and c.user_id = auth.uid())
$$;

-- טריגרים: ממלאים שדות נגזרים מההורה, כך שאי אפשר לזייף coach_id/client_id
create function public.fill_coach_from_client() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select c.coach_id into new.coach_id from public.clients c where c.id = new.client_id;
  if new.coach_id is null then raise exception 'client not found'; end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['client_goals','body_measurements','programs','scheduled_workouts',
                           'workout_sessions','session_participants','notes','change_events'] loop
    execute format('create trigger fill_coach before insert or update of client_id on public.%I for each row when (new.client_id is not null) execute function public.fill_coach_from_client()', t);
  end loop;
end $$;

create function public.fill_session_exercise() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select s.coach_id, s.client_id into new.coach_id, new.client_id
  from public.workout_sessions s where s.id = new.session_id;
  if new.client_id is null then raise exception 'session not found'; end if;
  return new;
end $$;
create trigger fill_parent before insert or update of session_id on public.session_exercises
  for each row execute function public.fill_session_exercise();

create function public.fill_session_set() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select e.session_id, e.coach_id, e.client_id, e.exercise_id
    into new.session_id, new.coach_id, new.client_id, new.exercise_id
  from public.session_exercises e where e.id = new.session_exercise_id;
  if new.client_id is null then raise exception 'session exercise not found'; end if;
  return new;
end $$;
create trigger fill_parent before insert or update of session_exercise_id on public.session_sets
  for each row execute function public.fill_session_set();

-- סיום אימון מעדכן את האימון המתוכנן (תאריך בפועל נשמר בנפרד)
create function public.sync_scheduled_on_session() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.scheduled_workout_id is not null and new.status in ('completed', 'partial')
     and old.status is distinct from new.status then
    update public.scheduled_workouts
       set status = new.status::text::public.scheduled_status,
           actual_date = coalesce(new.ended_at, now())
     where id = new.scheduled_workout_id;
  end if;
  return new;
end $$;
create trigger sync_scheduled after update of status on public.workout_sessions
  for each row execute function public.sync_scheduled_on_session();

-- ה-Snapshot וה-ownership של אימון לא משתנים אחרי היצירה
create function public.lock_session_fields() returns trigger
language plpgsql as $$
begin
  if new.plan_snapshot is distinct from old.plan_snapshot
     or new.client_id <> old.client_id or new.coach_id <> old.coach_id
     or new.scheduled_workout_id is distinct from old.scheduled_workout_id then
    raise exception 'session snapshot and ownership are immutable';
  end if;
  return new;
end $$;
create trigger lock_fields before update on public.workout_sessions
  for each row execute function public.lock_session_fields();

-- ---------------------------------------------------------------- RPC
-- הקמת סביבת עבודה למאמנת (פעם אחת, אחרי הרשמה)
create function public.create_coach_workspace(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from public.coach_members where user_id = auth.uid()) then
    raise exception 'workspace already exists';
  end if;
  insert into public.coaches (name) values (p_name) returning id into v_id;
  insert into public.coach_members (coach_id, user_id, role) values (v_id, auth.uid(), 'coach');
  return v_id;
end $$;

-- קישור משתמש מחובר לכרטיס מתאמן לפי מייל (דורש אימות מייל ב-Auth)
create function public.claim_client_profile() returns int
language plpgsql security definer set search_path = '' as $$
declare v_email text; v_count int;
begin
  select u.email into v_email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  update public.clients set user_id = auth.uid()
   where user_id is null and lower(email) = lower(v_email);
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- פתיחת אימון: יוצר Session, שומר Snapshot של התבנית ויוצר שורות תרגיל. אידמפוטנטי.
create function public.start_workout_session(p_scheduled_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s record; v_session uuid; v_snapshot jsonb;
begin
  select * into s from public.scheduled_workouts where id = p_scheduled_id;
  if not found then raise exception 'scheduled workout not found'; end if;
  if not (public.is_coach(s.coach_id) or public.is_my_client(s.client_id)) then
    raise exception 'forbidden';
  end if;
  if s.template_id is null then raise exception 'scheduled workout has no template'; end if;

  select id into v_session from public.workout_sessions
   where scheduled_workout_id = p_scheduled_id and status = 'in_progress';
  if found then return v_session; end if;

  select jsonb_build_object(
    'template_id', t.id, 'name', t.name, 'version', t.current_version,
    'sections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ws.id, 'kind', ws.kind, 'title', ws.title, 'position', ws.position,
        'items', coalesce((
          select jsonb_agg(to_jsonb(wi) || jsonb_build_object('exercise_name', e.name) order by wi.position)
          from public.workout_items wi join public.exercises e on e.id = wi.exercise_id
          where wi.section_id = ws.id), '[]'::jsonb)
      ) order by ws.position)
      from public.workout_sections ws where ws.template_id = t.id), '[]'::jsonb))
  into v_snapshot from public.workout_templates t where t.id = s.template_id;

  insert into public.workout_sessions (coach_id, client_id, scheduled_workout_id, template_id, name, plan_snapshot, created_by)
  values (s.coach_id, s.client_id, s.id, s.template_id, s.name, v_snapshot, auth.uid())
  returning id into v_session;

  insert into public.session_participants (session_id, client_id, coach_id)
  values (v_session, s.client_id, s.coach_id);

  insert into public.session_exercises (session_id, exercise_id, planned_exercise_id, section_title, position, planned)
  select v_session, wi.exercise_id, wi.exercise_id, ws.title,
         row_number() over (order by ws.position, wi.position), to_jsonb(wi)
  from public.workout_sections ws join public.workout_items wi on wi.section_id = ws.id
  where ws.template_id = s.template_id;

  update public.scheduled_workouts set status = 'in_progress' where id = s.id;
  return v_session;
end $$;

-- "ביצוע אחרון": לפי מתאמן ותרגיל, בכל האימונים (ללא תלות באימון/תוכנית).
-- נספר: as_planned / partial / modified / substituted (לתרגיל שבוצע בפועל). לא נספר: skipped / pending.
-- סטים עם pain_flag מוחזרים מסומנים; הממשק לא מעתיק אותם אוטומטית.
create function public.get_last_performance(p_client uuid, p_exercise_ids uuid[])
returns table (exercise_id uuid, performed_at timestamptz, set_no int, weight_kg numeric, reps int,
               duration_sec int, distance_m numeric, rpe numeric, rir numeric, pain_flag boolean)
language sql stable security invoker set search_path = '' as $$
  with last as (
    select distinct on (se.exercise_id) se.id as se_id, se.exercise_id, ws.performed_at
    from public.session_exercises se
    join public.workout_sessions ws on ws.id = se.session_id
    where se.client_id = p_client
      and se.exercise_id = any (p_exercise_ids)
      and se.status in ('as_planned', 'partial', 'modified', 'substituted')
      and exists (select 1 from public.session_sets st where st.session_exercise_id = se.id and st.is_completed)
    order by se.exercise_id, ws.performed_at desc, se.id
  )
  select l.exercise_id, l.performed_at, st.set_no, st.weight_kg, st.reps, st.duration_sec,
         st.distance_m, st.rpe, st.rir, st.pain_flag
  from last l
  join public.session_sets st on st.session_exercise_id = l.se_id and st.is_completed
  order by l.exercise_id, st.set_no
$$;

-- הרצת RPC רק למחוברים
revoke all on function public.create_coach_workspace(text), public.claim_client_profile(),
  public.start_workout_session(uuid), public.get_last_performance(uuid, uuid[]) from public, anon;
grant execute on function public.create_coach_workspace(text), public.claim_client_profile(),
  public.start_workout_session(uuid), public.get_last_performance(uuid, uuid[]) to authenticated;
revoke all on function public.is_coach(uuid), public.is_my_client(uuid), public.is_client_of_coach(uuid),
  public.client_sees_template(uuid) from public, anon;
grant execute on function public.is_coach(uuid), public.is_my_client(uuid), public.is_client_of_coach(uuid),
  public.client_sees_template(uuid) to authenticated;

-- ------------------------------------------------------------------- RLS
do $$ declare t text; begin
  foreach t in array array['coaches','coach_members','clients','client_goals','body_measurements','exercises',
    'exercise_alternatives','exercise_media','workout_templates','workout_template_versions','workout_sections',
    'workout_items','programs','program_weeks','scheduled_workouts','workout_sessions','session_participants',
    'session_exercises','session_sets','notes','change_events'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- מאמנת: קריאה/יצירה/עדכון בטבלאות עם coach_id. אין DELETE: ארכוב במקום מחיקה.
do $$ declare t text; begin
  foreach t in array array['clients','client_goals','body_measurements','exercises','workout_templates',
    'workout_template_versions','programs','scheduled_workouts','workout_sessions','session_participants',
    'session_exercises','session_sets','notes','change_events'] loop
    execute format('create policy coach_select on public.%I for select to authenticated using (public.is_coach(coach_id))', t);
    execute format('create policy coach_insert on public.%I for insert to authenticated with check (public.is_coach(coach_id))', t);
    execute format('create policy coach_update on public.%I for update to authenticated using (public.is_coach(coach_id)) with check (public.is_coach(coach_id))', t);
  end loop;
end $$;

-- coaches / coach_members
create policy member_select on public.coaches for select to authenticated using (
  public.is_coach(id) or public.is_client_of_coach(id));
create policy coach_update on public.coaches for update to authenticated
  using (public.is_coach(id)) with check (public.is_coach(id));
create policy self_select on public.coach_members for select to authenticated using (
  user_id = auth.uid() or public.is_coach(coach_id));

-- טבלאות מבנה שלמאמנת מותר גם למחוק (עריכת תבנית/חלופות): דרך ההורה
create policy coach_all on public.exercise_alternatives for all to authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id and public.is_coach(e.coach_id)))
  with check (exists (select 1 from public.exercises e where e.id = exercise_id and public.is_coach(e.coach_id))
          and exists (select 1 from public.exercises e where e.id = alternative_id and public.is_coach(e.coach_id)));
create policy coach_all on public.exercise_media for all to authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id and public.is_coach(e.coach_id)))
  with check (exists (select 1 from public.exercises e where e.id = exercise_id and public.is_coach(e.coach_id)));
create policy coach_all on public.workout_sections for all to authenticated
  using (exists (select 1 from public.workout_templates t where t.id = template_id and public.is_coach(t.coach_id)))
  with check (exists (select 1 from public.workout_templates t where t.id = template_id and public.is_coach(t.coach_id)));
create policy coach_all on public.workout_items for all to authenticated
  using (exists (select 1 from public.workout_sections s join public.workout_templates t on t.id = s.template_id
                 where s.id = section_id and public.is_coach(t.coach_id)))
  with check (exists (select 1 from public.workout_sections s join public.workout_templates t on t.id = s.template_id
                      where s.id = section_id and public.is_coach(t.coach_id))
          and exists (select 1 from public.exercises e join public.workout_sections s on s.id = section_id
                      join public.workout_templates t on t.id = s.template_id
                      where e.id = exercise_id and e.coach_id = t.coach_id));
create policy coach_all on public.program_weeks for all to authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and public.is_coach(p.coach_id)))
  with check (exists (select 1 from public.programs p where p.id = program_id and public.is_coach(p.coach_id)));

-- מתאמן: רואה רק את שלו
create policy client_select on public.clients for select to authenticated using (user_id = auth.uid());
create policy client_select on public.client_goals for select to authenticated using (public.is_my_client(client_id));
create policy client_select on public.body_measurements for select to authenticated using (public.is_my_client(client_id));
create policy client_insert on public.body_measurements for insert to authenticated with check (
  public.is_my_client(client_id)
  and exists (select 1 from public.clients c where c.id = client_id and c.weight_tracking_enabled));
create policy client_select on public.programs for select to authenticated using (public.is_my_client(client_id));
create policy client_select on public.program_weeks for select to authenticated using (
  exists (select 1 from public.programs p where p.id = program_id and public.is_my_client(p.client_id)));
create policy client_select on public.scheduled_workouts for select to authenticated using (public.is_my_client(client_id));
create policy client_select on public.exercises for select to authenticated using (public.is_client_of_coach(coach_id));
create policy client_select on public.exercise_alternatives for select to authenticated using (
  exists (select 1 from public.exercises e where e.id = exercise_id and public.is_client_of_coach(e.coach_id)));
create policy client_select on public.exercise_media for select to authenticated using (
  exists (select 1 from public.exercises e where e.id = exercise_id and public.is_client_of_coach(e.coach_id)));
create policy client_select on public.workout_templates for select to authenticated using (public.client_sees_template(id));
create policy client_select on public.workout_sections for select to authenticated using (public.client_sees_template(template_id));
create policy client_select on public.workout_items for select to authenticated using (
  exists (select 1 from public.workout_sections s where s.id = section_id and public.client_sees_template(s.template_id)));

create policy client_select on public.workout_sessions for select to authenticated using (public.is_my_client(client_id));
create policy client_update on public.workout_sessions for update to authenticated
  using (public.is_my_client(client_id)) with check (public.is_my_client(client_id));
create policy client_select on public.session_participants for select to authenticated using (public.is_my_client(client_id));
create policy client_select on public.session_exercises for select to authenticated using (public.is_my_client(client_id));
create policy client_insert on public.session_exercises for insert to authenticated with check (public.is_my_client(client_id));
create policy client_update on public.session_exercises for update to authenticated
  using (public.is_my_client(client_id)) with check (public.is_my_client(client_id));
create policy client_select on public.session_sets for select to authenticated using (public.is_my_client(client_id));
create policy client_insert on public.session_sets for insert to authenticated with check (public.is_my_client(client_id));
create policy client_update on public.session_sets for update to authenticated
  using (public.is_my_client(client_id)) with check (public.is_my_client(client_id));
create policy client_select on public.notes for select to authenticated using (
  public.is_my_client(client_id) and (visible_to_client or author_id = auth.uid()));
create policy client_insert on public.notes for insert to authenticated with check (
  public.is_my_client(client_id) and author_id = auth.uid());
create policy client_select on public.change_events for select to authenticated using (public.is_my_client(client_id));
create policy client_insert on public.change_events for insert to authenticated with check (public.is_my_client(client_id));
