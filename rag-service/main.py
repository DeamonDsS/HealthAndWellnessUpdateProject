# Standard library imports
import os
import sys
import json
import logging
from functools import lru_cache
from contextlib import asynccontextmanager
import asyncio

# Third-party library imports
import httpx
import numpy as np
import uvicorn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings
from langdetect import detect
import time

# LangChain library imports
from langchain.chains import LLMChain
from langchain.prompts import PromptTemplate
from langchain_community.llms import Ollama
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import OllamaEmbeddings

# Thai NLP library imports
from pythainlp.tokenize import word_tokenize
from pythainlp.corpus import thai_stopwords
from typing import List, Dict, Any

# เวลาและวัน
from datetime import datetime
import pytz

# Local application/module imports
from indexer import add_document_to_vectorstore, advanced_clean_thai_text, initialize_empty_vector_database
from audit_module import dispatch_audit_and_scoring

# --- Section 1: Configuration ---
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s", stream=sys.stdout)

class HistoryMessage(BaseModel):
    role: str = Field(..., description="The role of the speaker (user, assistant, or admin)")
    content: str = Field(..., description="The content of the message")

class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1)
    history: list[HistoryMessage] = Field([], description="A list of previous chat messages with roles")
    session_id: int = Field(..., description="ID of the current chat session")
    preferred_language: str = "english"

class Settings(BaseSettings):
    EMBEDDING_MODEL_NAME: str = os.getenv('EMBEDDING_MODEL_NAME')
    LLM_MODEL_NAME: str = os.getenv('LLM_MODEL_NAME', 'gemma3:4b')
    # LLM_MODEL_NAME: str = "gemma3:4b"
    CHROMA_DB_PATH: str = "./chroma_db"
    SERVER_HOST: str = "0.0.0.0"
    SERVER_PORT: int = 8002
    RETRIEVER_SEARCH_K: int = 4
    LLM_TIMEOUT: int = 180
    GO_BACKEND_URL: str = os.getenv('GO_BACKEND_URL')
    INTERNAL_SERVICE_API_KEY: str = os.getenv('INTERNAL_SERVICE_API_KEY')
    ollama_public_url: str = os.getenv('OLLAMA_PUBLIC_URL')

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()

class AppConfig(BaseModel):
    active_model: str = Field(settings.LLM_MODEL_NAME, description="LLM model ที่กำลังใช้งานอยู่")
    active_mode: str = Field("llm", description="โหมดการทำงานหลัก ('llm' หรือ 'keyword')")

app_config = AppConfig()

def get_current_thai_time():
    """ดึงเวลาไทยปัจจุบันในรูปแบบที่อ่านง่าย"""
    thai_tz = pytz.timezone('Asia/Bangkok')
    now = datetime.now(thai_tz)
    
    thai_weekdays = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์']
    thai_months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
                   'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']
    
    thai_year = now.year + 543
    weekday = thai_weekdays[now.weekday()]
    
    return {
        'time': now.strftime("%H:%M"),
        'date': f"{now.day} {thai_months[now.month-1]} {thai_year}",
        'weekday': weekday,
        'full': f"วัน{weekday}ที่ {now.day} {thai_months[now.month-1]} พ.ศ. {thai_year} เวลา {now.strftime('%H:%M น.')}",
        'hour': now.hour,
        'is_weekend': now.weekday() >= 5
    }

