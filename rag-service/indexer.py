# D:\health-and-wellness\rag-service\indexer.py (เวอร์ชันแก้ไขสมบูรณ์)

import os
import shutil
import re
import time
import logging
from typing import List

# Third-party library imports
from langchain_unstructured import UnstructuredLoader
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import OllamaEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores.utils import filter_complex_metadata 
from langchain_core.documents import Document
from pydantic_settings import BaseSettings
from langchain_community.document_loaders import PyMuPDFLoader
import fitz  # PyMuPDF

class Settings(BaseSettings):
    EMBEDDING_MODEL_NAME: str = os.getenv('EMBEDDING_MODEL_NAME')
    LLM_MODEL_NAME: str = "gemma3:4b"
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

settings = Settings()
# ตั้งค่า logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

# --- 2. ฟังก์ชัน Helper ---

# ในไฟล์ indexer.py

def advanced_clean_thai_text(text: str) -> str:
    """
    ทำความสะอาดข้อความภาษาไทยแบบละเอียด โดยปรับให้เหมาะกับเอกสาร Q&A และข้อมูลทางการแพทย์
    """
    if not text or not isinstance(text, str) or not text.strip():
        return ""
    
    # 1. ลบ (cid:xxx) ที่มาจากการแปลง PDF ผิดพลาด
    text = re.sub(r'\(cid:\d+\)', '', text)
    
    # 2. [แก้ไข] อนุญาตให้มีสัญลักษณ์ที่สำคัญมากขึ้น เช่น •, –, :, /
    # เก็บภาษาไทย, อังกฤษ, ตัวเลข, เว้นวรรค, และสัญลักษณ์ที่จำเป็น
    text = re.sub(r'[^\u0E00-\u0E7F\w\s.?!,():•–\-/+]', ' ', text)
    
    # 3. จัดการกับสระและวรรณยุกต์ลอยที่อาจเกิดขึ้น
    # ลบเฉพาะตัวที่อยู่โดดเดี่ยวจริงๆ และนำหน้าด้วยช่องว่าง
    text = re.sub(r'\s[่-๋]\s', ' ', text)
    text = re.sub(r'^[่-๋]\s', ' ', text)
    
    # 4. [แก้ไข] ผ่อนปรนการลบคำสั้นๆ
    # ไม่ลบคำสั้นๆ อีกต่อไป เพราะคำย่อเช่น 'น.' หรือ 'รพ.' มีความสำคัญ
    # แต่จะเน้นการจัดระเบียบช่องว่างแทน
    
    # 5. จัดระเบียบช่องว่างและเครื่องหมายวรรคตอน
    # ทำให้ "ถาม: " และ "ตอบ: " ติดกันเสมอ
    text = re.sub(r'(ถาม|ตอบ)\s+:', r'\1:', text)
    # ทำให้ตัวเลขกับ "น." ติดกัน
    text = re.sub(r'(\d+)\s+(น\.)', r'\1\2', text)
    # ยุบช่องว่างที่ซ้ำซ้อน
    text = re.sub(r'\s{2,}', ' ', text).strip()
    # ลบการขึ้นบรรทัดใหม่ที่มากเกินไป ให้เหลือสูงสุด 2 บรรทัด
    text = re.sub(r'\n{3,}', '\n\n', text)
    
    return text



def load_and_split_document_simple(file_path: str) -> List[Document]:
    """
    Simple document loader using PyMuPDF for PDFs
    """
    logging.info(f"🔄 Loading and processing file: {file_path}")

    if not os.path.exists(file_path):
        logging.error(f"❌ File not found: {file_path}")
        return []

    try:
        if file_path.lower().endswith('.pdf'):
            # Use PyMuPDF for PDFs
            loader = PyMuPDFLoader(file_path)
        else:
            # Use UnstructuredLoader for other files with basic strategy
            loader = UnstructuredLoader(
                file_path,
                mode="elements",
                strategy="fast",
                languages=["tha", "eng"]
            )
        
        docs = loader.load()
        logging.info(f"👍 Loaded {len(docs)} document elements from file.")
        
        if not docs:
            logging.warning(f"⚠️ No content found in file: {file_path}")
            return []
            
    except Exception as e:
        logging.error(f"❌ Error loading file: {e}", exc_info=True)
        return []

    # Clean and process documents
    cleaned_docs = []
    for doc in docs:
        if not doc.page_content or not doc.page_content.strip():
            continue
            
        original_content = doc.page_content.strip()
        cleaned_content = advanced_clean_thai_text(original_content)
        
        if len(cleaned_content) >= 50 and not re.match(r'^[\d\s\W]*$', cleaned_content):
            cleaned_docs.append(Document(
                page_content=cleaned_content, 
                metadata={**doc.metadata, 'original_length': len(original_content)}
            ))
    
    logging.info(f"📝 After cleaning: {len(cleaned_docs)} valid documents")
    
    if not cleaned_docs:
        logging.warning(f"⚠️ No valid content after cleaning from file: {file_path}")
        return []
    
    # Split documents
    text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1200,  # เพิ่มขึ้น
    chunk_overlap=300,  # เพิ่ม overlap
    length_function=len,
    separators=["\n\n\n", "\n\n", "\n", ".", "!", "?", ":", ";", " "]
    )
    
    try:
        splits = text_splitter.split_documents(cleaned_docs)
        
        # Filter short chunks
        final_splits = []
        for split in splits:
            content = split.page_content.strip()
            if len(content) >= 50 and len(content.split()) >= 5:
                final_splits.append(split)
        
        logging.info(f"✅ Final result: {len(final_splits)} chunks.")
        
        # Log sample
        for i, split in enumerate(final_splits[:2]):
            logging.info(f"Sample chunk {i+1}: {len(split.page_content)} chars - '{split.page_content[:80]}...'")
        
        return final_splits
        
    except Exception as e:
        logging.error(f"❌ Error splitting documents from {file_path}: {e}", exc_info=True)
        return []

