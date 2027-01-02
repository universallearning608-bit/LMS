-- Dated sessions, holidays, class content, student progress and uploaded files.
-- Same rules as before: every row has its college, nothing is read or written directly, and the college and
-- the person come from the sign-in.

alter table public.lms_colleges add column time_zone text not null default 'Asia/Kolkata'; -- scheduled content opens by this clock
alter table public.lms_classes add column no_class jsonb; -- weekdays kept free
alter table public.lms_enrolments add column seen jsonb not null default '[]'; -- what the student has already looked at

create table public.lms_sessions (
  college_id text not null references public.lms_colleges (id),
  class_id text not null,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,64}$'),
  date date not null,
  start_time text not null check (start_time ~ '^\d\d:\d\d$'),
  end_time text not null check (end_time ~ '^\d\d:\d\d$'),
  status text not null check (status in ('scheduled', 'cancelled')),
  data jsonb not null check (jsonb_typeof(data) = 'object'), -- type, room, link, topic, ...
  primary key (class_id, id),
  foreign key (college_id, class_id) references public.lms_classes (college_id, id) on delete cascade
);
create index lms_sessions_date on public.lms_sessions (college_id, date);

create table public.lms_holidays (
  college_id text not null references public.lms_colleges (id),
  faculty_id uuid not null,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,64}$'),
  date date not null,
  title text not null check (btrim(title) <> ''),
  primary key (faculty_id, id),
  foreign key (college_id, faculty_id) references public.lms_profiles (college_id, id) on delete cascade
);

create table public.lms_modules (
  college_id text not null references public.lms_colleges (id),
  class_id text not null,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,64}$'),
  position int not null,
  published boolean not null,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  primary key (class_id, id),
  unique (college_id, class_id, id),
  foreign key (college_id, class_id) references public.lms_classes (college_id, id) on delete cascade
);

create table public.lms_content_items (
  college_id text not null references public.lms_colleges (id),
  class_id text not null,
  module_id text not null,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,64}$'),
  position int not null,
  status text not null check (status in ('draft', 'published', 'scheduled')),
  publish_at text not null default '' check (publish_at = '' or publish_at ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  primary key (class_id, id),
  unique (college_id, class_id, id),
  foreign key (college_id, class_id, module_id) references public.lms_modules (college_id, class_id, id) on delete cascade
);
create index lms_content_items_module on public.lms_content_items (class_id, module_id);

create table public.lms_progress (
  college_id text not null references public.lms_colleges (id),
  class_id text not null,
  student_id uuid not null,
  item_id text not null,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (class_id, student_id, item_id),
  foreign key (college_id, class_id, item_id) references public.lms_content_items (college_id, class_id, id) on delete cascade,
  foreign key (college_id, student_id) references public.lms_profiles (college_id, id) on delete cascade
);
create index lms_progress_item on public.lms_progress (class_id, item_id);

alter table public.lms_sessions enable row level security;
alter table public.lms_holidays enable row level security;
alter table public.lms_modules enable row level security;
alter table public.lms_content_items enable row level security;
alter table public.lms_progress enable row level security;
revoke all on public.lms_sessions, public.lms_holidays, public.lms_modules, public.lms_content_items, public.lms_progress from public, anon, authenticated;

-- ---------------------------------------------------------------- helpers, not callable from the browser

create function public.lms_item_open(i public.lms_content_items) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.lms_modules m where m.class_id = i.class_id and m.id = i.module_id and m.published)
    and (i.status = 'published' or (i.status = 'scheduled' and i.publish_at <> ''
      and i.publish_at <= (select to_char(now() at time zone g.time_zone, 'YYYY-MM-DD"T"HH24:MI') from public.lms_colleges g where g.id = i.college_id)))
$$;

-- Is this student in the class, and is the class open to students?
create function public.lms_in_class(in_class text, student uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.lms_enrolments e join public.lms_classes c on c.id = e.class_id
    where e.class_id = in_class and e.student_id = student and e.status = 'active'
      and (c.status = 'published' or (c.status = 'archived' and c.status_before = 'published')))