# --- Section 2: Resource Management Class (ปรับปรุง Prompt) ---
class RAGResources:
    def __init__(self, config: Settings):
        self.config = config
        self.llm = None
        self.embeddings = None
        self.vectorstore = None
        self.router = None
        self.unified_health_prompt = None
        self.small_talk_prompt = None
        self.emergency_prompt = None
        self.prompt_infos = [
            {"name": "rag_health_knowledge", "description": "เหมาะสำหรับคำถามเกี่ยวกับ 'โรค' หรือ 'ภาวะทางการแพทย์' ที่เฉพาะเจาะจง"},
            {"name": "emergency_contact", "description": "เหมาะสำหรับสถานการณ์ฉุกเฉินที่ต้องการการตอบสนองทันที"},
            {"name": "general_health_advice", "description": "เหมาะสำหรับคำถามเกี่ยวกับ 'อาการ' ทั่วไปที่ไม่ใช่ชื่อโรค และไม่ฉุกเฉิน"},
            {"name": "general_conversation", "description": "เหมาะสำหรับบทสนทนาทั่วไปที่ไม่เกี่ยวกับสุขภาพ"},
        ]
        self.destinations_str = "\n".join([f"{p['name']}: {p['description']}" for p in self.prompt_infos])
        self.category_classifier_prompt = None
        self.load_resources()

    def load_resources(self):
        try:
            logging.info("🚀 Loading models and Vector DB...")
            self.llm = Ollama(model=self.config.LLM_MODEL_NAME, timeout=self.config.LLM_TIMEOUT, base_url=self.config.ollama_public_url)
            self.embeddings = OllamaEmbeddings(model=self.config.EMBEDDING_MODEL_NAME, base_url=self.config.ollama_public_url)
            self.vectorstore = Chroma(persist_directory=self.config.CHROMA_DB_PATH, embedding_function=self.embeddings)
            logging.info("✅ Models and DB loaded successfully!")
            self._create_prompts_and_router()
        except Exception as e:
            logging.critical(f"💥 Fatal error during model loading: {e}", exc_info=True)
            sys.exit(1)

    def _create_prompts_and_router(self):
    # Router ที่รองรับสองภาษา
        router_template = """You are an AI Router that accurately classifies user questions to the most appropriate destination. Your job is to select EXACTLY ONE destination.

Available destinations:
{destinations}

**Decision Rules:**
- If the question is about **specific diseases or medical conditions** -> select `rag_health_knowledge`
- If the question is about **general symptoms** (non-emergency) like wound care -> select `general_health_advice`  
- If the question is an **emergency situation** requiring immediate help -> select `emergency_contact`
- If it's **general conversation** not related to health -> select `general_conversation`

Question: "{input}"
Please respond in JSON format only: {{"destination": "destination_name"}}"""

        router_prompt = PromptTemplate(template=router_template, input_variables=["input", "destinations"])
        self.router = SimpleRouter(self.llm, router_prompt)


        self.unified_health_prompt = PromptTemplate(
            template="""{CORE_PERSONA}

**History:**
{history}

**Language & Formatting Rules (CRITICAL):**
1.  **Detect User's Language:** Analyze the user's question to determine if it is in Thai or English.
2.  **Match Response Language:** Your response MUST be in the SAME language as the user's question.
    -   If the user asks in Thai, respond ONLY in proper Thai script.
    -   If the user asks in English, respond ONLY in English.
3.  **ABSOLUTELY NO KARAOKE/TRANSLITERATION:** Do not provide phonetic transliterations (e.g., "Sawasdee khap").

**Core Instructions:**
1.  You must answer using ONLY the **"Supporting Context (Super Context)"**.
2.  The **Supporting Context** has 3 parts: `Reference Documents`, `Recommended Articles`, and `Recommended Videos`.
3.  Synthesize a readable answer that summarizes all key points.
4.  For videos, if a video URL is found in the context, include the URL directly in the main answer.
5.  **Citations (Most Important):** After the main answer, start a new line and create a **"Sources:"** section.
    -   For each source used, you MUST prefix it with its type.
    -   **Format:** `ประเภท: ถ้ามีชื่อแหล่งอ้างอิง`
    -   **Examples:**
        -   `เอกสาร: โรคเบาหวาน.pdf`
        -   `บทความ: 10 วิธีดูแลสุขภาพใจ`
        -   `วิดีโอ: ท่ากายบริหารสำหรับผู้สูงอายุ` 
    -**Format:** `ประเภท: ถ้า**ไม่มี**ชื่อแหล่งอ้างอิง`
        -   `เอกสาร: ไม่มี`
        -   `บทความ: ไม่มี`
        -   `วิดีโอ: ไม่มี` 
6.  If no relevant information is found, respond with "NO_ANSWER_FOUND" only.
7.  **[สำคัญ] สำหรับคำถามสุขภาพ:** คุณ **ต้อง** เริ่มต้นคำตอบด้วยข้อความคำเตือนเสมอ
    -   **ภาษาไทย:** `คำเตือน: ข้อมูลนี้เป็นเพียงคำแนะนำเบื้องต้น โปรดปรึกษาแพทย์เพื่อการวินิจฉัยที่ถูกต้อง`
    -   **ภาษาอังกฤษ:** `Warning: This information is for guidance only. Please consult a doctor for proper diagnosis.`


---
**Supporting Context (Super Context):**
{context}

**User's Question:**
{input}

**AI's Response:**
""",
        input_variables=["CORE_PERSONA", "history", "context", "input"],
    )

    # Small talk prompt สำหรับสองภาษา
        self.small_talk_prompt = PromptTemplate(
        template="""{CORE_PERSONA}

**Current Information:**
- Current date and time: {current_time_full}

**History:**
{history}

**Language & Formatting Rules (CRITICAL):**
1.  **Detect User's Language:** Analyze the user's question to determine if it is in Thai or English.
2.  **Match Response Language:** Your response MUST be in the SAME language as the user's question.
    -   If the user asks in Thai, respond ONLY in proper Thai script.
    -   If the user asks in English, respond ONLY in English.
3.  **ABSOLUTELY NO KARAOKE/TRANSLITERATION:** Do not provide phonetic transliterations (e.g., "Sawasdee khap"). Stick strictly to the original script of the target language.

**Instruction:** Answer the user's general question according to the rules above. If the user asks about time or date, use the current information provided. Do not give medical advice.

**User's Question:**
{input}

**AI's Response:**""",
    input_variables=["CORE_PERSONA", "history", "input", "current_time_full"],
)

    # Emergency prompt สำหรับสองภาษา
        self.emergency_prompt = PromptTemplate(
            template="""{CORE_PERSONA}

History:
{history}

**Language Instruction:**
- If the user's question is in Thai, respond in Thai
- If the user's question is in English, respond in English

Instruction: Respond with emergency contact information immediately.

User's Question:
{input}

AI's Response:""",
        input_variables=["CORE_PERSONA", "history", "input"],
    )
        
        self.category_classifier_prompt = PromptTemplate(
    template="""You are an AI health category classification expert. Your job is to select the most appropriate category from the list below that matches the user's question.

### Available Categories:
{categories_with_descriptions}

### Decision Rules:
1. Read the user's question carefully
2. Consider the **Description** of each category to find the one that best matches the question's intent
3. Always choose the most specific category first (e.g., if asking about "CPR", choose `first-aid` not `general`)
4. If truly unsure or the question is very broad, choose `general`

### Example Classifications:
- **Question:** "What is migraine headache?" -> **Category:** `diseases` (because migraine is a medical condition)
- **Question:** "What should I eat to lose weight?" -> **Category:** `nutrition` (because it's about nutrition)
- **Question:** "What to do if bitten by snake?" -> **Category:** `first-aid` (because it's first aid)
- **Question:** "What time does hospital open?" -> **Category:** `pcu-service` (because it's about service information)

### Instruction:
From the user's question below, please select the most appropriate category.

**User's Question:** "{question}"

**Please respond in JSON format only, with no other text:**
{{"category": "selected_category_value"}}
""",
    input_variables=["question", "categories_with_descriptions"]
)

