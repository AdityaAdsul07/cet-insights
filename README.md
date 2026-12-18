# CET Insight
MHT CET PYQ practice + progress analytics. Stack: Next.js, Supabase, Recharts, KaTeX.

## Setup so far
1. Create a Supabase project, run `supabase/schema.sql` in the SQL Editor.
2. `cd scripts && pip install pandas supabase`
3. `python import_questions.py` (check output), then add `--text question_text.csv` once you have question text, then `--upload`.

## Next
Next.js app: login, practice by chapter, timer, results, dashboard.
