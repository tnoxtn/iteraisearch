import os
from contextlib import asynccontextmanager
from functools import lru_cache
from threading import RLock
from typing import List, Tuple, Optional
import asyncio

import jellyfish
from rapidfuzz import fuzz
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langdetect import LangDetectException, detect
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer
from supabase import Client, create_client
from deep_translator import GoogleTranslator

from title_engine import TitleIndex, enforce_guidelines, sanitize_input

load_dotenv()
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Missing Supabase credentials in .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
title_index = TitleIndex()
index_lock = RLock()

print("Loading local multilingual sentence model (L12)...")
nlp_model = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")
print("✅ Local Model loaded.")

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Bootstrapping 180k+ records from 3 Supabase tables into RAM...")
    
    async def load_table(table_name: str, status: str):
        batch_size = 1500
        start = 0
        loaded = 0
        while True:
            # We wrap the synchronous supabase call in a thread to prevent blocking
            response = await asyncio.to_thread(
                lambda: supabase.table(table_name).select("Title").range(start, start + batch_size - 1).execute()
            )
            rows = response.data or []
            if not rows: break
            
            batch_titles = [row.get("Title") for row in rows if row.get("Title")]
            with index_lock:
                for t in batch_titles:
                    title_index.add_title(t, status=status)
            loaded += len(batch_titles)
            start += batch_size
        print(f"✅ Loaded {loaded} {status} titles.")

    # 🚨 Runs all 3 database downloads at the EXACT same time!
    await asyncio.gather(
        load_table("existing_titles", "registered"),
        load_table("cancelled_titles", "cancelled"),
        load_table("defunct_titles", "defunct")
    )
    print("✅ Engine Online.")
    yield
    with index_lock:
        title_index.clear()