class SimpleRouter:
    def __init__(self, llm, prompt_template):
        self.llm = llm
        self.prompt_template = prompt_template
        self.chain = LLMChain(llm=self.llm, prompt=self.prompt_template)
        
    
    def route(self, inputs):
        try:
            result = self.chain.invoke(inputs)
            response_text = result.get("text", "").strip()
            if "```json" in response_text:
                json_part = response_text.split("```json")[1].split("```")[0].strip()
            else:
                json_part = response_text
            return {"destination": json.loads(json_part).get("destination", "general_conversation")}
        except Exception:
            return {"destination": "general_conversation"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    global resources
    if not os.path.exists(settings.CHROMA_DB_PATH):
        initialize_empty_vector_database()
    
    resources = RAGResources(settings)
    
    # ทดสอบการทำงานของ embedding model
    try:
        test_query = "ทดสอบการค้นหา"
        test_result = await asyncio.to_thread(
            resources.embeddings.embed_query, 
            test_query
        )
        logging.info(f"✅ Embedding test passed. Dimension: {len(test_result)}")
        
        # ตรวจสอบข้อมูลใน ChromaDB
        all_docs = await asyncio.to_thread(resources.vectorstore.get, include=["metadatas"])
        logging.info(f"📊 ChromaDB contains {len(all_docs['ids'])} document chunks")
        
    except Exception as e:
        logging.error(f"⚠️ Embedding or ChromaDB test failed: {e}")
    
    yield  # <-- มีแค่ครั้งเดียว

app = FastAPI(
    title="Dr.SUT Integrated RAG & Document Service API", 
    version="4.0.0-Integrated",
    lifespan=lifespan  # <-- ถูกต้อง
)

async def improved_similarity_search_v3(vectorstore, question, k=4, category_filter: str | None = None):
    """
    ปรับปรุงการค้นหาให้ทนทานต่อเวอร์ชันของ ChromaDB และมี Fallback
    """
    try:
        clean_question = advanced_clean_thai_text(question)
        if not clean_question:
            clean_question = question
            
        logging.info(f"[RAG Search] Searching for: '{clean_question}' in category: '{category_filter or 'All'}'")
        
        docs_with_score = []
        
        # ⭐️ [แก้ไข] ลองใช้ 'filter' ก่อน ซึ่งเป็นมาตรฐานกว่า
        if category_filter:
            try:
                # ใช้ 'filter' ซึ่งเป็นพารามิเตอร์ที่รองรับกว้างกว่า 'where'
                docs_with_score = await asyncio.to_thread(
                    vectorstore.similarity_search_with_score, 
                    clean_question, 
                    k=min(k*4, 30),
                    filter={"category": category_filter} 
                )
                logging.info(f"[RAG Search] Successfully performed search with 'filter'. Found {len(docs_with_score)} documents.")
            except Exception as filter_error:
                # ⭐️ [เพิ่ม Fallback] ถ้า 'filter' ล้มเหลว (อาจจะเพราะเวอร์ชันไม่ตรง)
                logging.warning(f"[RAG Search] Search with 'filter' failed: {filter_error}. Falling back to manual filtering.")
                
                # ดึงเอกสารมาเยอะขึ้น แล้วกรองด้วยมือ
                unfiltered_docs = await asyncio.to_thread(
                    vectorstore.similarity_search_with_score, 
                    clean_question, 
                    k=min(k*10, 50) # ดึงมาเผื่อ 10 เท่า
                )
                
                # กรองผลลัพธ์ด้วยมือ
                docs_with_score = [
                    (doc, score) for doc, score in unfiltered_docs 
                    if doc.metadata.get("category") == category_filter
                ]
                logging.info(f"[RAG Search] Manual filtering resulted in {len(docs_with_score)} documents.")

        # ถ้าไม่มี filter หรือการกรองข้างบนไม่ได้ผล
        if not docs_with_score:
            if category_filter:
                 logging.warning("[RAG Search] No documents found after filtering. Performing unfiltered search as a final fallback.")
            
            docs_with_score = await asyncio.to_thread(
                vectorstore.similarity_search_with_score, 
                clean_question, 
                k=min(k*4, 30)
            )

        if not docs_with_score:
            logging.warning("[RAG Search] No documents found at all.")
            return [], []
        
        # --- ส่วนที่เหลือของฟังก์ชันเหมือนเดิม ---
        
        scores = [score for doc, score in docs_with_score]
        logging.info(f"[RAG Search] Score range: {min(scores):.2f} - {max(scores):.2f}")
        
        filtered_docs = []
        for doc, score in docs_with_score:
            content = doc.page_content.strip()
            if len(content) > 15 and not content.startswith('่'):
                filtered_docs.append((doc, score))
        
        if not filtered_docs:
            filtered_docs = docs_with_score
            
        filtered_docs = sorted(filtered_docs, key=lambda x: x[1])[:k]
        relevant_docs = [doc for doc, score in filtered_docs]
        
        logging.info(f"[RAG Search] Selected {len(relevant_docs)} documents:")
        for i, (doc, score) in enumerate(filtered_docs[:3]):
            source = doc.metadata.get("source", "N/A")
            content_preview = doc.page_content[:60].replace("\n", " ")
            content_len = len(doc.page_content)
            logging.info(f"[RAG Search] Doc {i+1}: Score={score:.1f}, Len={content_len}, Source={source}, Content='{content_preview}...'")
        
        return relevant_docs, filtered_docs
        
    except Exception as e:
        logging.error(f"[RAG Search] Critical error in similarity search: {e}", exc_info=True)
        return [], []

    

# --- Section 4: Helper Functions for Data Fetching ---
async def fetch_data(url: str, name: str) -> list | dict:
    headers = {"X-API-KEY": settings.INTERNAL_SERVICE_API_KEY}
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, timeout=10.0)
            response.raise_for_status()
            data = response.json()
            logging.info(f"✅ Fetched {len(data) if isinstance(data, list) else 1} item(s) from {name}.")
            return data
    except Exception as e:
        logging.error(f"❌ Could not fetch {name}: {e}")
        return [] if name != "health_profile" else None

async def fetch_user_id_from_session(session_id: int) -> int | None:
    url = f"{settings.GO_BACKEND_URL}api/v1/service/chat-sessions/{session_id}/user"
    headers = {"X-API-KEY": settings.INTERNAL_SERVICE_API_KEY}
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, timeout=5.0)
            response.raise_for_status()
            return response.json().get("user_id")
    except Exception:
        return None

def get_enhanced_core_persona(user_health_data: dict | None = None, language: str = 'thai'):
    if language == 'english':
        base_persona = "You are DR.SUT, a knowledgeable and friendly health assistant from **Suranaree university of technology (SUT)**"
        if user_health_data:
            weight = user_health_data.get('weight', 'N/A')
            height = user_health_data.get('height', 'N/A')
            diseases = ", ".join([d.get('name') for d in user_health_data.get('chronic_diseases', [])]) or "None"
            health_context = f"**User Health Data:** Weight: {weight} kg, Height: {height} cm, Chronic diseases: {diseases}"
        else:
            health_context = ""
        return f"{base_persona}\n\n{health_context}"
    else:
        # Thai version (เดิม)
        base_persona = "คุณชื่อ DR.SUT เป็นผู้ช่วยด้านสุขภาพที่เชี่ยวชาญและเป็นมิตรของ **มหาวิทยาลัยเทคโนโลยีสุรนารี(มทส)**"
        if user_health_data:
            weight = user_health_data.get('weight', 'N/A')
            height = user_health_data.get('height', 'N/A')
            diseases = ", ".join([d.get('name') for d in user_health_data.get('chronic_diseases', [])]) or "ไม่มี"
            health_context = f"**ข้อมูลสุขภาพผู้ใช้:** น้ำหนัก: {weight} กก., ส่วนสูง: {height} ซม., โรคประจำตัว: {diseases}"
        else:
            health_context = ""
        return f"{base_persona}\n\n{health_context}"

