-- Gives test sign-ins a role. For a test project only.
-- First add these three people in Supabase: Authentication > Users > Add user (tick "Auto confirm").
-- Then run this in the SQL editor. Change the emails to the ones you used.
insert into public.lms_profiles (id, college_id, role, full_name, register_no, email, department, programme, semester, section, designation)
select u.id, 'shibhi', t.role, t.full_name, t.register_no, u.email, t.department, t.programme, t.semester, t.section, t.designation
from (values
  ('teacher@example.com', 'teacher', 'Test Teacher', 'T-001', 'Computer Science', '', '', '', 'Assistant Professor'),
  ('student1@example.com', 'student', 'Test Student One', 'S-001', 'Computer Science', 'B.Tech CSE', '5', 'A', ''),
  ('student2@example.com', 'student', 'Test Student Two', 'S-002', 'Computer Science', 'B.Tech CSE', '5', 'A', '')
) as t (email, role, full_name, register_no, department, programme, semester, section, designation)
join auth.users u on lower(u.email) = t.email
on conflict (id) do nothing;
