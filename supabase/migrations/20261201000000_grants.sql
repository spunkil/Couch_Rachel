-- הרשאות טבלה ל-Data API. ה-RLS עדיין קובע מי רואה מה; בלי GRANT אין גישה בכלל.
grant usage on schema public to anon, authenticated;
grant select, insert, update on all tables in schema public to authenticated;
grant delete on public.exercise_alternatives, public.exercise_media, public.workout_sections,
  public.workout_items, public.program_weeks to authenticated;
