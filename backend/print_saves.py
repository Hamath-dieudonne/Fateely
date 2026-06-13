import os
from dotenv import load_dotenv
load_dotenv()

from supabase import create_client
url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
client = create_client(url, key)

res = client.table("saves").select("id, url, status, title, summary, created_at").order("created_at", desc=True).execute()
print("--- SAVES IN DATABASE ---")
for r in res.data:
    print(f"ID: {r['id']}")
    print(f"URL: {r['url']}")
    print(f"Status: {r['status']}")
    print(f"Title: {r['title']}")
    print(f"Created At: {r['created_at']}")
    print("-" * 40)
