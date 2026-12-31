-- ============ SKILLS ============
CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'General'
);
GRANT SELECT ON public.skills TO anon, authenticated;
GRANT ALL ON public.skills TO service_role;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read skills" ON public.skills FOR SELECT TO anon, authenticated USING (true);

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  skills text[] NOT NULL DEFAULT '{}',
  interests text[] NOT NULL DEFAULT '{}',
  previous_projects text[] NOT NULL DEFAULT '{}',
  avatar_url text,
  github_url text,
  linkedin_url text,
  website_url text,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, bio, skills, interests, previous_projects, avatar_url, github_url, linkedin_url, website_url, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view profiles" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.meta_text_array(p jsonb)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT array_agg(left(x, 40)) FROM (
       SELECT x FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p) = 'array' THEN p ELSE '[]'::jsonb END) AS x LIMIT 20
     ) s),
    '{}'::text[]);
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, user_id, full_name, bio, skills, interests, avatar_url)
  VALUES (
    NEW.id, NEW.id,
    left(COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), NULLIF(NEW.raw_user_meta_data->>'name', ''), split_part(COALESCE(NEW.email, ''), '@', 1), ''), 80),
    left(COALESCE(NEW.raw_user_meta_data->>'bio', ''), 400),
    public.meta_text_array(NEW.raw_user_meta_data->'skills'),
    public.meta_text_array(NEW.raw_user_meta_data->'interests'),
    NULLIF(NEW.raw_user_meta_data->>'avatar_url', '')
  )
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ TEAMS ============
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  project_title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  goal text NOT NULL DEFAULT '',
  required_skills text[] NOT NULL DEFAULT '{}',
  open_roles text[] NOT NULL DEFAULT '{}',
  members_needed integer NOT NULL DEFAULT 1,
  commitment_hours integer NOT NULL DEFAULT 5,
  deadline date,
  status text NOT NULL DEFAULT 'recruiting' CHECK (status IN ('recruiting', 'in_progress', 'completed')),
  leader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX teams_leader_id_idx ON public.teams (leader_id);
CREATE INDEX teams_created_at_idx ON public.teams (created_at DESC, id);
GRANT SELECT ON public.teams TO anon, authenticated;
GRANT INSERT (name, project_title, description, category, goal, required_skills, open_roles, members_needed, commitment_hours, deadline, status, leader_id) ON public.teams TO authenticated;
GRANT UPDATE (name, project_title, description, category, goal, required_skills, open_roles, members_needed, commitment_hours, deadline, status, updated_at) ON public.teams TO authenticated;
GRANT DELETE ON public.teams TO authenticated;
GRANT ALL ON public.teams TO service_role;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view teams" ON public.teams FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Signed-in users create teams they lead" ON public.teams FOR INSERT TO authenticated
  WITH CHECK (leader_id = (select auth.uid()));
CREATE POLICY "Leaders update their team" ON public.teams FOR UPDATE TO authenticated
  USING (leader_id = (select auth.uid())) WITH CHECK (leader_id = (select auth.uid()));
CREATE POLICY "Leaders delete their team" ON public.teams FOR DELETE TO authenticated
  USING (leader_id = (select auth.uid()));

-- ============ TEAM MEMBERS ============
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'member')),
  responsibility text NOT NULL DEFAULT '',
  weekly_hours integer,
  agreed_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);
CREATE INDEX team_members_user_team_idx ON public.team_members (user_id, team_id);
GRANT SELECT ON public.team_members TO anon, authenticated;
GRANT DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view team members" ON public.team_members FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members leave, leaders remove" ON public.team_members FOR DELETE TO authenticated
  USING (role = 'member' AND (
    user_id = (select auth.uid())
    OR team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid()))
  ));