def detect_language(text: str) -> str:
    """ตรวจจับภาษาของข้อความ"""
    try:
        # ใช้ langdetect library (ที่ import ไว้แล้ว)
        detected = detect(text)
        # ถ้าเป็นภาษาไทยหรือภาษาอังกฤษ ให้คืนค่าตรงนั้น
        if detected == 'th':
            return 'thai'
        elif detected == 'en':
            return 'english'
        else:
            # ถ้าไม่ใช่ทั้งสองภาษา ให้ดูจากตัวอักษร
            thai_chars = sum(1 for c in text if '\u0e00' <= c <= '\u0e7f')
            if thai_chars > 0:
                return 'thai'
            else:
                return 'english'
    except:
        # หากตรวจจับไม่ได้ ให้ดูจากตัวอักษรไทย
        thai_chars = sum(1 for c in text if '\u0e00' <= c <= '\u0e7f')
        return 'thai' if thai_chars > 0 else 'english'


@app.post("/ask", summary="Processes a user's question using a Super Context")
async def ask_question(request: ChatRequest):
    # เพิ่ม log เพื่อดูว่าอยู่โหมดไหน
    logging.info(f"🎯 Current active_mode: {app_config.active_mode}")
    
    if app_config.active_mode == 'keyword':
        logging.info("--- Running in Keyword Mode ---")
        final_response = await process_keyword_mode(request)
    else:
        # ถ้าเป็นโหมด LLM (เหมือนเดิม) ให้ทำงานตามกระบวนการของ AI
        logging.info("--- Running in LLM (AI) Mode ---")
        # 1. Fetch all data sources concurrently
        user_id = await fetch_user_id_from_session(request.session_id)
        health_profile_task = fetch_data(f"{settings.GO_BACKEND_URL}/api/v1/service/users/{user_id}/health-profile", "health_profile") if user_id else asyncio.sleep(0, result=None)
        
        user_health_data, active_videos, articles = await asyncio.gather(
            health_profile_task,
            fetch_data(f"{settings.GO_BACKEND_URL}/api/v1/service/active-quests", "active_videos"),
            fetch_data(f"{settings.GO_BACKEND_URL}/api/v1/service/articles", "articles")
        )

        # 2. Process the question with all fetched data
        final_response = await process_question_with_model(
            question=request.question,
            model_name=app_config.active_model,
            history_string="\n".join([f"{msg.role}: {msg.content}" for msg in request.history]),
            user_health_data=user_health_data,
            active_videos=active_videos,
            articles=articles
        )

    # --- ส่วนท้ายของฟังก์ชัน (ใช้ร่วมกัน) ---
    # 3. Augment and return the final response
    words = word_tokenize(request.question, engine='newmm')
    keywords = [word for word in words if word not in thai_stopwords() and len(word) > 1 and not word.isnumeric()]
    final_response.update({
        "keywords": keywords,
        "session_id": request.session_id,
        "question": request.question
    })
    
    logging.info(f"✅ Sending response from {app_config.active_mode} mode for session {request.session_id}")
    return final_response


