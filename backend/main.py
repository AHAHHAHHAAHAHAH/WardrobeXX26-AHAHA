from fastapi import FastAPI
from pydantic import BaseModel
from dotenv import load_dotenv
from supabase import create_client, Client
from fastapi.middleware.cors import CORSMiddleware
import os

# 1. Carichiamo le chiavi segrete dal file .env che si trova nella cartella principale (un livello sopra)
load_dotenv(dotenv_path="../.env")

# 2. Inizializziamo la connessione a Supabase
url: str = os.getenv("SUPABASE_URL")
key: str = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(url, key)

app = FastAPI()
# --- INIZIO CONFIGURAZIONE CORS (Il Pass VIP) ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permette a qualsiasi sito (incluso il nostro localhost:3000) di collegarsi
    allow_credentials=True,
    allow_methods=["*"],  # Permette tutte le azioni: GET, POST, OPTIONS, ecc.
    allow_headers=["*"],
)
# --- FINE CONFIGURAZIONE CORS ---
# 3. Definiamo la struttura dati esatta per il nostro guardaroba (Tipizzazione forte)
class WardrobeItem(BaseModel):
    name: str
    brand: str
    category: str
    color: str
    price: float
    season: str
    image_url: str

# --- INIZIO ROTTE CRUD ---

# Rotta base di test
@app.get("/")
def read_root():
    return {"message": "Il motore di MyWardrobe è connesso a Supabase ed è pronto all'azione."}

# [C]REATE: Aggiungere un nuovo vestito (POST)
@app.post("/wardrobe")
def add_item(item: WardrobeItem):
    # Trasformiamo il modello pydantic in un dizionario e lo inseriamo nel DB
    response = supabase.table("wardrobe").insert(item.model_dump()).execute()
    return response.data

# [R]EAD: Leggere tutti i vestiti (GET)
@app.get("/wardrobe")
def get_wardrobe():
    # Selezioniamo tutto il contenuto della tabella 'wardrobe'
    response = supabase.table("wardrobe").select("*").execute()
    return response.data

# [U]PDATE: Aggiornare un vestito esistente (PUT)
@app.put("/wardrobe/{item_id}")
def update_item(item_id: str, item: WardrobeItem):
    # Aggiorniamo la riga dove l'id corrisponde all'item_id passato nell'URL
    response = supabase.table("wardrobe").update(item.model_dump()).eq("id", item_id).execute()
    return response.data

# [D]ELETE: Eliminare un vestito (DELETE)
@app.delete("/wardrobe/{item_id}")
def delete_item(item_id: str):
    # Eliminiamo la riga dove l'id corrisponde all'item_id passato nell'URL
    response = supabase.table("wardrobe").delete().eq("id", item_id).execute()
    return {"message": "Capo eliminato con successo", "data": response.data}