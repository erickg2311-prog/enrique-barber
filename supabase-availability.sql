-- Enrique Barber: disponibilidad pública de horarios.
-- Ejecutar en Supabase SQL Editor antes de publicar las reservas.
create or replace function public.get_available_slots(
  p_service_id uuid,
  p_date date
)
returns table(slot_start timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_duration integer;
  v_hours record;
  v_start timestamp;
  v_end timestamp;
  v_cursor timestamp;
  v_now timestamp;
begin
  if p_date is null or p_date < (now() at time zone 'America/Santiago')::date
     or p_date > (now() at time zone 'America/Santiago')::date + 90 then
    return;
  end if;

  select duration_minutes into v_duration
  from public.services where id = p_service_id and active = true;
  if not found then return; end if;

  select * into v_hours from public.business_hours
  where day_of_week = extract(dow from p_date)::integer;
  if not found or not v_hours.is_open then return; end if;

  v_start := p_date + v_hours.open_time;
  v_end := p_date + v_hours.close_time;
  v_cursor := v_start;
  v_now := now() at time zone 'America/Santiago';

  while v_cursor + make_interval(mins => v_duration) <= v_end loop
    if v_cursor >= v_now
       and not (
         v_hours.break_start is not null
         and v_cursor < p_date + v_hours.break_end
         and v_cursor + make_interval(mins => v_duration) > p_date + v_hours.break_start
       )
       and not exists (
         select 1 from public.appointments a
         where a.status <> 'cancelled'
           and tstzrange(a.start_at, a.end_at, '[)')
               && tstzrange(
                 v_cursor at time zone 'America/Santiago',
                 (v_cursor + make_interval(mins => v_duration)) at time zone 'America/Santiago',
                 '[)'
               )
       )
    then
      slot_start := v_cursor at time zone 'America/Santiago';
      return next;
    end if;
    v_cursor := v_cursor + interval '10 minutes';
  end loop;
end;
$$;

revoke all on function public.get_available_slots(uuid,date) from public;
grant execute on function public.get_available_slots(uuid,date) to anon, authenticated;
