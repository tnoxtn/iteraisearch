import os
from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY") or os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("⚠️ WARNING: Supabase credentials not found. Check your .env file.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL and SUPABASE_KEY else None

def fetch_all_titles():
    try:
        if supabase is None: return set()
        response = supabase.table("existing_titles").select("Title").execute()
        return {row['Title'].lower().strip() for row in response.data if row.get('Title')}
    except Exception as e:
        print(f"Database error: {e}")
        return set()

def insert_new_application(title: str, language: str):
    try:
        if supabase is None: return False
        supabase.table("existing_titles").insert({
            "Title": title,
            "Language": language,
            "Publication State": "pending"
        }).execute()
        return True
    except Exception as e:
        print(f"Failed to save application: {e}")
        return False