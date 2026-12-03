-- Moves the Profile page's hand-coded content into Supabase tables so it can be edited in the dashboard.
-- Run once in the Supabase SQL editor. Safe to re-run: tables use "if not exists", and seed inserts only
-- run for a table that is still empty.
--
-- Tables: target_roles, reasons_to_hire, about_items (personality + work style), expertise_areas,
--         toolkit_items, education, certifications.
-- Icon values must be keys of ICONS in src/pages/Profile.jsx (target, spark, compass, gear, cube, chart,
-- code, refresh, coin, people, path, cap, medal).

create table if not exists target_roles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  label text not null,              -- must match a key of TARGET_ROLES in Explorer.jsx to filter on click
  sort_order int default 0
);

create table if not exists reasons_to_hire (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  title text not null,
  description text,
  icon text,
  sort_order int default 0
);

create table if not exists about_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  kind text not null check (kind in ('personality', 'work_style')),
  text text not null,
  icon text,
  sort_order int default 0
);

create table if not exists expertise_areas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  category text not null,           -- must match evidence.category_tags values (Strategy, Operations, ...)
  icon text,
  skills text[] default '{}',
  sort_order int default 0
);

create table if not exists toolkit_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  name text not null,
  sort_order int default 0
);

create table if not exists education (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  title text not null,
  institution text,
  icon text,
  sort_order int default 0
);

create table if not exists certifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  area text not null,
  name text not null,
  sort_order int default 0
);

