"""Clean the PYQ CSV and (optionally) merge question text, then export / upload.
Usage:
  python import_questions.py                         # writes ../out/questions_clean.csv
  python import_questions.py --text question_text.csv  # merge text by q_id
  python import_questions.py --upload                  # needs SUPABASE_URL, SUPABASE_SERVICE_KEY
question_text.csv columns: q_id, question_text, option_a, option_b, option_c, option_d
"""
import argparse, os
import pandas as pd

ap = argparse.ArgumentParser()
ap.add_argument("--src", default="mht_cet_answers_all_shifts.csv")
ap.add_argument("--text")
ap.add_argument("--upload", action="store_true")
args = ap.parse_args()

df = pd.read_csv(args.src)
df = df.rename(columns={"difficulty_est": "difficulty", "explanation_short": "explanation"})
for c in ["subject", "chapter", "difficulty", "q_id"]:
    df[c] = df[c].str.strip()
df["correct_option"] = df["correct_option"].str.strip().str.upper()
df["has_diagram"] = df["has_diagram"].astype(bool)
df["is_active"] = df["correct_option"].notna() & (df["answer_status"] != "question_error")

if args.text:
    t = pd.read_csv(args.text)
    df = df.merge(t, on="q_id", how="left")
    # a question without text/options cannot be practised
    df["is_active"] &= df[["question_text", "option_a", "option_b", "option_c", "option_d"]].notna().all(axis=1)

assert df["q_id"].is_unique, "duplicate q_id"
os.makedirs("../out", exist_ok=True)
df.to_csv("../out/questions_clean.csv", index=False)
print(f"{len(df)} rows, {int(df.is_active.sum())} active, {int((~df.is_active).sum())} inactive")

if args.upload:
    from supabase import create_client
    sb = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])
    rows = df.astype(object).where(df.notna(), None).to_dict("records")
    for i in range(0, len(rows), 200):
        sb.table("questions").upsert(rows[i:i + 200]).execute()
    print("uploaded")