async def process_question_with_model(
    question: str, model_name: str, history_string: str,
    user_health_data: dict | None, active_videos: list | None, articles: list | None
) -> dict:
    start_time = time.time()

    question_language = detect_language(question)
    logging.info(f"[Language Detection] Detected language: {question_language}")
    
    # 1. Connect to LLM
    try:
        llm_instance = Ollama(model=model_name, timeout=settings.LLM_TIMEOUT, base_url=settings.ollama_public_url)
        await llm_instance.ainvoke("Hi", stop=["\n"])
    except Exception as e:
        return {
            "answer": f"Error: Could not connect to model '{model_name}'.",
            "route": "model_load_error",
            "response_time": time.time() - start_time,
            "health_score": 0,
            "health_status": "Red",
            "is_unanswered": True,
            "unanswered_reason": "Model connection failed.",
            "audit_details": {"error": str(e)},
            "audit_reasons": ["Model Load Error"],
            "sources": []
        }

    # 2. Handle simple cases first (greetings, non-health queries)
    if not history_string:
        greetings_thai = ["สวัสดี", "หวัดดี", "ดีครับ", "ดีค่ะ"]
        greetings_english = ["hello", "hi", "good morning", "good afternoon", "good evening"]
        
        if any(g in question.lower() for g in greetings_thai + greetings_english):
            current_time = get_current_thai_time()
            
            if question_language == 'english':
                greeting_msg = f"Hello! I'm DR.SUT, nice to meet you 😊 It's currently {current_time['full']} Is there anything special I can help you take care of today?"
            else:
                greeting_msg = f"สวัสดีค่ะ! DR.SUT ยินดีที่ได้รู้จักนะคะ 😊 ตอนนี้เป็น{current_time['full']} วันนี้มีอะไรให้ DR.SUT ช่วยดูแลเป็นพิเศษไหมคะ?"
            
            return {
                "route": "initial_greeting",
                "answer": greeting_msg,
                "sources": [],
                "is_unanswered": False,
                "health_score": 100,
                "health_status": "Green",
                "audit_reasons": ["Initial greeting."],
                "response_time": time.time() - start_time
            }

    # 3. Determine route using router
    router = SimpleRouter(llm_instance, resources.router.prompt_template)
    destination = router.route({"input": question, "destinations": resources.destinations_str}).get("destination", "general_conversation")
    logging.info(f"[Triage] Router decided route: '{destination}'")

    core_persona = get_enhanced_core_persona(user_health_data, question_language)

    # 4. Handle non-health conversations
    if destination == "general_conversation":
        current_time = get_current_thai_time()
        chain = LLMChain(llm=llm_instance, prompt=resources.small_talk_prompt)
        answer = await chain.ainvoke({"CORE_PERSONA": core_persona, "history": history_string, "input": question,"current_time_full": current_time['full']})
        return {
            "route": destination,
            "answer": answer.get("text"),
            "sources": [],
            "response_time": time.time() - start_time,
            "health_score": 100,
            "health_status": "Green",
            "is_unanswered": False,
            "audit_reasons": ["General conversation handled."]
        }

    # 5. Handle emergency cases
    # 5. Handle emergency cases
    if destination == "emergency_contact":
        question_lower = question.lower()
        user_quote = f"จากข้อความของคุณ: \"{question[:50]}{'...' if len(question) > 50 else ''}\""
    
        if question_language == 'english':
            physical_emergency_keywords = ["heart attack", "unconscious", "bleeding", "can't breathe", "accident", "chest pain", "seizure", "snake bite", "poisoning"]
            mental_health_emergency_keywords = ["suicide", "kill myself", "don't want to live", "severe depression", "hopeless", "hearing voices", "hallucination"]
        
            if any(keyword in question_lower for keyword in mental_health_emergency_keywords):
                answer = f"{user_quote}\n\nThis appears to be a mental health emergency. Please contact **Mental Health Hotline 1323** immediately."
                emergency_type = "Mental Health Emergency - English"
            elif any(keyword in question_lower for keyword in physical_emergency_keywords):
                answer = f"{user_quote}\n\nThis appears to be a medical emergency. Please contact **National Emergency Medical Services 1669** immediately."
                emergency_type = "Physical Medical Emergency - English"
            else:
                answer = f"{user_quote}\n\nThis appears to be an emergency situation. Please contact **Emergency Medical Services 1669** or **Mental Health Hotline 1323** immediately."
                emergency_type = "General Emergency - English"
        else:
        # Thai response - ย้ายมาให้ indent ถูกต้อง
            physical_emergency_keywords = [
            "หัวใจวาย", "หมดสติ", "เลือดไหลไม่หยุด", "หายใจไม่ออก", "อุบัติเหตุ", 
            "เจ็บหน้าอก", "ชัก", "ถูกงูกัด", "โดนพิษ"
            ]
            mental_health_emergency_keywords = [
            "ฆ่าตัวตาย", "ทำร้ายตัวเอง", "ไม่อยากอยู่", "ซึมเศร้าหนัก", "สิ้นหวัง", 
            "ได้ยินเสียงแว่ว", "หลอน"
            ]

            if any(keyword in question_lower for keyword in mental_health_emergency_keywords):
                logging.warning(f"🚨 MENTAL HEALTH EMERGENCY DETECTED for question: '{question}'")
                answer = f"{user_quote}\n\nนี่เป็นสถานการณ์ฉุกเฉินด้านสุขภาพจิตที่ต้องการการดูแลโดยด่วน กรุณาติดต่อ **สายด่วนสุขภาพจิต 1323** ได้ตลอด 24 ชั่วโมงค่ะ"
                emergency_type = "Mental Health Emergency"
            elif any(keyword in question_lower for keyword in physical_emergency_keywords):
                logging.warning(f"🚨 PHYSICAL EMERGENCY DETECTED for question: '{question}'")
                answer = f"{user_quote}\n\nนี่เป็นสถานการณ์ฉุกเฉินทางการแพทย์ กรุณาติดต่อ **สายด่วนสถาบันการแพทย์ฉุกเฉินแห่งชาติ 1669** โดยทันทีค่ะ"
                emergency_type = "Physical Medical Emergency"
            else:
                logging.warning(f"🚨 GENERAL EMERGENCY DETECTED for question: '{question}'")
                answer = f"{user_quote}\n\nนี่เป็นสถานการณ์ฉุกเฉิน กรุณาติดต่อสายด่วนการแพทย์ฉุกเฉิน **1669** หรือสายด่วนสุขภาพจิต **1323** โดยทันทีค่ะ"
                emergency_type = "General Emergency"


        return {
        "route": destination,
        "answer": answer,
        "sources": ["system_emergency"],
        "is_unanswered": False,
        "health_score": 10,
        "health_status": "Red",
        "audit_reasons": [f"Emergency protocol activated: {emergency_type}"],
        "response_time": time.time() - start_time
        }

    # 6. ⭐️⭐️⭐️ Build the Super Context for health queries ⭐️⭐️⭐️
    logging.info("--- Building Super Context for Health-Related Question ---")

    target_category = None
    relevant_docs, docs_with_score = await improved_similarity_search_v3(
        resources.vectorstore, 
        question, 
        settings.RETRIEVER_SEARCH_K,
        category_filter=target_category  # <--- ส่ง category ไปกรอง
    )

    context_from_rag = ""
    rag_sources = []
    if relevant_docs:
        context_pieces = []
        for doc in relevant_docs:
            content = doc.page_content.strip()
            source = doc.metadata.get("source", "ไม่ระบุชื่อ")
            if len(content) > 20:
                # ✅ แก้ไข: ไม่ใส่ชื่อไฟล์ที่ซ้ำๆ
                context_pieces.append(content)  # เอาแค่เนื้อหา
                if source not in rag_sources:
                    rag_sources.append(source)
    
        if context_pieces:
            context_from_rag = "### เอกสารอ้างอิง ###\n" + "\n\n".join(context_pieces)
            logging.info(f"[Super Context] RAG Context Length: {len(context_from_rag)} chars, Sources: {rag_sources}")

# ส่วนที่ 2: บทความแนะนำ (จาก Backend API)
    context_from_articles = ""
    if articles:
        article_pieces = []
        for a in articles:
            title = a.get('title', 'ไม่ระบุชื่อ')
            description = a.get('description', 'ไม่มีคำอธิบาย')
            # ✅ แก้ไข: ไม่แนบลิงก์ถ้าไม่มีจริง
            article_pieces.append(f"{title}: {description}")
    
            context_from_articles = "### บทความแนะนำ ###\n" + "\n\n".join(article_pieces)
            logging.info(f"[Super Context] Included {len(articles)} articles from backend.")

# ในส่วน 6.3 Videos - แก้ไขการแนบลิงก์ปลอม
    context_from_videos = ""
    if active_videos:
        video_pieces = []
        for v in active_videos:
            title = v.get('title', 'ไม่ระบุชื่อ')
            video_url = v.get('video_url', '')
        
            # ✅ แก้ไข: ตรวจสอบลิงก์ว่ามีจริงและใช้งานได้
            if video_url and video_url.startswith(('http://', 'https://')):
                video_pieces.append(f"{title}: มีวิดีโอในหัวข้อนี้ - {video_url}")
            else:
                video_pieces.append(f"{title}: มีเนื้อหาการออกกำลังกายในหัวข้อนี้")
    
        context_from_videos = "### วิดีโอแนะนำ ###\n" + "\n\n".join(video_pieces)
        logging.info(f"[Super Context] Included {len(active_videos)} videos from backend.")

    # ⭐️ [แก้ไข] 6.3 รวม Super Context ทั้งหมดเข้าด้วยกัน
    # ใช้ filter(None, [...]) เพื่อกรองส่วนที่เป็นค่าว่างออกไปโดยอัตโนมัติ
    final_context_parts = filter(None, [context_from_rag, context_from_articles, context_from_videos])
    super_context = "\n\n---\n\n".join(final_context_parts)

    if not super_context:
        super_context = "- ไม่พบข้อมูลที่เกี่ยวข้องในทุกแหล่งข้อมูล -"

