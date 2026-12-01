-- "ביצוע אחרון" בלי לספור את האימון הנוכחי
drop function public.get_last_performance(uuid, uuid[]);

create function public.get_last_performance(p_client uuid, p_exercise_ids uuid[], p_exclude_session uuid default null)
returns table (exercise_id uuid, performed_at timestamptz, set_no int, weight_kg numeric, reps int,
               duration_sec int, distance_m numeric, rpe numeric, rir numeric, pain_flag boolean)
language sql stable security invoker set search_path = '' as $$
  with last as (
    select distinct on (se.exercise_id) se.id as se_id, se.exercise_id, ws.performed_at
    from public.session_exercises se
    join public.workout_sessions ws on ws.id = se.session_id
    where se.client_id = p_client
      and se.exercise_id = any (p_exercise_ids)
      and (p_exclude_session is null or se.session_id <> p_exclude_session)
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

revoke all on function public.get_last_performance(uuid, uuid[], uuid) from public, anon;
grant execute on function public.get_last_performance(uuid, uuid[], uuid) to authenticated;