$$;

create function public.lms_session_json(s public.lms_sessions) returns jsonb
language sql immutable set search_path = '' as $$
  select s.data || jsonb_build_object('id', s.id, 'date', s.date, 'start', s.start_time, 'end', s.end_time, 'status', s.status)
$$;

create function public.lms_item_json(i public.lms_content_items) returns jsonb
language sql immutable set search_path = '' as $$
  select i.data || jsonb_build_object('id', i.id, 'status', i.status, 'publishAt', i.publish_at)
$$;

-- ---------------------------------------------------------------- called by the portals

-- The schedule and content of the person's classes. A student gets only what is open to them and their own
-- progress, without the teacher's session notes; replies to a discussion come with the names of classmates.
create function public.lms_my_teaching() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.lms_profiles;
begin
  select * into me from public.lms_profiles where id = auth.uid();
  if me.role = 'teacher' then
    me := public.lms_actor('teacher');
    return jsonb_build_object(
      'holidays', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'date', h.date, 'title', h.title) order by h.date) from public.lms_holidays h where h.faculty_id = me.id), '[]'),
      'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'noClass', coalesce(c.no_class, '[]'),
        'sessions', coalesce((select jsonb_agg(public.lms_session_json(s) order by s.date, s.start_time) from public.lms_sessions s where s.class_id = c.id), '[]'),
        'modules', coalesce((select jsonb_agg(m.data || jsonb_build_object('id', m.id, 'published', m.published,
            'items', coalesce((select jsonb_agg(public.lms_item_json(i) order by i.position) from public.lms_content_items i where i.class_id = c.id and i.module_id = m.id), '[]')) order by m.position)
          from public.lms_modules m where m.class_id = c.id), '[]'),
        'progress', coalesce((select jsonb_object_agg(x.student_id, x.items) from (
          select p.student_id, jsonb_object_agg(p.item_id, p.data) as items from public.lms_progress p where p.class_id = c.id group by p.student_id) x), '{}')
      )) from public.lms_classes c where c.faculty_id = me.id), '[]'));
  end if;

  me := public.lms_actor('student');
  return jsonb_build_object('holidays', '[]'::jsonb,
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'noClass', coalesce(c.no_class, '[]'),
      'sessions', coalesce((select jsonb_agg(public.lms_session_json(s) - 'notes' order by s.date, s.start_time) from public.lms_sessions s where s.class_id = c.id), '[]'),
      'modules', coalesce((select jsonb_agg(m.data || jsonb_build_object('id', m.id, 'published', true,
          'items', coalesce((select jsonb_agg(public.lms_item_json(i) order by i.position) from public.lms_content_items i where i.class_id = c.id and i.module_id = m.id and public.lms_item_open(i)), '[]')) order by m.position)
        from public.lms_modules m where m.class_id = c.id and m.published), '[]'),
      'progress', jsonb_build_object(me.id, coalesce((select jsonb_object_agg(p.item_id, p.data) from public.lms_progress p where p.class_id = c.id and p.student_id = me.id), '{}')),
      'seen', jsonb_build_object(me.id, e.seen),
      'peers', coalesce((select jsonb_object_agg(x.item_id, x.replies) from (
        select p.item_id, jsonb_agg(jsonb_build_object('name', who.full_name, 'text', p.data ->> 'response') order by p.updated_at) as replies
        from public.lms_progress p
          join public.lms_content_items i on i.class_id = p.class_id and i.id = p.item_id
          join public.lms_enrolments o on o.class_id = p.class_id and o.student_id = p.student_id and o.status = 'active'
          join public.lms_profiles who on who.id = p.student_id
        where p.class_id = c.id and p.student_id <> me.id and i.data ->> 'type' = 'discussion' and i.data ->> 'kind' <> 'reflection'
          and coalesce(p.data ->> 'response', '') <> '' and public.lms_item_open(i)
        group by p.item_id) x), '{}')
    )) from public.lms_enrolments e join public.lms_classes c on c.id = e.class_id where e.student_id = me.id and public.lms_in_class(c.id, me.id)), '[]'));
