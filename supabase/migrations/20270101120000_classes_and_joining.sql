-- Classes, class codes, enrolments and requests to join.
--
-- The browser never reads or writes these tables directly: row level security is on with no policies, and
-- every action is one of the lms_ functions at the end, which check who is asking. They return the same
-- field names the portals already use (joinCode, selfEnrol, ...).
-- Everything is prefixed lms_ and only adds objects, so it can sit beside other tables.

create table public.lms_colleges (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  created_at timestamptz not null default now()
);

-- One row per person who may sign in. The id is their Supabase sign-in account.
create table public.lms_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  college_id text not null references public.lms_colleges (id),
  role text not null check (role in ('student', 'teacher', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'inactive')),
  full_name text not null check (btrim(full_name) <> ''),
  register_no text not null check (btrim(register_no) <> ''), -- student register number or staff ID
  email text not null,
  phone text not null default '',
  department text not null default '',
  programme text not null default '',
  semester text not null default '',
  section text not null default '',
  designation text not null default '',
  created_at timestamptz not null default now()
);
create unique index lms_profiles_register on public.lms_profiles (college_id, lower(btrim(register_no)));

create table public.lms_classes (
  id text primary key check (id ~ '^[A-Za-z0-9-]{6,64}$'),
  college_id text not null references public.lms_colleges (id),
  faculty_id uuid not null references public.lms_profiles (id),
  subject text not null check (btrim(subject) <> ''),
  code text not null check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''),
  campus text not null default '',
  department text not null default '',
  programme text not null default '',
  academic_year text not null check (btrim(academic_year) <> ''),
  year text not null default '',
  semester text not null default '',
  section text not null check (btrim(section) <> ''),
  description text not null default '',
  classroom text not null default '',
  capacity int not null default 60 check (capacity between 1 and 500),
  expected int not null default 60 check (expected between 1 and 500),
  tone text not null default 'mint',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  status_before text check (status_before in ('draft', 'published')),
  archived_at timestamptz,
  join_code text not null unique check (join_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  self_enrol boolean not null default true,
  approval boolean not null default false,
  prerequisites jsonb not null default '[]' check (jsonb_typeof(prerequisites) = 'array'),
  weekly jsonb not null default '[]' check (jsonb_typeof(weekly) = 'array'),
  rules jsonb not null default '{}' check (jsonb_typeof(rules) = 'object'),
  curriculum_draft jsonb, -- never sent to students
  curriculum_versions jsonb not null default '[]' check (jsonb_typeof(curriculum_versions) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lms_classes_faculty on public.lms_classes (faculty_id);
create index lms_classes_college on public.lms_classes (college_id);

create table public.lms_enrolments (
  class_id text not null references public.lms_classes (id) on delete cascade,
  student_id uuid not null references public.lms_profiles (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'inactive', 'withdrawn', 'removed')),
  joined_by text not null default 'code' check (joined_by in ('code', 'request', 'teacher')),
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
create index lms_enrolments_student on public.lms_enrolments (student_id);

create table public.lms_join_requests (
  id uuid primary key default gen_random_uuid(),
  class_id text not null references public.lms_classes (id) on delete cascade,
  student_id uuid not null references public.lms_profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index lms_join_requests_one_open on public.lms_join_requests (class_id, student_id) where status = 'pending';
create index lms_join_requests_student on public.lms_join_requests (student_id);

-- Wrong codes typed, so that codes cannot be guessed by trying many.
create table public.lms_code_misses (
  student_id uuid not null references public.lms_profiles (id) on delete cascade,
  at timestamptz not null default now()
);
create index lms_code_misses_student on public.lms_code_misses (student_id, at);

alter table public.lms_colleges enable row level security;
alter table public.lms_profiles enable row level security;
alter table public.lms_classes enable row level security;
alter table public.lms_enrolments enable row level security;
alter table public.lms_join_requests enable row level security;
alter table public.lms_code_misses enable row level security;
revoke all on public.lms_colleges, public.lms_profiles, public.lms_classes, public.lms_enrolments, public.lms_join_requests, public.lms_code_misses from public, anon, authenticated;

-- ---------------------------------------------------------------- helpers, not callable from the browser

-- The signed-in person, if their account is active and has the role asked for.
create function public.lms_actor(wanted text) returns public.lms_profiles
language plpgsql stable security definer set search_path = '' as $$
declare me public.lms_profiles;
begin
  select * into me from public.lms_profiles where id = auth.uid();
  if me.id is null then raise exception 'Your account is not set up yet. Ask your college office.' using errcode = '42501'; end if;
  if me.status <> 'active' then raise exception 'Your account is not active. Ask your college office.' using errcode = '42501'; end if;
  if me.role <> wanted then raise exception 'This needs a % account.', wanted using errcode = '42501'; end if;
  return me;
end $$;

-- Six characters without 0, 1, I or O. gen_random_uuid() is cryptographically random, unlike random().
create function public.lms_make_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  made text;
begin
  loop
    bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    made := '';
    for i in 0..5 loop made := made || substr(letters, (get_byte(bytes, i) % 32) + 1, 1); end loop;
    exit when not exists (select 1 from public.lms_classes where join_code = made);
  end loop;
  return made;
end $$;

create function public.lms_seats_left(c public.lms_classes) returns int
language sql stable set search_path = '' as $$
  select c.capacity - count(*)::int from public.lms_enrolments e where e.class_id = c.id and e.status = 'active'
$$;

create function public.lms_person_json(p public.lms_profiles) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.full_name, 'register', p.register_no, 'email', p.email, 'phone', p.phone,
    'department', p.department, 'programme', p.programme, 'semester', p.semester)
$$;

-- What both a teacher and a student of the class may see.
create function public.lms_class_json(c public.lms_classes) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'institutionId', c.college_id, 'facultyId', c.faculty_id, 'educatorId', c.faculty_id,
    'educator', (select jsonb_build_object('id', p.id, 'name', p.full_name, 'department', p.department) from public.lms_profiles p where p.id = c.faculty_id),
    'subject', c.subject, 'code', c.code, 'name', c.name, 'campus', c.campus, 'department', c.department, 'programme', c.programme,
    'academicYear', c.academic_year, 'year', c.year, 'semester', c.semester, 'section', c.section, 'description', c.description,
    'classroom', c.classroom, 'capacity', c.capacity, 'expected', c.expected, 'tone', c.tone,
    'status', c.status, 'statusBefore', c.status_before, 'archivedAt', c.archived_at,
    'prerequisites', c.prerequisites, 'weekly', c.weekly, 'rules', c.rules)
$$;

-- ---------------------------------------------------------------- called by the portals

-- Who is signed in.
create function public.lms_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.lms_person_json(p) || jsonb_build_object('role', p.role, 'status', p.status, 'section', p.section, 'designation', p.designation,
    'college', jsonb_build_object('id', g.id, 'name', g.name))
  from public.lms_profiles p join public.lms_colleges g on g.id = p.college_id where p.id = auth.uid()
$$;

-- A teacher gets their classes with the code, students and requests. A student gets the classes they are in,
-- with only their own record, and those they asked to join.
create function public.lms_my_classes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.lms_profiles;
begin
  select * into me from public.lms_profiles where id = auth.uid();
  if me.role = 'teacher' then
    me := public.lms_actor('teacher');
    return coalesce((select jsonb_agg(public.lms_class_json(c) || jsonb_build_object(
        'joinCode', c.join_code, 'selfEnrol', c.self_enrol, 'approval', c.approval,
        'curriculum', case when c.curriculum_draft is null and c.curriculum_versions = '[]' then null else jsonb_build_object('draft', c.curriculum_draft, 'versions', c.curriculum_versions) end,
        'students', coalesce((select jsonb_agg(public.lms_person_json(p) || jsonb_build_object('status', e.status, 'invite', jsonb_build_object('status', 'Sent', 'at', e.joined_at)) order by p.register_no)
          from public.lms_enrolments e join public.lms_profiles p on p.id = e.student_id where e.class_id = c.id), '[]'),
        'requests', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'studentId', p.id, 'name', p.full_name, 'register', p.register_no, 'email', p.email, 'at', r.created_at, 'status', r.status) order by r.created_at)
          from public.lms_join_requests r join public.lms_profiles p on p.id = r.student_id where r.class_id = c.id and r.status = 'pending'), '[]')
      ) order by c.created_at) from public.lms_classes c where c.faculty_id = me.id), '[]');
  end if;

  me := public.lms_actor('student');
  return coalesce((select jsonb_agg(x.data order by x.created_at) from (
    select c.created_at, public.lms_class_json(c) || jsonb_build_object(
      'curriculum', case when c.curriculum_versions = '[]' then null else jsonb_build_object('draft', null, 'versions', c.curriculum_versions) end,
      'students', jsonb_build_array(public.lms_person_json(me) || jsonb_build_object('status', e.status)), 'requests', '[]'::jsonb) as data
    from public.lms_enrolments e join public.lms_classes c on c.id = e.class_id
    where e.student_id = me.id and e.status = 'active' and (c.status = 'published' or (c.status = 'archived' and c.status_before = 'published'))
    union all
    select c.created_at, jsonb_build_object('id', c.id, 'institutionId', c.college_id, 'facultyId', c.faculty_id, 'subject', c.subject, 'code', c.code, 'name', c.name,
      'academicYear', c.academic_year, 'semester', c.semester, 'section', c.section, 'status', c.status, 'students', '[]'::jsonb,
      'requests', jsonb_build_array(jsonb_build_object('id', r.id, 'name', me.full_name, 'register', me.register_no, 'at', r.created_at, 'status', r.status)))
    from public.lms_join_requests r join public.lms_classes c on c.id = r.class_id
    where r.student_id = me.id and r.status = 'pending' and c.status = 'published'
  ) x), '[]');