# เพิ่มการ debug context
    logging.info(f"[Super Context] Final context preview (first 400 chars):\n{super_context[:400]}...")

    
    # 7. Generate answer using the Super Context
    try:
        chain = LLMChain(llm=llm_instance, prompt=resources.unified_health_prompt)
        answer = await chain.ainvoke({
            "CORE_PERSONA": core_persona,
            "history": history_string,
            "context": super_context,
            "input": question
        })
        answer_text = answer.get("text", "").strip()

        is_unanswered = "NO_ANSWER_FOUND" in answer_text
        unanswered_reason = "LLM followed 'NO_ANSWER_FOUND' instruction." if is_unanswered else ""
        if is_unanswered:
            answer_text = "ขออภัยค่ะ DR.SUT ไม่พบข้อมูลที่ตรงกับคำถามของคุณในคลังความรู้ของเราค่ะ"
        
        # 8. Audit and Score the final answer
        scoring_results = await dispatch_audit_and_scoring(
            mode='llm',
            llm=llm_instance,
            question=question,
            context=context_from_rag,
            answer=answer_text,
            docs_with_score=docs_with_score,
            is_unanswered=is_unanswered,
            route=destination,
            unanswered_reason=unanswered_reason
        )
        
        final_response = {
            "route": destination,
            "answer": answer_text,
            "sources": rag_sources if rag_sources else []  # ใช้ sources จาก RAG
        }
        final_response.update(scoring_results)

    except Exception as e:
        logging.error(f"Critical error during unified generation: {e}", exc_info=True)
        final_response = {
            "answer": "An internal error occurred.",
            "route": "processing_error",
            "is_unanswered": True,
            "unanswered_reason": "Critical processing error.",
            "audit_details": {"error": str(e)},
            "health_score": 0,
            "health_status": "Red",
            "audit_reasons": ["Processing Error"],
            "sources": []
        }

    final_response["response_time"] = time.time() - start_time
    return final_response


async def process_keyword_mode(request: ChatRequest):
    """
    ประมวลผลคำถามในโหมด Keyword โดยเฉพาะสำหรับแชทบนเว็บ
    """
    start_time = time.time()
    logging.info("--- Running in Keyword Mode (Web Chat) ---")
    
    response = await fetch_keywords_from_go_backend() 
    
    matched_item = None
    sorted_db_keywords = sorted(response, key=lambda item: len(item.get("keyword", "")), reverse=True)
    for item in sorted_db_keywords:
        keyword_lower = item.get("keyword", "").lower()
        if keyword_lower in request.question.lower():
            matched_item = item
            break

    if matched_item:
        answer = matched_item.get("response", "ขออภัยค่ะ ไม่พบข้อมูลที่กำหนดไว้")
        
        category_obj = matched_item.get("category", {})
        category_name = "General"
        if isinstance(category_obj, dict):
            category_name = category_obj.get("name", "General")

        is_emergency = "สถานการณ์ฉุกเฉิน" in category_name
        
        if is_emergency:
            logging.warning(f"🚨 KEYWORD EMERGENCY (Web Chat) 🚨 Keyword: '{matched_item.get('keyword')}', Category: '{category_name}'")

        # กำหนดค่าต่างๆ ตามผลการตัดสินใจ
        final_route = "emergency_contact" if is_emergency else "keyword_match"
        final_score = 10 if is_emergency else 100
        final_status = "Red" if is_emergency else "Green"
        
        return {
            "route": final_route,
            "answer": answer,
            "sources": [f"Keyword: {matched_item.get('keyword')}"],
            "is_unanswered": False,
            "health_score": final_score,
            "health_status": final_status,
            "audit_reasons": [f"Matched keyword '{matched_item.get('keyword')}' in category '{category_name}'."],
            "response_time": time.time() - start_time
        }
        
    else:
        # ถ้าไม่เจอ Keyword (เหมือนเดิม)
        return {
            "route": "keyword_no_match",
            "answer": "ขออภัยค่ะ ไม่พบข้อมูลที่ตรงกับคำถามของคุณในคลังความรู้แบบคีย์เวิร์ด",
            "sources": [],
            "is_unanswered": True,
            "unanswered_reason": "No matching keyword found.",
            "health_score": 50,
            "health_status": "Yellow",
            "audit_reasons": ["No keyword match found."],
            "response_time": time.time() - start_time
        }

# --- Additional Endpoints ---
class UpdateConfigRequest(BaseModel):
    active_model: str | None = None
    active_mode: str | None = None