do $$
declare t text;
begin
  foreach t in array array['target_roles','reasons_to_hire','about_items','expertise_areas','toolkit_items','education','certifications']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public read %1$s" on %1$I', t);
    execute format('drop policy if exists "owner writes %1$s" on %1$I', t);
    execute format('create policy "public read %1$s" on %1$I for select using (true)', t);
    execute format('create policy "owner writes %1$s" on %1$I for all using (auth.uid() = owner_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- seed (current Profile.jsx content)
do $$
declare o uuid := (select id from profiles order by created_at limit 1);
begin
  if not exists (select 1 from target_roles) then
    insert into target_roles (owner_id, label, sort_order) select o, v.l, v.s from (values
      ('Strategy & Operations',1),('Business Transformation',2),('Product Manager',3),('Product Operations',4),
      ('Program Manager',5),('AI Transformation Lead',6),('AI Product Manager',7),('Technical Program Manager',8)
    ) as v(l,s);
  end if;

  if not exists (select 1 from reasons_to_hire) then
    insert into reasons_to_hire (owner_id, title, icon, description, sort_order) select o, v.t, v.i, v.d, v.s from (values
      ('High performing','medal','Obsessed about crafting work to perfection — delivers outcomes with a wow factor, impressing everyone he works with.',1),
      ('Multi-disciplinary','cube','Wears multiple hats, operating at the intersection of Strategy, Data, Operations, Product and Project.',2),
      ('Highly analytical','chart','Digests complex information, building clarity to drive analysis and help people make sense of it.',3),
      ('Highly methodical','gear','Creates structure to manage chaotic and ambiguous environments.',4),
      ('Strong process improvement mindset','refresh','Ideates and critically designs solutions to solve for inefficiencies.',5),
      ('Tech savvy','code','Picks up any new concepts quickly, and injects theory into practice.',6),
      ('Capital Markets fluent','coin','Deep subject matter expertise having worked in most segments of the trade lifecycle.',7)
    ) as v(t,i,d,s);
  end if;

  if not exists (select 1 from about_items) then
    insert into about_items (owner_id, kind, icon, text, sort_order) select o, v.k, v.i, v.t, v.s from (values
      ('personality','spark','Genuinely himself — acts and speaks his mind without hiding emotions or managing perception',1),
      ('personality','people','Kind-hearted, non-confrontational, always willing to help — generally likeable',2),
      ('personality','target','Perfectionist with an eye for craft — treats assignments as pieces of work worth getting right, not just tasks',3),
      ('personality','gear','Triggered by inefficiency and randomness — feels obliged to do something about it',4),
      ('personality','compass','Inquisitive and competitive — obsessive about learning and broadening his skill set',5),
      ('personality','chart','Over-thinker and over-preparer — tracks and reflects on everything, highly self-aware',6),
      ('personality','medal','Motivated by winning people over and earning recognition through visible, high-quality output',7),
      ('work_style','cube','Provide inputs that contribute directly towards the end outcome or product',1),
      ('work_style','path','Infuse his own creative ideas into the design of a process or system, ideally from scratch',2),
      ('work_style','code','Work on a variety of initiatives that require bringing together skills from across disciplines',3),
      ('work_style','refresh','Be kept busy and in on-fire mode — fast-approaching deadlines excite rather than stress him',4),
      ('work_style','coin','Fully own a deliverable, be the central decision maker, and do things his own way',5),
      ('work_style','cap','Gain deep knowledge on a topic and act as the subject matter expert',6)
    ) as v(k,i,t,s);
  end if;

  if not exists (select 1 from expertise_areas) then
    insert into expertise_areas (owner_id, category, icon, skills, sort_order) select o, v.c, v.i, v.sk, v.s from (values
      ('Strategy','compass',array['Strategic Planning','Business Roadmap','Fintech Integration','Thought Leadership'],1),
      ('Operations','gear',array['Op Model Design','Problem Analysis','Process Modelling','Workflow Optimisation'],2),
      ('Product','cube',array['Product Ideation','Requirements Gathering','Solution Design','System Delivery'],3),
      ('Data','chart',array['Data Automation','Data Analytics','Business Intelligence','AI & ML Implementation'],4),
      ('Programming','code',array['Rapid Prototyping','Software Development','Low Code Tooling','Process Automation'],5),
      ('Change','refresh',array['Program Governance','Project Execution','Executive Communication','Issue Resolution'],6),
      ('Finance','coin',array['Lifecycle Processes','Products & Strategies','Industry Systems','Financial Regulations'],7),
      ('Management','people',array['Team Ownership','People Management','Coaching & Mentoring','Skills Training'],8)
    ) as v(c,i,sk,s);
  end if;

  if not exists (select 1 from toolkit_items) then
    insert into toolkit_items (owner_id, name, sort_order) select o, v.n, v.s from (values
      ('Python',1),('SQL',2),('JavaScript',3),('HTML',4),('Excel / VBA',5),('Alteryx',6),('Power Automate',7),
      ('Power Apps',8),('Tableau',9),('Claude Code',10),('Google AI Studio',11),('NLTK',12),('Scikit-Learn',13),
      ('API Integration',14),('IBM Cloud',15),('Figma',16),('JIRA',17)
    ) as v(n,s);
  end if;

  if not exists (select 1 from education) then
    insert into education (owner_id, title, institution, icon, sort_order) select o, v.t, v.i, v.ic, v.s from (values
      ('MBA, Strategic Leadership & Management','University of Exeter — via JP Morgan Senior Leader Apprenticeship (in progress)','people',1),
      ('BSc, Economics & Management','University of Bristol','chart',2),
      ('Oxford Fintech Programme','Saïd Business School, Oxford University','coin',3),
      ('Leading with Advanced Analytics & AI','Kellogg School of Management, Northwestern','code',4)
    ) as v(t,i,ic,s);
  end if;

  if not exists (select 1 from certifications) then
    insert into certifications (owner_id, area, name, sort_order) select o, v.a, v.n, v.s from (values
      ('Waterfall PM','PRINCE2 Foundation & Practitioner',1),
      ('Agile PM','Professional Scrum Master I',2),
      ('Business Analysis','BCS Practitioner Certificate, Systems Development Essentials',3),
      ('Data Analytics','Tableau Desktop Specialist',4),
      ('Data Science','IBM Data Science Professional Certificate',5),
      ('Finance','CISI Level 3 Capital Markets Programme',6)
    ) as v(a,n,s);
  end if;
end $$;
