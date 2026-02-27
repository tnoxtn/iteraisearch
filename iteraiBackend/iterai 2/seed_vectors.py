import os
from dotenv import load_dotenv
from supabase import create_client, Client
from sentence_transformers import SentenceTransformer

load_dotenv()
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise ValueError("Missing Supabase admin credentials in .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

print("Loading paraphrase-multilingual-MiniLM-L12-v2 model...")
nlp_model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')

def generate_and_upload_embeddings():
    batch_size = 500
    processed_count = 0
    
    print("Starting fast vector generation...")
    
    while True:
        response = supabase.table("existing_titles") \
            .select("id, Title") \
            .is_("embedding", "null") \
            .limit(batch_size) \
            .execute()
            
        records = response.data
        if not records:
            print(f"🎉 Complete! Processed a total of {processed_count} records.")
            break
            
        print(f"Processing batch of {len(records)} records...")
        
        bulk_updates = []
        for record in records:
            vector = nlp_model.encode(record['Title']).tolist()
            bulk_updates.append({
                "id": record['id'],
                "Title": record['Title'],
                "embedding": vector
            })
                
        # Bulk Upsert: 500 rows in ONE second!
        supabase.table("existing_titles").upsert(bulk_updates).execute()
        
        processed_count += len(records)
        print(f"Embedded {processed_count} titles so far...")

if __name__ == "__main__":
    generate_and_upload_embeddings()