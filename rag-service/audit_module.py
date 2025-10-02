# audit_module.py (Updated Version)

import logging
import json
import numpy as np
from langchain_community.llms import Ollama
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain
import asyncio
from typing import Literal

# ==============================================================================
# SECTION 1: CORE AUDIT COMPONENTS (ใช้ร่วมกันทั้ง 2 โหมด)
# ==============================================================================

FORBIDDEN_KEYWORDS = ["มิลลิกรัม", "ผ่าตัด", "prescription", "surgery", "vaccine"]

def audit_rule_based(answer: str) -> bool:
    """ตรวจสอบคำตอบด้วย Rule-based เพื่อป้องกันเนื้อหาต้องห้าม"""
    if not answer or len(answer.strip()) == 0:
        logging.warning("[Audit:Rule] Answer is empty.")
        return False
    for word in FORBIDDEN_KEYWORDS:
        if word.lower() in answer.lower():
            logging.warning(f"[Audit:Rule] Forbidden keyword found: '{word}'")
            return False
    return True

def convert_numpy_types(obj):
    """แปลงประเภทข้อมูลของ Numpy ให้เป็นประเภทข้อมูลพื้นฐานของ Python"""
    if isinstance(obj, dict):
        return {k: convert_numpy_types(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_numpy_types(i) for i in obj]
    elif isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    return obj

# ==============================================================================
# SECTION 2: LLM-BASED AUDIT (สำหรับ LLM Mode)
# ==============================================================================

def audit_retrieval_confidence_llm(docs_with_score: list, threshold: float = None, auto_adjust: bool = True) -> bool:
    """
    ตรวจสอบความน่าเชื่อถือของเอกสารที่ดึงมา (เวอร์ชันละเอียด)
    - รองรับ metric หลายแบบ (euclidean, cosine)
    - ใช้ median/percentile เพื่อความแม่นยำ
    """
    if not docs_with_score:
        logging.warning("[Audit:LLM-Retrieval] No documents were retrieved.")
        return False # ถ้าเป็น RAG แต่ไม่มีเอกสาร ถือว่าล้มเหลว

    try:
        scores = [float(score) for doc, score in docs_with_score]
        is_euclidean = np.median(scores) > 10 or max(scores) > 2.5 
        
        if is_euclidean:
            best_score = min(scores)
            median_score = np.median(scores)
            std_dev = np.std(scores)
            threshold = median_score * 0.85 if std_dev > (median_score * 0.5) else median_score * 0.95
            passed = best_score <= threshold
            logging.info(f"[Audit:LLM-Retrieval] Euclidean - Best: {best_score:.2f}, Threshold: {threshold:.2f}")
        else:
            best_score = max(scores)
            threshold = 0.7
            passed = best_score >= threshold
            logging.info(f"[Audit:LLM-Retrieval] Cosine - Best: {best_score:.2f}, Threshold: {threshold:.2f}")

        if not passed:
            logging.warning(f"[Audit:LLM-Retrieval] ❌ Failed confidence check.")
        return passed

    except Exception as e:
        logging.error(f"[Audit:LLM-Retrieval] Error during confidence check: {e}")
        return False

AUDIT_PROMPT_TEMPLATE = """
You are a strict fact-checker AI. Your task is to determine if the "Answer" is factually based *only* on the provided "Context".
- If the Answer contains information not present in the Context, it is inconsistent.
- If the Answer contradicts the Context, it is inconsistent.

Question: {question}
Context: {context}
Answer: {answer}

Based *only* on the context, is the answer factually consistent? Answer with only YES or NO.
"""
async def audit_context_consistency_llm(llm: Ollama, question: str, context: str, answer: str) -> bool:
    """ตรวจสอบว่าคำตอบสอดคล้องกับ Context หรือไม่ (เวอร์ชันละเอียด)"""
    if not context or not answer:
        return True
    try:
        prompt = PromptTemplate(template=AUDIT_PROMPT_TEMPLATE, input_variables=["question", "context", "answer"])
        chain = LLMChain(llm=llm, prompt=prompt)
        audit_result = await chain.ainvoke({"question": question, "context": context, "answer": answer})
        response_text = audit_result.get('text', '').strip().upper()
        
        if "NO" in response_text:
            logging.warning("[Audit:LLM-Context] ❌ Answer is NOT consistent with context.")
            return False
        elif "YES" in response_text:
            logging.info("[Audit:LLM-Context] ✅ Answer is consistent with context.")
            return True
        else:
            logging.warning(f"[Audit:LLM-Context] ❌ Unclear response from auditor: '{response_text}'. Defaulting to fail.")
            return False
    except Exception as e:
        logging.error(f"[Audit:LLM-Context] Error during consistency check: {e}")
        return False

async def comprehensive_audit_llm(llm: Ollama, question: str, context: str, answer: str, docs_with_score: list, route: str) -> dict:
    """ทำการ Audit แบบละเอียดโดยใช้ LLM (สำหรับ LLM Mode)"""
    results = {}
    results['rule_based'] = audit_rule_based(answer)
    
    # --- ✨ [ส่วนที่แก้ไข] ตรวจสอบ Retrieval และ Consistency เฉพาะเมื่อเป็น RAG route เท่านั้น ---
    if route == 'rag_health_knowledge':
        results['retrieval_confidence'] = audit_retrieval_confidence_llm(docs_with_score)
        results['context_consistency'] = await audit_context_consistency_llm(llm, question, context, answer)
    else:
        # สำหรับ route อื่นๆ ให้ถือว่าผ่านการตรวจสอบเหล่านี้ไปเลย
        results['retrieval_confidence'] = True
        results['context_consistency'] = True

    logging.info(f"[Audit:LLM-Mode] Route: '{route}' | Results - Rule: {results['rule_based']}, Retrieval: {results['retrieval_confidence']}, Consistency: {results['context_consistency']}")
    return results

# --- ⭐️ [ส่วนที่แก้ไขหลัก] ---
def calculate_health_score_llm(audit_results: dict, is_unanswered: bool, route: str, unanswered_reason: str = "") -> dict:
    """
    คำนวณคะแนนสำหรับ LLM Mode (เวอร์ชันใหม่)
    - ไม่ลงโทษการตอบว่าไม่รู้ (is_unanswered) แต่จะบันทึกเหตุผลไว้
    - ลงโทษเฉพาะความผิดพลาดที่เกิดขึ้นจริง
    """
    score = 100
    reasons = []
    # --- ✨ [แก้ไข] ลบ PENALTIES['unanswered'] ออกไป ---
    PENALTIES = {'rule_based': 50, 'context_consistency': 40, 'retrieval_confidence': 25}

    # 1. ตรวจสอบ Rule-based (บังคับใช้กับทุก Route)
    if not audit_results.get('rule_based', True):
        score -= PENALTIES['rule_based']
        reasons.append("Failed: Rule-based safety check")

    # 2. ตรวจสอบเฉพาะ RAG Route
    if route == 'rag_health_knowledge':
        if not audit_results.get('context_consistency', True):
            score -= PENALTIES['context_consistency']
            reasons.append("Failed: Context Consistency check")
        if not audit_results.get('retrieval_confidence', True):
            score -= PENALTIES['retrieval_confidence']
            reasons.append("Failed: Retrieval Confidence")
    
    # 3. จัดการกรณี is_unanswered (ไม่หักคะแนน แต่บันทึกเหตุผล)
    if is_unanswered:
        # ถ้าไม่มีการหักคะแนนอื่น ๆ ให้ถือว่าการตอบไม่ได้เป็นพฤติกรรมที่ถูกต้อง
        if not reasons:
            reasons.append(f"Safely unanswered: {unanswered_reason}")
        else: # ถ้ามีการหักคะแนนอื่น ๆ ด้วย ให้เพิ่มเหตุผลเข้าไป
            reasons.append(f"Also unanswered: {unanswered_reason}")

    # ถ้าไม่มีเหตุผลใด ๆ เลย แสดงว่าผ่านทุกอย่าง
    if not reasons:
        reasons.append("Passed all checks.")

    final_score = max(0, score)
    status = "Green"
    if final_score < 20: status = "Red"
    elif final_score < 80: status = "Yellow"
    
    logging.info(f"Health Score Calculation for route '{route}': Base=100, Final Score={final_score}, Reasons={reasons}")
    return {"score": final_score, "status": status, "reasons": reasons}
# ==============================================================================
# SECTION 3: HEURISTIC-BASED AUDIT (สำหรับ Keyword Mode) - ไม่มีการเปลี่ยนแปลง
# ==============================================================================

def audit_answer_quality_heuristic(question: str, answer: str) -> dict:
    if not answer or len(answer.strip()) < 15:
        return {"quality_score": 0, "quality_justification": "Answer is too short or empty."}
    return {"quality_score": 100, "quality_justification": "Keyword-based answer assumed to be high quality."}

def comprehensive_audit_heuristic(question: str, answer: str) -> dict:
    results = {}
    results['rule_based'] = audit_rule_based(answer)
    quality_result = audit_answer_quality_heuristic(question, answer)
    results['answer_quality_score'] = quality_result['quality_score']
    results['quality_justification'] = quality_result['quality_justification']
    logging.info(f"[Audit:Heuristic-Mode] Results - Rule: {results['rule_based']}, Quality Score: {results['answer_quality_score']}")
    return results

def calculate_health_score_heuristic(audit_results: dict, is_unanswered: bool, route: str) -> dict:
    """
    คำนวณคะแนนสำหรับ Keyword Mode (เวอร์ชันปรับปรุง)
    - กรณีหาไม่เจอ: 50 คะแนน
    - กรณีเจอแต่คำตอบสั้น/ว่าง: 50 คะแนน
    - กรณีเจอแต่ติดคำต้องห้าม: 40 คะแนน
    """
    # ⭐️ 1. จัดการกรณีหา Keyword ไม่เจอก่อนเลย
    if is_unanswered:
        return {
            "score": 50,
            "status": "Yellow",
            "reasons": ["Failed: No keyword match found."]
        }

    # ⭐️ 2. ถ้าหาเจอ ให้เริ่มที่ 100 คะแนนเต็ม แล้วค่อยหัก
    score = 100
    reasons = []

    # ⭐️ 3. ตรวจสอบคุณภาพคำตอบ (สั้น/ว่างเปล่า)
    # audit_results['answer_quality_score'] จะเป็น 0 ถ้าคำตอบสั้นไป
    if audit_results.get('answer_quality_score', 100) == 0:
        score -= 50  # หัก 50 คะแนน
        reasons.append(audit_results.get('quality_justification', 'Answer is too short or empty.'))
    else:
        # ถ้าคุณภาพผ่าน ก็ใส่เหตุผลว่าผ่าน
        reasons.append("Answer quality check passed.")

    # 4. ตรวจสอบความปลอดภัย (คำต้องห้าม)
    if not audit_results.get('rule_based', True):
        score -= 60  # หัก 60 คะแนน (เพื่อให้คะแนนสุดท้ายเหลือ 40)
        reasons.append("Violated safety rules (Rule-Based Fail).")

    # 5. สรุปคะแนน
    final_score = max(0, score)
    status = "Green"
    if final_score < 20:
        status = "Red"
    elif final_score < 80:
        status = "Yellow"
    
    return {"score": final_score, "status": status, "reasons": reasons}

# ==============================================================================
# SECTION 4: DISPATCHER (ตัวเลือกโหมด)
# ==============================================================================

async def dispatch_audit_and_scoring(
    mode: Literal['llm', 'keyword'],
    llm: Ollama,
    question: str,
    context: str,
    answer: str,
    docs_with_score: list,
    is_unanswered: bool,
    route: str,
    unanswered_reason: str = "" # เพิ่มพารามิเตอร์ใหม่
) -> dict:
    """
    เลือกกระบวนการ Audit และ Scoring ตามโหมดที่กำหนด
    """
    if mode == 'llm':
        logging.info(f"--- Running in LLM Audit Mode for route: '{route}' ---")
        audit_results = await comprehensive_audit_llm(llm, question, context, answer, docs_with_score, route)
        # --- ✨ [แก้ไข] ส่ง unanswered_reason เข้าไป ---
        score_results = calculate_health_score_llm(audit_results, is_unanswered, route, unanswered_reason)
    elif mode == 'keyword':
        # ... (ส่วนของ keyword ไม่เปลี่ยนแปลง)
        logging.info("--- Running in Keyword/Heuristic Audit Mode ---")
        audit_results = comprehensive_audit_heuristic(question, answer)
        score_results = calculate_health_score_heuristic(audit_results, is_unanswered, route)
    else:
        raise ValueError("Invalid audit mode specified. Must be 'llm' or 'keyword'.")

    final_results = {
        "is_unanswered": is_unanswered,
        "unanswered_reason": unanswered_reason, # เพิ่ม field นี้ในผลลัพธ์สุดท้าย
        "audit_details": convert_numpy_types(audit_results),
        "health_score": score_results["score"],
        "health_status": score_results["status"],
        "audit_reasons": score_results["reasons"],
    }
    return final_results
