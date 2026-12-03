-- יומן פעילות: כל שינוי בנתונים החשובים נרשם אוטומטית במסד (מי, מתי, מה השתנה).
-- נכתב רק על ידי טריגרים; מאמנות קוראות בלבד. כשל ברישום לעולם לא חוסם את הפעולה עצמה.

create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid references public.coaches(id) on delete set null,
  actor_id    uuid,
  actor_email text,
  table_name  text not null,
  row_id      uuid,
  action      text not null check (action in ('insert', 'update', 'delete')),
  label       text,
  changes     jsonb,
  created_at  timestamptz not null default now()
);
create index on public.audit_log (coach_id, created_at desc);
create index on public.audit_log (actor_email, created_at desc);

alter table public.audit_log enable row level security;
create policy coach_select on public.audit_log for select to authenticated using (public.is_coach(coach_id));
grant select on public.audit_log to authenticated;

create function public.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb; v_old jsonb; v_coach uuid; v_changes jsonb; v_label text; v_email text;
  v_skip text[] := array['updated_at', 'plan_snapshot', 'planned', 'created_at'];
begin
  begin
    -- סטים בודדים ושורות תרגיל שנוצרות בפתיחת אימון: רועש מדי
    if tg_table_name = 'session_exercises' and tg_op <> 'UPDATE' then return null; end if;

    v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
    v_coach := nullif(v_row ->> 'coach_id', '')::uuid;

    if v_coach is null then
      v_coach := case tg_table_name
        when 'workout_sections' then (select t.coach_id from public.workout_templates t where t.id = (v_row ->> 'template_id')::uuid)
        when 'workout_items' then (select t.coach_id from public.workout_sections s join public.workout_templates t on t.id = s.template_id where s.id = (v_row ->> 'section_id')::uuid)
        when 'program_weeks' then (select p.coach_id from public.programs p where p.id = (v_row ->> 'program_id')::uuid)
        when 'exercise_alternatives' then (select e.coach_id from public.exercises e where e.id = (v_row ->> 'exercise_id')::uuid)
        when 'exercise_media' then (select e.coach_id from public.exercises e where e.id = (v_row ->> 'exercise_id')::uuid)
        else null end;
    end if;

    v_label := coalesce(v_row ->> 'name', v_row ->> 'full_name', v_row ->> 'title', v_row ->> 'email', left(v_row ->> 'body', 60));
    if tg_table_name = 'workout_items' then
      v_label := coalesce((select e.name from public.exercises e where e.id = (v_row ->> 'exercise_id')::uuid), v_label);
    end if;
    if tg_table_name = 'session_exercises' then
      v_label := coalesce((select e.name from public.exercises e where e.id = (v_row ->> 'exercise_id')::uuid), v_label);
    end if;

    if tg_op = 'UPDATE' then
      v_old := to_jsonb(old);
      select jsonb_object_agg(n.key, jsonb_build_object('old', v_old -> n.key, 'new', n.value))
        into v_changes
        from jsonb_each(v_row) n
       where n.value is distinct from (v_old -> n.key) and n.key <> all (v_skip);
      if v_changes is null then return null; end if;   -- שינוי ללא משמעות (למשל רק updated_at)
    else
      select jsonb_object_agg(k.key, k.value) into v_changes
        from jsonb_each(v_row) k where k.key <> all (v_skip) and k.value <> 'null'::jsonb;
    end if;

    select u.email into v_email from auth.users u where u.id = auth.uid();

    insert into public.audit_log (coach_id, actor_id, actor_email, table_name, row_id, action, label, changes)
    values (v_coach, auth.uid(), v_email, tg_table_name, nullif(v_row ->> 'id', '')::uuid, lower(tg_op), v_label, v_changes);
  exception when others then
    null;  -- הרישום לא יחסום פעולה אמיתית
  end;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['clients', 'exercises', 'exercise_alternatives', 'workout_templates', 'workout_sections',
    'workout_items', 'programs', 'program_weeks', 'scheduled_workouts', 'workout_sessions', 'session_exercises',
    'coach_invites', 'coach_members', 'body_measurements', 'notes'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_change()', t);
  end loop;
end $$;
