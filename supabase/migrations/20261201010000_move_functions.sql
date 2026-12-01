-- שינוי סדר פריטים וחלקים: החלפת מקום אטומית (האילוץ על position נבדק בסוף הפעולה)
create function public.move_workout_item(p_item uuid, p_dir int) returns void
language plpgsql security invoker set search_path = '' as $$
declare a record; b record;
begin
  select * into a from public.workout_items where id = p_item;
  if not found then return; end if;
  if p_dir < 0 then
    select * into b from public.workout_items where section_id = a.section_id and position < a.position order by position desc limit 1;
  else
    select * into b from public.workout_items where section_id = a.section_id and position > a.position order by position asc limit 1;
  end if;
  if not found then return; end if;
  update public.workout_items set position = case when id = a.id then b.position else a.position end
   where id in (a.id, b.id);
end $$;

create function public.move_workout_section(p_section uuid, p_dir int) returns void
language plpgsql security invoker set search_path = '' as $$
declare a record; b record;
begin
  select * into a from public.workout_sections where id = p_section;
  if not found then return; end if;
  if p_dir < 0 then
    select * into b from public.workout_sections where template_id = a.template_id and position < a.position order by position desc limit 1;
  else
    select * into b from public.workout_sections where template_id = a.template_id and position > a.position order by position asc limit 1;
  end if;
  if not found then return; end if;
  update public.workout_sections set position = case when id = a.id then b.position else a.position end
   where id in (a.id, b.id);
end $$;

revoke all on function public.move_workout_item(uuid, int), public.move_workout_section(uuid, int) from public, anon;
grant execute on function public.move_workout_item(uuid, int), public.move_workout_section(uuid, int) to authenticated;
