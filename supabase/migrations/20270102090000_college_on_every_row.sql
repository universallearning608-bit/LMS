-- One LMS, many colleges: every row names its college, and no row can link people or classes of two colleges.
-- Any table added later needs the same: a college_id, and foreign keys that include it.

alter table public.lms_profiles add constraint lms_profiles_in_college unique (college_id, id);
alter table public.lms_classes add constraint lms_classes_in_college unique (college_id, id);
alter table public.lms_classes add constraint lms_classes_teacher_college foreign key (college_id, faculty_id) references public.lms_profiles (college_id, id);

alter table public.lms_enrolments add column college_id text references public.lms_colleges (id);
alter table public.lms_join_requests add column college_id text references public.lms_colleges (id);
alter table public.lms_code_misses add column college_id text references public.lms_colleges (id);
update public.lms_enrolments t set college_id = p.college_id from public.lms_profiles p where p.id = t.student_id;
update public.lms_join_requests t set college_id = p.college_id from public.lms_profiles p where p.id = t.student_id;
update public.lms_code_misses t set college_id = p.college_id from public.lms_profiles p where p.id = t.student_id;
alter table public.lms_enrolments alter column college_id set not null;
alter table public.lms_join_requests alter column college_id set not null;
alter table public.lms_code_misses alter column college_id set not null;

alter table public.lms_enrolments
  add constraint lms_enrolments_student_college foreign key (college_id, student_id) references public.lms_profiles (college_id, id) on delete cascade,
  add constraint lms_enrolments_class_college foreign key (college_id, class_id) references public.lms_classes (college_id, id) on delete cascade;
alter table public.lms_join_requests
  add constraint lms_join_requests_student_college foreign key (college_id, student_id) references public.lms_profiles (college_id, id) on delete cascade,
  add constraint lms_join_requests_class_college foreign key (college_id, class_id) references public.lms_classes (college_id, id) on delete cascade;
alter table public.lms_code_misses
  add constraint lms_code_misses_student_college foreign key (college_id, student_id) references public.lms_profiles (college_id, id) on delete cascade;
create index lms_enrolments_college on public.lms_enrolments (college_id);
create index lms_join_requests_college on public.lms_join_requests (college_id);

-- The college always comes from the student's own account, whatever the insert says.
create function public.lms_fill_college() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select p.college_id into new.college_id from public.lms_profiles p where p.id = new.student_id;
  return new;
end $$;
revoke execute on function public.lms_fill_college() from public, anon, authenticated;
create trigger lms_fill_college before insert or update on public.lms_enrolments for each row execute function public.lms_fill_college();
create trigger lms_fill_college before insert or update on public.lms_join_requests for each row execute function public.lms_fill_college();
create trigger lms_fill_college before insert or update on public.lms_code_misses for each row execute function public.lms_fill_college();