end $$;

-- Creates a class, or saves changes to one of the teacher's own. The code is made here, never taken from the browser.
create function public.lms_save_class(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('teacher');
  old public.lms_classes;
  c public.lms_classes;
begin
  select * into old from public.lms_classes where id = p ->> 'id' for update;
  if old.id is not null and old.faculty_id <> me.id then raise exception 'This is not your class.' using errcode = '42501'; end if;
  if pg_column_size(p) > 2000000 then raise exception 'This class is too large to save.'; end if;

  c.id := p ->> 'id';
  c.college_id := me.college_id;
  c.faculty_id := me.id;
  c.subject := btrim(p ->> 'subject');
  c.code := btrim(p ->> 'code');
  c.name := btrim(p ->> 'name');
  c.campus := coalesce(p ->> 'campus', '');
  c.department := coalesce(p ->> 'department', '');
  c.programme := coalesce(p ->> 'programme', '');
  c.academic_year := btrim(p ->> 'academicYear');
  c.year := coalesce(p ->> 'year', '');
  c.semester := coalesce(p ->> 'semester', '');
  c.section := btrim(p ->> 'section');
  c.description := coalesce(p ->> 'description', '');
  c.classroom := coalesce(p ->> 'classroom', '');
  c.capacity := (p ->> 'capacity')::int;
  c.expected := coalesce((p ->> 'expected')::int, c.capacity);
  c.tone := coalesce(p ->> 'tone', 'mint');
  c.status := coalesce(p ->> 'status', 'draft');
  c.status_before := case when c.status = 'archived' then coalesce(p ->> 'statusBefore', 'draft') end;
  c.archived_at := case when c.status = 'archived' then coalesce(old.archived_at, now()) end;
  c.self_enrol := coalesce((p ->> 'selfEnrol')::boolean, true);
  c.approval := coalesce((p ->> 'approval')::boolean, false);
  c.prerequisites := coalesce(nullif(p -> 'prerequisites', 'null'), '[]');
  c.weekly := coalesce(nullif(p -> 'weekly', 'null'), '[]');
  c.rules := coalesce(nullif(p -> 'rules', 'null'), '{}');
  c.curriculum_draft := nullif(p #> '{curriculum,draft}', 'null');
  c.curriculum_versions := coalesce(nullif(p #> '{curriculum,versions}', 'null'), '[]');
  c.created_at := coalesce(old.created_at, now());
  c.updated_at := now();

  if old.id is null then
    c.join_code := public.lms_make_code();
    insert into public.lms_classes values (c.*);
  else
    c.join_code := old.join_code;
    if c.capacity < old.capacity - public.lms_seats_left(old) then raise exception 'More students than this are already enrolled.'; end if;
    update public.lms_classes t set
      subject = c.subject, code = c.code, name = c.name, campus = c.campus, department = c.department, programme = c.programme,
      academic_year = c.academic_year, year = c.year, semester = c.semester, section = c.section, description = c.description, classroom = c.classroom,
      capacity = c.capacity, expected = c.expected, tone = c.tone, status = c.status, status_before = c.status_before, archived_at = c.archived_at,
      self_enrol = c.self_enrol, approval = c.approval, prerequisites = c.prerequisites, weekly = c.weekly, rules = c.rules,
      curriculum_draft = c.curriculum_draft, curriculum_versions = c.curriculum_versions, updated_at = c.updated_at
    where t.id = c.id;
  end if;
  return jsonb_build_object('id', c.id, 'joinCode', c.join_code);
end $$;

-- Replaces a class's code; the old one stops working at once.
create function public.lms_new_code(class_id text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('teacher');
  made text := public.lms_make_code();
begin
  update public.lms_classes c set join_code = made, updated_at = now() where c.id = lms_new_code.class_id and c.faculty_id = me.id;
  if not found then raise exception 'This is not your class.' using errcode = '42501'; end if;
  return made;
end $$;

-- Only a class nobody has been in can go; others are archived.
create function public.lms_delete_class(class_id text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.lms_profiles := public.lms_actor('teacher');
begin
  perform 1 from public.lms_classes c where c.id = lms_delete_class.class_id and c.faculty_id = me.id for update;
  if not found then raise exception 'This is not your class.' using errcode = '42501'; end if;
  if exists (select 1 from public.lms_enrolments e where e.class_id = lms_delete_class.class_id) then
    raise exception 'This class has students on record. Archive it instead.';
  end if;
  delete from public.lms_classes c where c.id = lms_delete_class.class_id;
end $$;

-- Looks a code up, and says whether this student can join. Returns null for a code that opens nothing.
create function public.lms_find_class(join_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('student');
  c public.lms_classes;
  enrolled text;
  seats int;
begin
  if (select count(*) from public.lms_code_misses m where m.student_id = me.id and m.at > now() - interval '10 minutes') >= 20 then
    raise exception 'Too many wrong codes. Try again in 10 minutes.';
  end if;
  select * into c from public.lms_classes x
    where x.join_code = upper(btrim(lms_find_class.join_code)) and x.college_id = me.college_id and x.status = 'published' and x.self_enrol;
  if c.id is null then
    delete from public.lms_code_misses m where m.student_id = me.id and m.at < now() - interval '1 day';
    insert into public.lms_code_misses (student_id) values (me.id);
    return null;
  end if;
  select e.status into enrolled from public.lms_enrolments e where e.class_id = c.id and e.student_id = me.id;
  seats := public.lms_seats_left(c);
  return jsonb_build_object('id', c.id, 'subject', c.subject, 'name', c.name, 'code', c.code, 'academicYear', c.academic_year, 'semester', c.semester,
    'seats', greatest(0, seats), 'approval', c.approval, 'prerequisites', c.prerequisites,
    'blocked', case
      when enrolled = 'active' then 'You are already in this class.'
      when enrolled is not null then 'You were taken off this class. Ask your teacher to add you back.'
      when exists (select 1 from public.lms_join_requests r where r.class_id = c.id and r.student_id = me.id and r.status = 'pending') then 'Your request is waiting for the teacher.'
      when seats < 1 then 'This class is full.'
      else '' end);
end $$;

-- Joins, or asks to join when the teacher approves each student. Returns 'joined' or 'requested'.
create function public.lms_join_class(join_code text, agreed boolean default false) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('student');
  found_class jsonb := public.lms_find_class(join_code);
  c public.lms_classes;
begin
  if found_class is null then return null; end if; -- null, not an error, so that the miss is kept
  -- the lock makes two students after the last seat take turns; the checks are then made again
  select * into c from public.lms_classes x where x.id = found_class ->> 'id' for update;
  found_class := public.lms_find_class(join_code);
  if found_class is null then return null; end if;
  if found_class ->> 'blocked' <> '' then raise exception '%', found_class ->> 'blocked'; end if;
  if jsonb_array_length(c.prerequisites) > 0 and agreed is not true then raise exception 'Confirm that you meet the prerequisites.'; end if;
  if c.approval then
    insert into public.lms_join_requests (class_id, student_id) values (c.id, me.id);
    return 'requested';
  end if;
  insert into public.lms_enrolments (class_id, student_id, joined_by) values (c.id, me.id, 'code');
  return 'joined';
end $$;

-- The teacher's answer to a request.
create function public.lms_decide_request(request_id uuid, approve boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('teacher');
  r public.lms_join_requests;
  c public.lms_classes;
begin
  select * into r from public.lms_join_requests x where x.id = request_id;
  select * into c from public.lms_classes x where x.id = r.class_id and x.faculty_id = me.id for update;
  if c.id is null then raise exception 'This request is not for your class.' using errcode = '42501'; end if;
  select * into r from public.lms_join_requests x where x.id = request_id for update;
  if r.status <> 'pending' then raise exception 'This request has already been answered.'; end if;
  if approve then
    if public.lms_seats_left(c) < 1 then raise exception 'This class is full. Raise its capacity first.'; end if;
    insert into public.lms_enrolments (class_id, student_id, joined_by) values (r.class_id, r.student_id, 'request')
      on conflict on constraint lms_enrolments_pkey do update set status = 'active';
  end if;
  update public.lms_join_requests x set status = case when approve then 'approved' else 'declined' end, decided_at = now() where x.id = r.id;
end $$;

-- Takes a student off the roll, or puts them back.
create function public.lms_set_enrolment(class_id text, student_id uuid, status text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.lms_profiles := public.lms_actor('teacher');
  c public.lms_classes;
  now_is text;
begin
  select * into c from public.lms_classes x where x.id = lms_set_enrolment.class_id and x.faculty_id = me.id for update;
  if c.id is null then raise exception 'This is not your class.' using errcode = '42501'; end if;
  select e.status into now_is from public.lms_enrolments e where e.class_id = c.id and e.student_id = lms_set_enrolment.student_id;
  if now_is is null then raise exception 'This student is not in the class.'; end if;
  if lms_set_enrolment.status = 'active' and now_is <> 'active' and public.lms_seats_left(c) < 1 then raise exception 'This class is full. Raise its capacity first.'; end if;
  update public.lms_enrolments e set status = lms_set_enrolment.status where e.class_id = c.id and e.student_id = lms_set_enrolment.student_id;
end $$;

-- Supabase lets everyone run new functions by default. Only the portal functions are opened, to signed-in people.
revoke execute on function
  public.lms_actor(text), public.lms_make_code(), public.lms_seats_left(public.lms_classes), public.lms_person_json(public.lms_profiles), public.lms_class_json(public.lms_classes),
  public.lms_me(), public.lms_my_classes(), public.lms_save_class(jsonb), public.lms_new_code(text), public.lms_delete_class(text), public.lms_find_class(text),
  public.lms_join_class(text, boolean), public.lms_decide_request(uuid, boolean), public.lms_set_enrolment(text, uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.lms_me(), public.lms_my_classes(), public.lms_save_class(jsonb), public.lms_new_code(text), public.lms_delete_class(text), public.lms_find_class(text),
  public.lms_join_class(text, boolean), public.lms_decide_request(uuid, boolean), public.lms_set_enrolment(text, uuid, text)
  to authenticated;

insert into public.lms_colleges (id, name) values ('shibhi', 'Shibhi College');