-- ============ TEAM AGREEMENTS ============
CREATE TABLE public.team_agreements (
  team_id uuid PRIMARY KEY REFERENCES public.teams(id) ON DELETE CASCADE,
  objective text NOT NULL DEFAULT '',
  final_delivery_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.team_agreements TO authenticated;
GRANT UPDATE (objective, final_delivery_date, updated_at) ON public.team_agreements TO authenticated;
GRANT ALL ON public.team_agreements TO service_role;
ALTER TABLE public.team_agreements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view agreement" ON public.team_agreements FOR SELECT TO authenticated
  USING (team_id IN (SELECT team_id FROM public.team_members WHERE user_id = (select auth.uid())));
CREATE POLICY "Leaders edit agreement" ON public.team_agreements FOR UPDATE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));

-- New team: creator becomes leader + agreement row
CREATE OR REPLACE FUNCTION public.handle_new_team()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.team_members (team_id, user_id, role, responsibility, weekly_hours, agreed_at)
  VALUES (NEW.id, NEW.leader_id, 'leader', 'Team Leader', NEW.commitment_hours, now())
  ON CONFLICT DO NOTHING;
  INSERT INTO public.team_agreements (team_id, objective, final_delivery_date)
  VALUES (NEW.id, NEW.goal, NEW.deadline)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_team() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_team_created AFTER INSERT ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_team();

-- ============ JOIN REQUESTS / INVITES ============
CREATE TABLE public.join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  direction text NOT NULL DEFAULT 'request' CHECK (direction IN ('request', 'invite')),
  desired_role text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE UNIQUE INDEX join_requests_one_pending_idx ON public.join_requests (team_id, user_id) WHERE status = 'pending';
CREATE INDEX join_requests_user_idx ON public.join_requests (user_id, created_at DESC);
CREATE INDEX join_requests_team_idx ON public.join_requests (team_id, created_at DESC);
GRANT SELECT, DELETE ON public.join_requests TO authenticated;
GRANT INSERT (team_id, user_id, direction, desired_role, message) ON public.join_requests TO authenticated;
GRANT UPDATE (status) ON public.join_requests TO authenticated;
GRANT ALL ON public.join_requests TO service_role;
ALTER TABLE public.join_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Person involved or leader can view" ON public.join_requests FOR SELECT TO authenticated
  USING (user_id = (select auth.uid())
    OR team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Request to join or leader invites" ON public.join_requests FOR INSERT TO authenticated
  WITH CHECK (status = 'pending' AND (
    (direction = 'request' AND user_id = (select auth.uid()))
    OR (direction = 'invite' AND team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  ));
CREATE POLICY "Other side answers" ON public.join_requests FOR UPDATE TO authenticated
  USING (status = 'pending' AND (
    (direction = 'request' AND team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
    OR (direction = 'invite' AND user_id = (select auth.uid()))
  ))
  WITH CHECK (status IN ('accepted', 'declined') AND (
    (direction = 'request' AND team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
    OR (direction = 'invite' AND user_id = (select auth.uid()))
  ));
CREATE POLICY "Sender cancels pending" ON public.join_requests FOR DELETE TO authenticated
  USING (status = 'pending' AND (
    (direction = 'request' AND user_id = (select auth.uid()))
    OR (direction = 'invite' AND team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  ));

CREATE OR REPLACE FUNCTION public.join_request_before_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.team_members WHERE team_id = NEW.team_id AND user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'This person is already a member of the team';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_request_before_insert() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER join_request_before_insert BEFORE INSERT ON public.join_requests
  FOR EACH ROW EXECUTE FUNCTION public.join_request_before_insert();

CREATE OR REPLACE FUNCTION public.join_request_decided()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.status = 'pending' AND NEW.status <> 'pending' THEN
    NEW.decided_at := now();
    IF NEW.status = 'accepted' THEN
      INSERT INTO public.team_members (team_id, user_id, role, responsibility)
      VALUES (NEW.team_id, NEW.user_id, 'member', NEW.desired_role)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_request_decided() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER join_request_decided BEFORE UPDATE ON public.join_requests
  FOR EACH ROW EXECUTE FUNCTION public.join_request_decided();

-- ============ MILESTONES ============
CREATE TABLE public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_date date,
  is_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX project_milestones_team_idx ON public.project_milestones (team_id, due_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_milestones TO authenticated;
GRANT ALL ON public.project_milestones TO service_role;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view milestones" ON public.project_milestones FOR SELECT TO authenticated
  USING (team_id IN (SELECT team_id FROM public.team_members WHERE user_id = (select auth.uid())));
CREATE POLICY "Leaders add milestones" ON public.project_milestones FOR INSERT TO authenticated
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders edit milestones" ON public.project_milestones FOR UPDATE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders delete milestones" ON public.project_milestones FOR DELETE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));

-- ============ EXTERNAL LINKS ============
CREATE TABLE public.external_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('whatsapp', 'discord', 'drive', 'github', 'figma', 'other')),
  label text NOT NULL DEFAULT '',
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX external_links_team_idx ON public.external_links (team_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.external_links TO authenticated;
GRANT ALL ON public.external_links TO service_role;
ALTER TABLE public.external_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view links" ON public.external_links FOR SELECT TO authenticated
  USING (team_id IN (SELECT team_id FROM public.team_members WHERE user_id = (select auth.uid())));
CREATE POLICY "Leaders add links" ON public.external_links FOR INSERT TO authenticated
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders edit links" ON public.external_links FOR UPDATE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders delete links" ON public.external_links FOR DELETE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));

-- ============ TASKS ============
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_date date,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_team_idx ON public.tasks (team_id, created_at);
CREATE INDEX tasks_assignee_idx ON public.tasks (assignee_id);
CREATE INDEX tasks_created_by_idx ON public.tasks (created_by);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view tasks" ON public.tasks FOR SELECT TO authenticated
  USING (team_id IN (SELECT team_id FROM public.team_members WHERE user_id = (select auth.uid())));
CREATE POLICY "Leaders add tasks" ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders or assignee update tasks" ON public.tasks FOR UPDATE TO authenticated
  USING (assignee_id = (select auth.uid())
    OR team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())))
  WITH CHECK (assignee_id = (select auth.uid())
    OR team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));
