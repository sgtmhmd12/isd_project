from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from dependencies.auth import get_current_user
from pypdf import PdfReader
import io
import os

from services.cv_analyzer import normalize_text, detect_best_role

# OPTIONAL OpenAI fallback (only if key exists)
try:
    from services.ai_fallback import ai_evaluate_cv
except Exception:
    ai_evaluate_cv = None


router = APIRouter(prefix="/ai/cv", tags=["AI CV"])


def extract_text(upload: UploadFile) -> str:
    filename = (upload.filename or "").lower()

    if filename.endswith(".pdf"):
        data = upload.file.read()
        reader = PdfReader(io.BytesIO(data))
        return " ".join((page.extract_text() or "") for page in reader.pages)

    if filename.endswith(".txt"):
        return upload.file.read().decode("utf-8", errors="ignore")

    raise HTTPException(status_code=400, detail="Only PDF or TXT files allowed")


@router.post("/analyze")
async def analyze_cv_route(
    cv_file: UploadFile = File(...),
    user=Depends(get_current_user)
):
    # 1) Extract text
    raw_text = extract_text(cv_file)
    if not raw_text or not raw_text.strip():
        raise HTTPException(status_code=400, detail="Empty CV content")

    # 2) Corpus analysis (normalize for matching)
    text = normalize_text(raw_text)
    best_role, best_result, top_roles = detect_best_role(text)

    corpus_payload = {
        "detected_role": best_role,
        "score": best_result.get("score", 0),
        "level": best_result.get("level", "Rookie"),
        "matched_skills": best_result.get("matched_skills", []),
        "strengths": best_result.get("strengths", []),
        "weaknesses": best_result.get("weaknesses", []),
        "top_roles": top_roles,
    }

    # 3) OpenAI analysis (ONLY if key exists + module available)
    ai_payload = None
    has_key = bool(os.getenv("OPENAI_API_KEY"))

    if ai_evaluate_cv and has_key:
        try:
            # use raw_text so AI sees original formatting better
            ai_payload = ai_evaluate_cv(raw_text)
        except Exception as e:
            # don’t break your page if OpenAI fails
            ai_payload = {"error": str(e)}

    # 4) Return BOTH so frontend can show corpus first then AI
    return {
        "analysis_type": "hybrid",
        "corpus": corpus_payload,
        "ai": ai_payload,
    }
