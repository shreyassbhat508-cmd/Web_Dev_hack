create table if not exists public.events (
    id bigint generated always as identity primary key,
    title text not null,
    description text not null default '',
    category text not null,
    venue text not null,
    starts_at timestamptz not null,
    capacity int not null check (capacity > 0)
);
create table if not exists public.registrations (
    id bigint generated always as identity primary key,
    event_id bigint not null references public.events(id) on delete cascade,
    student_name text not null check (trim(student_name) <> ''),
    student_id text not null check (trim(student_id) <> ''),
    email text not null check (email like '%_@_%'),
    created_at timestamptz not null default now(),
    unique (event_id, student_id),
    unique (event_id, email)
);
create table if not exists public.organizers (
    user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.organizers enable row level security;
-- ORGANIZER CHECK
create or replace function public.is_organizer() returns boolean language sql security definer
set search_path = '' stable as '
select exists (
        select 1
        from public.organizers
        where user_id = auth.uid()
    );
';
-- GRANTS
grant select on public.events to anon,
    authenticated;
grant insert,
    update,
    delete on public.events to authenticated;
grant select on public.registrations to authenticated;
-- POLICIES
drop policy if exists "anyone reads events" on public.events;
create policy "anyone reads events" on public.events for select to anon,
    authenticated using (true);
drop policy if exists "organizer manages events" on public.events;
create policy "organizer manages events" on public.events for all to authenticated using (public.is_organizer()) with check (public.is_organizer());
drop policy if exists "organizer reads registrations" on public.registrations;
create policy "organizer reads registrations" on public.registrations for select to authenticated using (public.is_organizer());
-- EVENTS WITH SEAT COUNTS
create or replace function public.get_events() returns table (
    id bigint,
    title text,
    description text,
    category text,
    venue text,
    starts_at timestamptz,
    capacity int,
    registered int,
    seats_left int
) language sql security definer
set search_path = '' stable as '
select e.id,
    e.title,
    e.description,
    e.category,
    e.venue,
    e.starts_at,
    e.capacity,
    count(r.id)::int,
    greatest(e.capacity - count(r.id)::int, 0)
from public.events e
    left join public.registrations r on r.event_id = e.id
group by e.id
order by e.starts_at;
';
-- REGISTER
create or replace function public.register_for_event(
    p_event_id bigint,
    p_name text,
    p_student_id text,
    p_email text
) returns void language plpgsql security definer
set search_path = '' as '
declare ev public.events;
begin -- row lock stops two people grabbing the last seat
select * into ev
from public.events
where id = p_event_id for update;
if not found then raise exception ''Event not found'';
end if;
if ev.starts_at <= now() then raise exception ''Registration is closed'';
end if;
if (
    select count(*)
    from public.registrations
    where event_id = p_event_id
) >= ev.capacity then raise exception ''Event is full'';
end if;
insert into public.registrations (event_id, student_name, student_id, email)
values (
        p_event_id,
        trim(p_name),
        upper(trim(p_student_id)),
        lower(trim(p_email))
    );
exception
when unique_violation then raise exception ''You have already registered for this event'';
end;
';
-- STUDENT'S OWN REGISTRATIONS
create or replace function public.my_registrations(p_student_id text, p_email text) returns table (
    event_id bigint,
    title text,
    venue text,
    starts_at timestamptz
) language sql security definer
set search_path = '' stable as '
select e.id,
    e.title,
    e.venue,
    e.starts_at
from public.registrations r
    join public.events e on e.id = r.event_id
where r.student_id = upper(trim(p_student_id))
    and r.email = lower(trim(p_email))
order by e.starts_at;
';
grant execute on function public.is_organizer() to authenticated;
grant execute on function public.get_events() to anon,
    authenticated;
grant execute on function public.register_for_event(bigint, text, text, text) to anon,
    authenticated;
grant execute on function public.my_registrations(text, text) to anon,
    authenticated;
-- SAMPLE DATA
insert into public.events (
        title,
        description,
        category,
        venue,
        starts_at,
        capacity
    )
select v.title,
    v.description,
    v.category,
    v.venue,
    v.starts_at::timestamptz,
    v.capacity
from (
        values (
                'Intro to Git',
                'Hands-on Git and GitHub workshop',
                'Workshop',
                'Lab 1',
                '2027-01-15 10:00+05:30',
                40
            ),
            (
                'Code Sprint',
                'Two-hour coding contest',
                'Competition',
                'Seminar Hall',
                '2027-01-22 14:00+05:30',
                60
            ),
            (
                'Demo Full Event',
                'Use this to show the full-event error',
                'Tech Talk',
                'Room 204',
                '2027-01-29 11:00+05:30',
                1
            )
    ) as v(title, description, category, venue, starts_at, capacity)
where not exists (
        select 1
        from public.events
    );