CREATE POLICY "Leaders delete tasks" ON public.tasks FOR DELETE TO authenticated
  USING (team_id IN (SELECT id FROM public.teams WHERE leader_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.tasks_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.team_id := OLD.team_id;
    NEW.created_by := OLD.created_by;
    -- Non-leaders may only change the status of a task
    IF v_uid IS NOT NULL AND pg_trigger_depth() = 1
       AND NOT EXISTS (SELECT 1 FROM public.teams WHERE id = OLD.team_id AND leader_id = v_uid) THEN
      NEW.title := OLD.title;
      NEW.description := OLD.description;
      NEW.assignee_id := OLD.assignee_id;
      NEW.due_date := OLD.due_date;
    END IF;
    IF NEW.status = 'completed' AND OLD.status <> 'completed' THEN
      NEW.completed_at := now();
    ELSIF NEW.status <> 'completed' THEN
      NEW.completed_at := NULL;
    ELSE
      NEW.completed_at := OLD.completed_at;
    END IF;
  ELSE
    IF v_uid IS NOT NULL THEN
      NEW.created_by := v_uid;
    END IF;
    IF NEW.status = 'completed' AND NEW.completed_at IS NULL THEN
      NEW.completed_at := now();
    ELSIF NEW.status <> 'completed' THEN
      NEW.completed_at := NULL;
    END IF;
  END IF;
  IF NEW.assignee_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.team_members WHERE team_id = NEW.team_id AND user_id = NEW.assignee_id
  ) THEN
    RAISE EXCEPTION 'Tasks can only be assigned to team members';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.tasks_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER tasks_guard BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.tasks_guard();

-- ============ CONTRIBUTION RECORDS ============
CREATE TABLE public.contribution_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  task_id uuid NOT NULL UNIQUE REFERENCES public.tasks(id) ON DELETE CASCADE,
  task_title text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contribution_records_user_idx ON public.contribution_records (user_id, completed_at DESC);
CREATE INDEX contribution_records_team_idx ON public.contribution_records (team_id);
GRANT SELECT ON public.contribution_records TO anon, authenticated;
GRANT ALL ON public.contribution_records TO service_role;
ALTER TABLE public.contribution_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view contribution records" ON public.contribution_records FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.sync_contribution_record()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'completed' AND NEW.assignee_id IS NOT NULL THEN
    INSERT INTO public.contribution_records (user_id, team_id, task_id, task_title, completed_at)
    VALUES (NEW.assignee_id, NEW.team_id, NEW.id, NEW.title, COALESCE(NEW.completed_at, now()))
    ON CONFLICT (task_id) DO UPDATE
      SET user_id = EXCLUDED.user_id, task_title = EXCLUDED.task_title, completed_at = EXCLUDED.completed_at;
  ELSE
    DELETE FROM public.contribution_records WHERE task_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_contribution_record() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER tasks_sync_contribution AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_contribution_record();

-- When someone leaves a team, unassign their unfinished tasks
CREATE OR REPLACE FUNCTION public.handle_member_removed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.tasks SET assignee_id = NULL
  WHERE team_id = OLD.team_id AND assignee_id = OLD.user_id AND status <> 'completed';
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_member_removed() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_member_removed AFTER DELETE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.handle_member_removed();

-- ============ RPCs ============
CREATE OR REPLACE FUNCTION public.agree_to_team(p_team_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.team_members SET agreed_at = now()
  WHERE team_id = p_team_id AND user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not a member of this team';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.agree_to_team(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.agree_to_team(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_member_role(p_member_id uuid, p_responsibility text, p_weekly_hours integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.team_members m
  SET responsibility = left(COALESCE(p_responsibility, ''), 80),
      weekly_hours = CASE WHEN p_weekly_hours IS NULL THEN NULL ELSE GREATEST(0, LEAST(p_weekly_hours, 80)) END
  WHERE m.id = p_member_id
    AND m.team_id IN (SELECT id FROM public.teams WHERE leader_id = auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the team leader can change member roles';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.update_member_role(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_member_role(uuid, text, integer) TO authenticated, service_role;

-- ============ AVATAR STORAGE POLICIES ============
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users replace own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ SEED DATA ============
INSERT INTO public.skills (name, category) VALUES
  ('UI/UX Design', 'Design'), ('Figma', 'Design'), ('Graphic Design', 'Design'), ('Branding', 'Design'), ('Motion Design', 'Design'),
  ('React', 'Development'), ('TypeScript', 'Development'), ('JavaScript', 'Development'), ('HTML & CSS', 'Development'),
  ('Node.js', 'Development'), ('Python', 'Development'), ('Flutter', 'Development'), ('Java', 'Development'), ('C++', 'Development'),
  ('PostgreSQL', 'Development'), ('Firebase', 'Development'), ('REST APIs', 'Development'), ('Git & GitHub', 'Development'),
  ('Machine Learning', 'AI & Data'), ('Data Analysis', 'AI & Data'), ('NLP', 'AI & Data'), ('Computer Vision', 'AI & Data'),
  ('Embedded Systems', 'Hardware'), ('Arduino', 'Hardware'), ('IoT', 'Hardware'),
  ('Project Management', 'Business'), ('Marketing', 'Business'), ('Content Writing', 'Business'), ('Social Media', 'Business'),
  ('Business Development', 'Business'), ('Market Research', 'Business'), ('Public Speaking', 'Business'),
  ('QA Testing', 'Development'), ('Video Editing', 'Design');

INSERT INTO public.profiles (id, full_name, bio, skills, interests, previous_projects, github_url, linkedin_url, is_sample) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Salma Hassan', 'Product designer in her final year at Cairo University. I turn messy ideas into clear, friendly interfaces.',
    ARRAY['UI/UX Design','Figma','Branding'], ARRAY['EdTech','Social Impact','Design Systems'], ARRAY['Tareeqi — transit companion app','Campus events booking redesign'], NULL, 'https://www.linkedin.com/', true),
  ('a0000000-0000-4000-8000-000000000002', 'Omar Khaled', 'Mobile developer who loves shipping small, useful apps. Currently deep into Flutter and clean architecture.',
    ARRAY['Flutter','Firebase','REST APIs','Git & GitHub'], ARRAY['Sustainability','Mobile Apps','Startups'], ARRAY['Green Loop — campus recycling rewards','Tareeqi — transit companion app'], 'https://github.com/', NULL, true),
  ('a0000000-0000-4000-8000-000000000003', 'Nour Adel', 'Backend engineer and fresh graduate from Ain Shams. I enjoy databases, APIs and making things reliable.',
    ARRAY['Node.js','PostgreSQL','REST APIs','TypeScript'], ARRAY['EdTech','Open Source','Developer Tools'], ARRAY['StudySync — study group platform'], 'https://github.com/', 'https://www.linkedin.com/', true),
  ('a0000000-0000-4000-8000-000000000004', 'Mariam Fathy', 'Marketing student and freelance content writer. I help projects find their voice and their first users.',
    ARRAY['Marketing','Content Writing','Social Media','Market Research'], ARRAY['E-commerce','Local Brands','Storytelling'], ARRAY['Souq Local — handmade marketplace','Tareeqi — launch campaign'], NULL, 'https://www.linkedin.com/', true),
  ('a0000000-0000-4000-8000-000000000005', 'Youssef Tarek', 'Computer science senior focused on machine learning. Looking for teammates who care about real-world health problems.',
    ARRAY['Python','Machine Learning','NLP','Data Analysis'], ARRAY['HealthTech','AI','Research'], ARRAY['Sehha Bot — symptom triage assistant'], 'https://github.com/', NULL, true),
  ('a0000000-0000-4000-8000-000000000006', 'Hana Mostafa', 'Frontend developer and freelancer. I care about accessible, fast interfaces and tidy code.',
    ARRAY['React','TypeScript','HTML & CSS','UI/UX Design'], ARRAY['EdTech','Web Apps','Accessibility'], ARRAY['StudySync — study group platform','Souq Local — storefront'], 'https://github.com/', 'https://www.linkedin.com/', true),
  ('a0000000-0000-4000-8000-000000000007', 'Karim Samir', 'Electronics engineering student building sensors and small robots. Happiest with a soldering iron in hand.',
    ARRAY['Embedded Systems','Arduino','IoT','C++'], ARRAY['AgriTech','Hardware','Sustainability'], ARRAY['AgriSense — soil monitoring kit'], 'https://github.com/', NULL, true),
  ('a0000000-0000-4000-8000-000000000008', 'Laila Ashraf', 'Business graduate with a product mindset. I organise teams, talk to users and keep projects moving.',
    ARRAY['Project Management','Business Development','Market Research','Public Speaking'], ARRAY['Startups','E-commerce','HealthTech'], ARRAY['Souq Local — handmade marketplace'], NULL, 'https://www.linkedin.com/', true);

INSERT INTO public.teams (id, name, project_title, description, category, goal, required_skills, open_roles, members_needed, commitment_hours, deadline, status, leader_id, is_sample, created_at) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Green Loop', 'Campus recycling rewards app',
    'A mobile app that rewards students with points for recycling on campus. Points can be redeemed at the cafeteria and partner shops.',
    'Mobile App', 'Launch a pilot in two faculties before the spring semester ends.',
    ARRAY['Flutter','UI/UX Design','Marketing','QA Testing'], ARRAY['Marketing Lead','QA Tester'], 4, 8, '2027-04-30', 'recruiting', 'a0000000-0000-4000-8000-000000000002', true, now() - interval '20 days'),
  ('b0000000-0000-4000-8000-000000000002', 'StudySync', 'Study group matching platform',
    'A web platform that helps students find study partners by course, schedule and learning style, and plan sessions together.',
    'Web Development', 'Ship a working beta for one university by mid-March.',
    ARRAY['React','Node.js','UI/UX Design','PostgreSQL'], ARRAY['UI Designer','Backend Developer'], 3, 6, '2027-03-15', 'recruiting', 'a0000000-0000-4000-8000-000000000006', true, now() - interval '14 days'),
  ('b0000000-0000-4000-8000-000000000003', 'Sehha Bot', 'Symptom triage assistant',
    'A graduation project building an Arabic-first assistant that helps people decide whether to rest, see a pharmacist or visit a doctor.',
    'AI & Data', 'Deliver a tested prototype and a research paper for the graduation committee.',
    ARRAY['Python','NLP','React','Data Analysis'], ARRAY['Frontend Developer'], 2, 10, '2027-06-10', 'in_progress', 'a0000000-0000-4000-8000-000000000005', true, now() - interval '45 days'),
  ('b0000000-0000-4000-8000-000000000004', 'Souq Local', 'Marketplace for handmade products',
    'An online marketplace connecting local artisans with buyers, with simple storefronts and delivery through student couriers.',
    'Business & Marketing', 'Onboard the first 30 artisans and process 100 orders.',
    ARRAY['Business Development','React','Marketing','Graphic Design'], ARRAY['Graphic Designer','Operations Coordinator'], 4, 5, '2027-05-20', 'recruiting', 'a0000000-0000-4000-8000-000000000008', true, now() - interval '9 days'),
  ('b0000000-0000-4000-8000-000000000005', 'AgriSense', 'Low-cost soil monitoring kit',
    'An IoT kit that measures soil moisture and temperature and sends simple watering advice to small farmers by SMS.',
    'Hardware & IoT', 'Build five working kits and test them on a real farm for one month.',
    ARRAY['Arduino','IoT','Python','Embedded Systems'], ARRAY['Mobile Developer','Data Analyst'], 3, 7, '2027-07-01', 'recruiting', 'a0000000-0000-4000-8000-000000000007', true, now() - interval '5 days'),
  ('b0000000-0000-4000-8000-000000000006', 'Tareeqi', 'Transit companion app',
    'A hackathon project that shows microbus and metro routes in one place, with estimated fares and travel time.',
    'Social Impact', 'Present a working demo at the city hackathon finals.',
    ARRAY['Flutter','UI/UX Design','Marketing'], ARRAY[]::text[], 3, 12, '2026-11-15', 'completed', 'a0000000-0000-4000-8000-000000000001', true, now() - interval '90 days');

INSERT INTO public.team_members (team_id, user_id, role, responsibility, weekly_hours, agreed_at) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'member', 'Product Designer', 6, now()),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'member', 'Backend Developer', 8, now()),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'member', 'Backend Developer', 6, now()),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000008', 'member', 'Project Coordinator', 6, now()),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', 'member', 'Marketing Lead', 5, now()),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 'member', 'Frontend Developer', 5, now()),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', 'member', 'Data & Firmware Support', 4, now()),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 'member', 'Mobile Developer', 12, now()),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000004', 'member', 'Launch & Pitch', 10, now()),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000007', 'member', 'Route Data Collection', 8, now());

