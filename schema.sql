-- CET Insight: run in Supabase SQL Editor
create table questions (
  q_id text primary key,
  year int not null,
  exam_date date,
  shift int,
  subject text not null check (subject in ('Physics','Chemistry','Mathematics')),
  q_no int,
  chapter text not null,
  difficulty text check (difficulty in ('Easy','Medium','Hard')),
  marks int not null,
  correct_option char(1) check (correct_option in ('A','B','C','D')),
  answer_status text,
  has_diagram boolean not null default false,
  image_url text,                 -- fill later for diagram questions
  question_text text,             -- LaTeX allowed (rendered with KaTeX)
  option_a text, option_b text, option_c text, option_d text,
  explanation text,
  answer_source text,
  is_active boolean not null default true
);
create index on questions (subject, chapter) where is_active;

create table tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  mode text not null check (mode in ('practice','mock')),
  subject text, chapter text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  test_id uuid references tests on delete cascade,
  q_id text not null references questions,
  selected_option char(1) check (selected_option in ('A','B','C','D')),  -- null = skipped
  is_correct boolean not null,
  time_taken_sec int,
  created_at timestamptz not null default now()
);
create index on attempts (user_id, created_at);

-- Row level security
alter table questions enable row level security;
alter table tests enable row level security;
alter table attempts enable row level security;
create policy "read questions" on questions for select to authenticated using (is_active);
create policy "own tests" on tests for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own attempts" on attempts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Analytics: student's accuracy per chapter (use "attempted >= 10" before calling a chapter weak)
create view my_chapter_stats with (security_invoker = true) as
select a.user_id, q.subject, q.chapter,
       count(*) as attempted,
       sum(a.is_correct::int) as correct,
       round(100.0 * sum(a.is_correct::int) / count(*), 1) as accuracy_pct,
       round(avg(a.time_taken_sec), 1) as avg_time_sec
from attempts a join questions q using (q_id)
group by a.user_id, q.subject, q.chapter;

-- Analytics: PYQ weightage per chapter and year
create view pyq_chapter_weightage with (security_invoker = true) as
select year, subject, chapter, count(*) as q_count, sum(marks) as total_marks
from questions where is_active
group by year, subject, chapter;