app = FastAPI(title="VERIFYXO Engine", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

class TitleSubmission(BaseModel):
    title: str
    language: Optional[str] = None

class VerificationResponse(BaseModel):
    status: str
    verification_probability: float
    similarity_percentage: float
    is_rejected: bool
    rejection_reasons: List[str] = Field(default_factory=list)
    feedback: str

INDIC_LANG_MAP = {
    "hi": "Hindi", "en": "English", "bn": "Bengali", "mr": "Marathi",
    "te": "Telugu", "ta": "Tamil", "gu": "Gujarati", "ur": "Urdu",
    "kn": "Kannada", "or": "Odia", "ml": "Malayalam", "pa": "Punjabi",
}

def auto_detect_language(text: str) -> str:
    stripped = (text or "").strip()
    if len(stripped) < 4: return "English"
    try:
        return INDIC_LANG_MAP.get(detect(stripped), "English")
    except LangDetectException:
        return "English"

@lru_cache(maxsize=5000)
def cached_verification_logic(title: str, language: str) -> VerificationResponse:
    clean_title = sanitize_input(title)
    
    # 🚨 THE SCORE MATRIX: Stores tuples of (Score, Reason String)
    scored_reasons: List[Tuple[float, str]] = []
    
    # --- STAGE 1: PRGI RULES (Automatic 100% Threat) ---
    with index_lock:
        rule_rejections = enforce_guidelines(clean_title, title_index, precleaned=True)
    for rule in rule_rejections:
        scored_reasons.append((100.0, rule))

    # --- STAGE 2: LEXICAL & PHONETIC SCAN ---
    # 🚨 UNPACKING THE 3 VARIABLES (Including the Defunct Message!)
    with index_lock:
        lexical_rejections, lexical_score, defunct_msg = title_index.detect_lexical_conflicts(clean_title, precleaned=True)
    for lex in lexical_rejections:
        scored_reasons.append((lexical_score, lex))

    search_query_for_ai = title
    
    # --- STAGE 3: CROSS-LINGUAL TRANSLATION ---
    if language and language.lower() != "english" and lexical_score < 100.0:
        try:
            english_translation = GoogleTranslator(source='auto', target='en').translate(title)
            if english_translation and english_translation.lower() != title.lower():
                print(f"🌍 Translation AI: '{title}' -> '{english_translation}'")
                search_query_for_ai = english_translation
                
                with index_lock:
                    trans_reasons, trans_score, _ = title_index.detect_lexical_conflicts(sanitize_input(english_translation), precleaned=True)
                
                if trans_score >= 90.0 and trans_score > lexical_score:
                    for tr in trans_reasons:
                        scored_reasons.append((trans_score, f"Translated to '{english_translation}': {tr}"))
        except Exception as exc:
            print(f"Translation engine skipped: {exc}")

    # --- STAGE 4: AI SEMANTIC & ENSEMBLE MATH ---
    # 🚨 AI MATCHING (Only runs against existing_titles table!)
    try:
        # User reverted sync call in provided code - respecting that decision
        query_vector = nlp_model.encode(search_query_for_ai, normalize_embeddings=True).tolist()
        
        rpc_response = supabase.rpc(
            "match_titles",
            {"query_embedding": query_vector, "match_threshold": 0.35, "match_count": 5},
        ).execute()
        
        matches = rpc_response.data or []
        query_metaphone = jellyfish.metaphone(clean_title)

        for match in matches:
            matched_title = match.get("Title") or match.get("title")
            if not matched_title: continue

            clean_match = sanitize_input(matched_title)
            semantic_score = float(match.get("similarity", 0)) * 100.0
            phonetic_score = 100.0 if (query_metaphone and query_metaphone == jellyfish.metaphone(clean_match)) else 0.0
            fuzzy_score = float(fuzz.ratio(clean_title, clean_match))

            total_similarity = (0.40 * semantic_score) + (0.35 * phonetic_score) + (0.25 * fuzzy_score)

            if total_similarity >= 60.0:
                weighted = {
                    "Similarity in meaning (semantic conflict)": 0.40 * semantic_score,
                    "Similarity in sound (phonetic conflict)": 0.35 * phonetic_score,
                    "Similarity in spelling (lexical conflict)": 0.25 * fuzzy_score,
                }
                primary_reason = max(weighted, key=weighted.get)
                reason_str = f"{primary_reason} with existing title '{matched_title}' ({total_similarity:.1f}% match)."
                
                # Append the AI scores to the matrix!
                scored_reasons.append((total_similarity, reason_str))

    except Exception as exc:
        print(f"Semantic search failed: {exc}")

    # ==========================================
    # 🚨 THE SORTING ALGORITHM (Highest % First)
    # ==========================================
    
    # 1. Sort the matrix by the math score in Descending Order (highest threat at index 0)
    scored_reasons.sort(key=lambda x: x[0], reverse=True)
    
    # 2. Strip the math out and remove duplicates, preserving our perfect sorted order!
    unique_reasons = []
    seen_reasons = set()
    for score, reason in scored_reasons:
        if reason not in seen_reasons:
            seen_reasons.add(reason)
            unique_reasons.append(reason)
            
    # 3. The final probability is dynamically driven by whatever is at the very top of the list!
    final_similarity = scored_reasons[0][0] if scored_reasons else 0.0
    probability = max(0.0, 100.0 - final_similarity)

    # --- FINAL CHECK ---
    if final_similarity >= 70.0:
        return VerificationResponse(
            status="rejected",
            verification_probability=round(probability, 2),
            similarity_percentage=round(final_similarity, 2),
            is_rejected=True,
            rejection_reasons=unique_reasons,
            feedback="Rejected due to critical PRGI rules or high similarity matches."
        )

    # 🚨 DYNAMIC FEEDBACK FOR DEFUNCT TITLES
    final_feedback = defunct_msg if defunct_msg else "Title is available! You may now proceed to official PRGI registration."

    return VerificationResponse(
        status="success",
        verification_probability=round(probability, 2),
        similarity_percentage=round(final_similarity, 2),
        is_rejected=False,
        rejection_reasons=[],
        feedback=final_feedback
    )

@app.post("/verify", response_model=VerificationResponse)
async def verify_new_title(submission: TitleSubmission):
    if not submission.language:
        submission.language = auto_detect_language(submission.title)
    return cached_verification_logic(submission.title, submission.language)

class OfficialApplication(BaseModel):
    title: str
    language: str
    owner_email: str

@app.post("/submit_application")
async def submit_application(app_data: OfficialApplication):
    clean_title = sanitize_input(app_data.title)
    with index_lock:
        if clean_title in title_index.active_blocks:
            raise HTTPException(status_code=409, detail="Title already exists.")
    try:
        supabase.table("existing_titles").insert({
            "Title": app_data.title,
            "Language": app_data.language,
            "Publication State": "pending",
        }).execute()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    with index_lock:
        title_index.add_title(app_data.title)
    cached_verification_logic.cache_clear()
    return {"status": "success", "message": "Official application submitted to PRGI."}