end $$;

-- Saves what changed in one class's schedule and content, all or nothing. p may hold noClass, sessions, modules and
-- items to add or change, and dropSessions, dropModules and dropItems with ids to delete.
create function public.lms_save_teaching(in_class text, p jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('teacher');
  c public.lms_classes;
begin
  select * into c from public.lms_classes x where x.id = in_class and x.faculty_id = me.id for update;
  if c.id is null then raise exception 'This is not your class.' using errcode = '42501'; end if;
  if octet_length(p::text) > 6000000 then raise exception 'This is too large to save at once. Attach big pictures as files instead.'; end if;

  if p ? 'noClass' then update public.lms_classes x set no_class = p -> 'noClass' where x.id = c.id; end if;

  insert into public.lms_sessions as t (college_id, class_id, id, date, start_time, end_time, status, data)
    select c.college_id, c.id, s ->> 'id', (s ->> 'date')::date, s ->> 'start', s ->> 'end', coalesce(s ->> 'status', 'scheduled'), s - '{id,date,start,end,status,marks}'::text[]
    from jsonb_array_elements(coalesce(p -> 'sessions', '[]')) s
    on conflict on constraint lms_sessions_pkey do update set date = excluded.date, start_time = excluded.start_time, end_time = excluded.end_time, status = excluded.status, data = excluded.data;
  delete from public.lms_sessions s where s.class_id = c.id and s.id in (select jsonb_array_elements_text(coalesce(p -> 'dropSessions', '[]')));

  insert into public.lms_modules as t (college_id, class_id, id, position, published, data)
    select c.college_id, c.id, m ->> 'id', (m ->> 'position')::int, coalesce((m ->> 'published')::boolean, false), m - '{id,position,published,items}'::text[]
    from jsonb_array_elements(coalesce(p -> 'modules', '[]')) m
    on conflict on constraint lms_modules_pkey do update set position = excluded.position, published = excluded.published, data = excluded.data;
  insert into public.lms_content_items as t (college_id, class_id, module_id, id, position, status, publish_at, data)
    select c.college_id, c.id, i ->> 'moduleId', i ->> 'id', (i ->> 'position')::int, i ->> 'status', coalesce(i ->> 'publishAt', ''), i - '{id,moduleId,position,status,publishAt}'::text[]
    from jsonb_array_elements(coalesce(p -> 'items', '[]')) i
    on conflict on constraint lms_content_items_pkey do update set module_id = excluded.module_id, position = excluded.position, status = excluded.status, publish_at = excluded.publish_at, data = excluded.data;
  delete from public.lms_content_items i where i.class_id = c.id and i.id in (select jsonb_array_elements_text(coalesce(p -> 'dropItems', '[]')));
  delete from public.lms_modules m where m.class_id = c.id and m.id in (select jsonb_array_elements_text(coalesce(p -> 'dropModules', '[]')));
end $$;

-- The teacher's holidays, replaced as a whole.
create function public.lms_save_holidays(list jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.lms_profiles := public.lms_actor('teacher');
begin
  if jsonb_array_length(list) > 200 then raise exception 'That is too many holidays.'; end if;
  delete from public.lms_holidays h where h.faculty_id = me.id;
  insert into public.lms_holidays (college_id, faculty_id, id, date, title)
    select me.college_id, me.id, h ->> 'id', (h ->> 'date')::date, h ->> 'title' from jsonb_array_elements(list) h;
end $$;

-- What a student did with one item: opened, finished, answered.
create function public.lms_save_progress(in_class text, in_item text, p jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('student');
  i public.lms_content_items;
begin
  if not public.lms_in_class(in_class, me.id) or not exists (select 1 from public.lms_classes c where c.id = in_class and c.status = 'published') then
    raise exception 'This class is not open to you.' using errcode = '42501';
  end if;
  select * into i from public.lms_content_items x where x.class_id = in_class and x.id = in_item;
  if i.id is null or not public.lms_item_open(i) then raise exception 'This is no longer available.'; end if;
  if octet_length(p::text) > 100000 then raise exception 'This answer is too long.'; end if;
  insert into public.lms_progress as t (college_id, class_id, student_id, item_id, data) values (i.college_id, in_class, me.id, in_item, p)
    on conflict on constraint lms_progress_pkey do update set data = t.data || excluded.data, updated_at = now();
end $$;

-- Notes what the student has looked at, so it stops being marked as new.
create function public.lms_mark_seen(in_class text, ids jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.lms_profiles := public.lms_actor('student');
begin
  if octet_length(ids::text) > 50000 then raise exception 'That is too much to save at once.'; end if;
  update public.lms_enrolments e
    set seen = (select coalesce(jsonb_agg(distinct x), '[]') from jsonb_array_elements_text(e.seen || ids) x)
    where e.class_id = in_class and e.student_id = me.id and e.status = 'active';
end $$;

-- ---------------------------------------------------------------- uploaded files
-- Kept in a private bucket as <college>/<teacher>/<random name>.

insert into storage.buckets (id, name, public, file_size_limit) values ('lms-files', 'lms-files', false, 52428800);

create function public.lms_own_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lms_profiles p where p.id = auth.uid() and p.role = 'teacher' and p.status = 'active'
    and path ~ '^[a-z0-9-]+/[0-9a-f-]{36}/[0-9a-f-]{36}(\.[a-z0-9]{1,8})?$'
    and split_part(path, '/', 1) = p.college_id and split_part(path, '/', 2) = p.id::text)
$$;

-- A student may open a file once it is part of something open to them in one of their classes, put there by its owner's college.
create function public.lms_may_read_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.lms_own_file(path) or exists (
    select 1 from public.lms_enrolments e
      join public.lms_profiles me on me.id = e.student_id and me.status = 'active'
      join public.lms_classes c on c.id = e.class_id
    where e.student_id = auth.uid() and c.college_id = split_part(path, '/', 1) and public.lms_in_class(c.id, e.student_id)
      and (exists (select 1 from public.lms_content_items i where i.class_id = c.id and public.lms_item_open(i) and i.data ->> 'fileId' = path)
        or jsonb_path_exists(c.curriculum_versions, '$.**.fileId ? (@ == $f)', jsonb_build_object('f', path))))
$$;

create policy lms_files_add on storage.objects for insert to authenticated with check (bucket_id = 'lms-files' and public.lms_own_file(name));
create policy lms_files_read on storage.objects for select to authenticated using (bucket_id = 'lms-files' and public.lms_may_read_file(name));
create policy lms_files_remove on storage.objects for delete to authenticated using (bucket_id = 'lms-files' and public.lms_own_file(name));

revoke execute on function
  public.lms_item_open(public.lms_content_items), public.lms_in_class(text, uuid), public.lms_session_json(public.lms_sessions), public.lms_item_json(public.lms_content_items),
  public.lms_my_teaching(), public.lms_save_teaching(text, jsonb), public.lms_save_holidays(jsonb), public.lms_save_progress(text, text, jsonb), public.lms_mark_seen(text, jsonb),
  public.lms_own_file(text), public.lms_may_read_file(text)
  from public, anon, authenticated;
grant execute on function
  public.lms_my_teaching(), public.lms_save_teaching(text, jsonb), public.lms_save_holidays(jsonb), public.lms_save_progress(text, text, jsonb), public.lms_mark_seen(text, jsonb),
  public.lms_own_file(text), public.lms_may_read_file(text)
  to authenticated;