INSERT INTO public.project_milestones (team_id, title, due_date, is_done) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Clickable prototype approved', '2027-01-20', false),
  ('b0000000-0000-4000-8000-000000000001', 'Pilot launch in two faculties', '2027-04-01', false),
  ('b0000000-0000-4000-8000-000000000006', 'Route data for three metro lines', '2026-10-20', true),
  ('b0000000-0000-4000-8000-000000000006', 'Final demo and pitch', '2026-11-15', true);

INSERT INTO public.tasks (team_id, title, description, assignee_id, due_date, status, completed_at) VALUES
  ('b0000000-0000-4000-8000-000000000006', 'Design the route search screens', 'Search, results and route details.', 'a0000000-0000-4000-8000-000000000001', '2026-10-10', 'completed', '2026-10-09 14:00+02'),
  ('b0000000-0000-4000-8000-000000000006', 'Build the fare estimate screen', 'Show fare and travel time per route.', 'a0000000-0000-4000-8000-000000000002', '2026-10-25', 'completed', '2026-10-24 18:30+02'),
  ('b0000000-0000-4000-8000-000000000006', 'Set up the map and route list', 'Map view with microbus and metro lines.', 'a0000000-0000-4000-8000-000000000002', '2026-10-18', 'completed', '2026-10-17 21:10+02'),
  ('b0000000-0000-4000-8000-000000000006', 'Collect microbus route data', 'Stops and fares for the main lines.', 'a0000000-0000-4000-8000-000000000007', '2026-10-20', 'completed', '2026-10-19 11:45+02'),
  ('b0000000-0000-4000-8000-000000000006', 'Write the pitch deck and demo script', 'Five-minute pitch for the finals.', 'a0000000-0000-4000-8000-000000000004', '2026-11-12', 'completed', '2026-11-11 16:20+02'),
  ('b0000000-0000-4000-8000-000000000006', 'Run user tests with ten commuters', 'Collect feedback and fix the top issues.', 'a0000000-0000-4000-8000-000000000001', '2026-11-05', 'completed', '2026-11-04 13:00+02'),
  ('b0000000-0000-4000-8000-000000000001', 'Design the points wallet screen', 'Balance, history and redeem flow.', 'a0000000-0000-4000-8000-000000000001', '2026-12-20', 'completed', '2026-12-18 15:00+02'),
  ('b0000000-0000-4000-8000-000000000001', 'Set up the rewards database', 'Users, drop-offs and points tables.', 'a0000000-0000-4000-8000-000000000003', '2026-12-22', 'completed', '2026-12-21 20:00+02'),
  ('b0000000-0000-4000-8000-000000000001', 'Build QR scanning for recycling bins', 'Scan a bin code to log a drop-off.', 'a0000000-0000-4000-8000-000000000002', '2027-01-15', 'in_progress', NULL),
  ('b0000000-0000-4000-8000-000000000001', 'Contact cafeteria partners', 'Agree on the first redeemable offers.', NULL, '2027-01-25', 'todo', NULL),
  ('b0000000-0000-4000-8000-000000000002', 'Design the database for courses and groups', 'Courses, availability and group membership.', 'a0000000-0000-4000-8000-000000000003', '2026-12-15', 'completed', '2026-12-14 19:00+02'),
  ('b0000000-0000-4000-8000-000000000002', 'Build the course search page', 'Search and filter by faculty and course.', 'a0000000-0000-4000-8000-000000000006', '2027-01-10', 'in_progress', NULL),
  ('b0000000-0000-4000-8000-000000000003', 'Clean the symptom dataset', 'Remove duplicates and label urgency.', 'a0000000-0000-4000-8000-000000000005', '2026-12-10', 'completed', '2026-12-09 22:00+02'),
  ('b0000000-0000-4000-8000-000000000003', 'Interview three pharmacists', 'Validate the triage questions.', 'a0000000-0000-4000-8000-000000000008', '2026-12-18', 'completed', '2026-12-17 12:30+02'),
  ('b0000000-0000-4000-8000-000000000004', 'Survey 40 local artisans', 'Understand selling and delivery needs.', 'a0000000-0000-4000-8000-000000000004', '2026-12-24', 'completed', '2026-12-23 17:00+02'),
  ('b0000000-0000-4000-8000-000000000004', 'Build the storefront page', 'Product grid and artisan profile.', 'a0000000-0000-4000-8000-000000000006', '2027-01-20', 'in_progress', NULL),
  ('b0000000-0000-4000-8000-000000000005', 'Assemble the first sensor prototype', 'Moisture and temperature sensors on one board.', 'a0000000-0000-4000-8000-000000000007', '2026-12-28', 'completed', '2026-12-27 10:00+02');