def initialize_empty_vector_database():
    """
    สร้าง Vector Database เปล่าสำหรับรับไฟล์อัพโหลด
    ฟังก์ชันนี้จะถูกเรียกจาก main.py เมื่อไม่พบ DB
    """
    logging.info("="*80)
    logging.info("🚀 Initializing Empty Vector Database...")
    logging.info("="*80)

    db_path = settings.CHROMA_DB_PATH
    if os.path.exists(db_path):
        logging.info(f"🗑️ Deleting old database at '{db_path}'...")
        shutil.rmtree(db_path)
        logging.info("✅ Old database deleted!")

    try:
        # ⭐️ [แก้ไข] สร้าง embeddings instance โดยใช้ base_url จาก settings
        logging.info(f"🔄 Creating embeddings with '{settings.EMBEDDING_MODEL_NAME}' on '{settings.ollama_public_url}'...")
        embeddings = OllamaEmbeddings(
            model=settings.EMBEDDING_MODEL_NAME,
            base_url=settings.ollama_public_url
        )
        
        # สร้าง empty vector store โดยใช้เอกสารจำลองแล้วลบทิ้ง
        dummy_doc = Document(
            page_content="init",
            metadata={"source": "system_init"}
        )
        
        vectorstore = Chroma.from_documents(
            documents=[dummy_doc], 
            embedding=embeddings, 
            persist_directory=db_path
        )
        
        collection = vectorstore.get()
        if collection['ids']:
            vectorstore.delete(ids=collection['ids'])
        
        logging.info("✅ Empty vector database initialized successfully!")
        logging.info(f"📁 Database location: {db_path}")
        
    except Exception as e:
        logging.error(f"❌ Failed to initialize vector database: {e}", exc_info=True)
        raise

def add_document_to_vectorstore(vectorstore: Chroma, file_path: str, category: str = "General") -> tuple[bool, str]:
    """
    เพิ่มเอกสารเข้า vector store ที่มีอยู่แล้ว โดยรับ vectorstore instance เข้ามาโดยตรง
    ฟังก์ชันนี้ถูกออกแบบมาให้เรียกจาก main.py เท่านั้น
    """
    try:
        if not os.path.exists(file_path):
            return False, f"File not found at path: {file_path}"
            
        file_size = os.path.getsize(file_path)
        upload_timestamp = int(time.time())
        filename = os.path.basename(file_path)
        
        logging.info(f"Processing '{filename}': Size={file_size} bytes, Category='{category}'")

        splits = load_and_split_document_simple(file_path)
        if not splits:
            return False, "No valid content found in document"
        
        filtered_splits = filter_complex_metadata(splits)
        
        logging.info(f"✨ Filtered complex metadata from {len(splits)} chunks.")

        for doc in filtered_splits:
            doc.metadata.update({
                "source": filename,
                "category": category,
                "size_bytes": file_size,
                "uploaded_at": upload_timestamp,
            })
        
        # ⭐️ [ถูกต้องแล้ว] ใช้ vectorstore ที่รับเข้ามาโดยตรง ไม่ต้องสร้างใหม่
        vectorstore.add_documents(documents=filtered_splits)
        
        logging.info(f"✅ Successfully added {len(filtered_splits)} chunks from '{filename}' to vector store")
        return True, f"Successfully added {len(filtered_splits)} chunks"
        
    except Exception as e:
        error_msg = f"Failed to add document to vector store: {e}"
        logging.error(error_msg, exc_info=True)
        return False, error_msg


# --- 3. Main Execution Block ---

if __name__ == "__main__":
    """
    เมื่อรันไฟล์นี้โดยตรง จะทำการลบและสร้าง vector database ใหม่ทั้งหมด
    """
    logging.warning("🚨 This script will DELETE and RECREATE the vector database.")
    confirm = input("Are you sure you want to continue? (y/n): ")
    if confirm.lower() == 'y':
        initialize_empty_vector_database()
        logging.info("🎉 Database is ready. You can now start the main application.")
    else:
        logging.info("🚫 Operation cancelled.")