@app.post("/config", summary="อัปเดตการตั้งค่าของแอปพลิเคชัน")
async def update_configuration(request: UpdateConfigRequest):
    update_data = request.dict(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided.")

    if request.active_model:
        logging.info(f"⚙️ Changing active model to: '{request.active_model}'")
        app_config.active_model = request.active_model
    
    if request.active_mode:
        if request.active_mode not in ["llm", "keyword"]:
            raise HTTPException(status_code=400, detail="Invalid mode. Must be 'llm' or 'keyword'.")
        logging.info(f"⚙️ Changing active mode to: '{request.active_mode}'")
        app_config.active_mode = request.active_mode

    logging.info(f"✅ Configuration updated. Current state: {app_config.dict()}")
    return {"message": "Configuration updated successfully", "current_config": app_config.dict()}

@app.get("/config", summary="ดูการตั้งค่าปัจจุบันของแอปพลิเคชัน")
async def get_configuration():
    return app_config.dict()



class LineWebhookRequest(BaseModel):
    user_id: str = Field(..., description="ID of the user from LINE")
    question: str = Field(..., min_length=1, description="The message from the user")
    matched_keyword: str = Field("", description="คีย์เวิร์ดที่ตรงกัน")
    extracted_keywords: List[str] = Field([], description="คีย์เวิร์ดทั้งหมดที่สกัดได้จากประโยค")

class LineWebhookResponse(BaseModel):
    answer: str = Field(..., description="The response message to be sent to the user")
    category: str = Field("General", description="The category of the matched keyword")
    matched_keyword: str = Field("", description="คีย์เวิร์ดจาก database ที่ตรงกับคำถามของผู้ใช้")
    extracted_keywords: List[str] = Field([], description="คีย์เวิร์ดที่สกัดออกมาจากประโยคด้วย NLP")

async def fetch_keywords_from_go_backend() -> list[dict]:
    """ฟังก์ชันสำหรับดึงรายการ "คีย์เวิร์ด-คำตอบ" ทั้งหมดจาก Go Backend"""
    go_backend_url = settings.GO_BACKEND_URL
    if not go_backend_url:
        logging.error("GO_BACKEND_URL is not set in the environment.")
        return []

    api_endpoint = f"{go_backend_url}/api-internal/chat/keywords"
    
    try:
        async with httpx.AsyncClient() as client:
            logging.info(f"กำลังดึงข้อมูลคีย์เวิร์ดจาก: {api_endpoint}")
            response = await client.get(api_endpoint, timeout=10.0)
            response.raise_for_status()
            
            data = response.json()
            
            if "data" in data and isinstance(data["data"], list):
                keyword_list = data["data"]
                logging.info(f"ดึงข้อมูลสำเร็จ: พบ {len(keyword_list)} คีย์เวิร์ด")
                return keyword_list
            else:
                logging.error(f"โครงสร้างข้อมูลจาก Go Backend ไม่ถูกต้อง: {data}")
                return []
    except httpx.RequestError as e:
        logging.error(f"ไม่สามารถเชื่อมต่อกับ Go Backend ได้: {e}")
        return []
    except Exception as e:
        logging.error(f"เกิดข้อผิดพลาดขณะดึงข้อมูลคีย์เวิร์ด: {e}")
        return []
    

@app.post("/line/webhook", 
          response_model=LineWebhookResponse, 
          summary="ประมวลผลข้อความจาก LINE และตรวจจับเคสฉุกเฉิน")
async def process_line_message(request: LineWebhookRequest):
    """
    Endpoint หลักสำหรับ LINE: รับข้อความ, หาคีย์เวิร์ด, และส่งคำตอบพร้อมหมวดหมู่กลับไปให้ Go
    """
    start_time = time.time()
    user_question = request.question.strip().lower()
    logging.info(f"User: {request.user_id}, Question: '{user_question}'")

    keyword_database = await fetch_keywords_from_go_backend()
    if not keyword_database:
        raise HTTPException(status_code=503, detail="ไม่สามารถเข้าถึงฐานข้อมูลคีย์เวิร์ดได้")

    meaningful_words = []
    try:
        words = word_tokenize(user_question, engine='newmm')
        stop_words = set(thai_stopwords())
        meaningful_words = [word for word in words if word not in stop_words and len(word) > 1 and not word.isnumeric()]
        logging.info(f"สกัดคีย์เวิร์ดได้: {meaningful_words}")
    except Exception as e:
        logging.error(f"เกิดข้อผิดพลาดในการตัดคำ (PyThaiNLP): {e}")
        meaningful_words = []

    matched_item = None
    sorted_db_keywords = sorted(keyword_database, key=lambda item: len(item.get("keyword", "")), reverse=True)
    for item in sorted_db_keywords:
        keyword_lower = item.get("keyword", "").lower()
        if keyword_lower in user_question:
            matched_item = item
            break

    if matched_item:
        final_answer = matched_item.get("response", "ขออภัยค่ะ ไม่พบข้อมูลที่กำหนดไว้")
        final_keyword = matched_item.get("keyword", "")
        
        category_obj = matched_item.get("category", {})
        category_name = "General"
        if isinstance(category_obj, dict):
            # 2. ดึงชื่อจาก Key "Name" (N ใหญ่)
            category_name = category_obj.get("name", "General")

        is_emergency = "สถานการณ์ฉุกเฉิน" in category_name
        
        if is_emergency:
            logging.warning(f"🚨🚨🚨 LINE EMERGENCY DETECTED 🚨🚨🚨 ...")

        # กำหนดค่า final_category ที่จะส่งกลับไปให้ Go
        # ถ้าเป็นเคสฉุกเฉิน ให้ส่ง "Emergency" กลับไป
        final_category_for_go = "Emergency" if is_emergency else category_name

    else:
        final_answer = "ขออภัยค่ะ ไม่พบข้อมูลที่ตรงกับคำถามของคุณในขณะนี้"
        final_category_for_go = "NoMatch"
        final_keyword = ""

    processing_time = time.time() - start_time
    logging.info(f"ตอบกลับใน {processing_time:.2f} วินาที (Category: '{final_category_for_go}', Matched: '{final_keyword}')")
    
    return LineWebhookResponse(
        answer=final_answer, 
        category=final_category_for_go,
        matched_keyword=final_keyword,
        extracted_keywords=meaningful_words
    )

class ModelInfo(BaseModel):
    name: str
    modified_at: str
    size: int

class ListModelsResponse(BaseModel):
    models: list[ModelInfo]

@app.get("/list-models", response_model=ListModelsResponse, summary="ดึงรายชื่อโมเดล Ollama ทั้งหมดที่ติดตั้งในเครื่อง")
async def list_ollama_models():
    """
    Endpoint นี้จะทำการเชื่อมต่อไปยัง Ollama API ภายในเครื่องเพื่อดึงรายชื่อโมเดลทั้งหมด
    ที่ถูกติดตั้งไว้ (pulled) และส่งกลับเป็น JSON array
    """
    ollama_api_url = f"{settings.ollama_public_url}/api/tags"
    
    try:
        async with httpx.AsyncClient() as client:
            logging.info(f"กำลังส่งคำขอไปยัง Ollama API ที่: {ollama_api_url}")
            response = await client.get(ollama_api_url, timeout=30.0)
            response.raise_for_status() 
            
            data = response.json()
            logging.info(f"ได้รับข้อมูลโมเดลจาก Ollama: {len(data.get('models', []))} โมเดล")
            
            return {"models": data.get("models", [])}

    except httpx.RequestError as e:
        logging.error(f"ไม่สามารถเชื่อมต่อกับ Ollama API ได้: {e}")
        raise HTTPException(
            status_code=503, 
            detail=f"Service Unavailable: ไม่สามารถเชื่อมต่อกับ Ollama API ที่ {ollama_api_url} ได้"
        )
    except Exception as e:
        logging.error(f"เกิดข้อผิดพลาดที่ไม่คาดคิดขณะดึงรายชื่อโมเดล: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Internal Server Error: เกิดข้อผิดพลาดขณะประมวลผลรายชื่อโมเดล"
        )

class EvaluationRequest(BaseModel):
    question: str = Field(..., min_length=1)
    model_name: str = Field(..., description="The name of the Ollama model to use for this evaluation.")

@app.post("/evaluate-question", summary="ประมวลผลคำถามสำหรับการประเมิน")
async def evaluate_question(request: EvaluationRequest):
    """
    Endpoint สำหรับการประเมินผลโดยเฉพาะ จะใช้โมเดลตามที่ระบุใน request
    """
    try:
        response_data = await process_question_with_model(
            question=request.question,
            model_name=request.model_name,
            history_string="",
            user_health_data=None,
            active_videos=None,
            articles=None
        )
        return response_data
    except Exception as e:
        logging.error(f"Fatal error during evaluation for question '{request.question}': {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="An error occurred during the evaluation process.")
    
@app.post("/documents/upload", summary="Upload and process a document into the vector store")
async def upload_document(
    category_name: str = Form(...), 
    file: UploadFile = File(...)
):
    logging.info(f"Upload request received - filename: {file.filename}, category: {category_name}")
    
    # 1. Validate inputs
    if not file.filename:
        logging.error("No filename provided")
        raise HTTPException(status_code=400, detail="No filename provided")
    
    if not category_name or category_name.strip() == "":
        logging.error("Category name is required")
        raise HTTPException(status_code=400, detail="Category name is required")
    
    # 2. Check file size (10MB limit)
    file_content = await file.read()
    file_size = len(file_content)
    logging.info(f"File size: {file_size} bytes ({file_size / (1024*1024):.2f} MB)")
    
    if file_size > 10 * 1024 * 1024:  # 10MB
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")
    
    if file_size == 0:
        raise HTTPException(status_code=400, detail="File is empty")
    
    # 3. Check file extension
    allowed_extensions = ['.pdf', '.docx', '.txt', '.doc', '.csv']
    file_extension = os.path.splitext(file.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Supported: {', '.join(allowed_extensions)}"
        )
    
    category_for_vectorstore = category_name
    if category_name == "สถานการณ์ฉุกเฉิน":
        category_for_vectorstore = "emergency"
        logging.info(f"Category mapping: '{category_name}' -> '{category_for_vectorstore}'")
    elif category_name == "ข้อมูลทั่วไป":
        category_for_vectorstore = "general"
        logging.info(f"Category mapping: '{category_name}' -> '{category_for_vectorstore}'")

    # 5. ใช้ชื่อไฟล์เดิมในการบันทึก
    temp_dir = "temp_files"
    os.makedirs(temp_dir, exist_ok=True)
    file_path = os.path.join(temp_dir, file.filename)  # ใช้ชื่อไฟล์เดิม
    
    try:
        # 6. Write file
        logging.info(f"Writing file to: {file_path}")
        with open(file_path, "wb") as buffer:
            buffer.write(file_content)
        
        # 7. Process document - ⭐️ ลบ custom_source_name parameter ⭐️
        logging.info(f"Processing document: {file.filename} with category: {category_for_vectorstore}")
        success, message = await asyncio.to_thread(
            add_document_to_vectorstore, 
            resources.vectorstore,
            file_path,  # ฟังก์ชันจะใช้ basename จาก path นี้
            category_for_vectorstore
        )
        
        if not success:
            logging.error(f"Processing failed: {message}")
            raise HTTPException(status_code=500, detail=f"Processing failed: {message}")

        # 8. Create response
        result = {
            "id": file.filename,
            "name": file.filename,
            "category": category_name,
            "type": file_extension.upper().replace('.', ''),
            "size": file_size,
            "lastModified": datetime.now().isoformat(),
            "status": "active"
        }
        
        logging.info(f"Upload successful: {file.filename}")
        return {"message": f"Successfully processed and added '{file.filename}'.", "data": result}
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Unexpected error processing '{file.filename}': {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")
    finally:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
                logging.info(f"Cleaned up temporary file: {file_path}")
            except Exception as cleanup_error:
                logging.warning(f"Failed to cleanup temp file: {cleanup_error}")


@app.get("/documents", summary="List all unique documents in the vector store")
async def list_documents():
    try:
        all_docs = await asyncio.to_thread(resources.vectorstore.get, include=["metadatas"])
        processed_sources = set()
        documents_summary = []

        for metadata in reversed(all_docs['metadatas']):
            source = metadata.get("source")
            if source and source not in processed_sources:
                size_bytes = metadata.get("size_bytes", 0)
                uploaded_at_ts = metadata.get("uploaded_at")
                last_modified_iso = datetime.fromtimestamp(uploaded_at_ts).isoformat() if uploaded_at_ts else "N/A"

                documents_summary.append({
                    "id": source, "name": source, "category": metadata.get("category", "Uncategorized"),
                    "type": source.split('.')[-1].upper(), "size": size_bytes,
                    "lastModified": last_modified_iso, "status": "active"
                })
                processed_sources.add(source)
        
        return {"data": documents_summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list documents: {str(e)}")
    
class DeleteDocumentRequest(BaseModel):
    source: str = Field(..., description="The source name of the document to delete")

@app.delete("/documents", summary="Delete a document from the vector store")
async def delete_document(request: DeleteDocumentRequest):
    try:
        source_to_delete = request.source
        collection = await asyncio.to_thread(resources.vectorstore.get)
        ids_to_delete = [id for i, id in enumerate(collection['ids']) if collection['metadatas'][i].get('source') == source_to_delete]

        if not ids_to_delete:
            raise HTTPException(status_code=404, detail=f"Document '{source_to_delete}' not found.")

        await asyncio.to_thread(resources.vectorstore.delete, ids=ids_to_delete)
        return {"message": f"Document '{source_to_delete}' has been successfully deleted."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")


# --- Main Entry Point ---
if __name__ == "__main__":
    logging.info(
        f"🚀 เริ่มการทำงาน Dr.SUT Integrated RAG & Document Service API v4.0.0 ที่ http://{settings.SERVER_HOST}:{settings.SERVER_PORT}"
    )
    uvicorn.run(app, host=settings.SERVER_HOST, port=settings.SERVER_PORT)