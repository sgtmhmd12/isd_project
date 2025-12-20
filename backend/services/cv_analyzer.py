import json
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple
from difflib import SequenceMatcher

# This file is in: backend/services/cv_analyzer.py
BACKEND_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = BACKEND_DIR / "corpus"


def _load_json(filename: str) -> dict:
    path = CORPUS_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Corpus file not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


SKILLS_DB = _load_json("skills.json").get("skills", [])
ROLES_DB = _load_json("roles.json").get("roles", {})
SCORING = _load_json("scoring.json")


def normalize_text(text: str) -> str:
    text = (text or "").lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, a, b).ratio() * 100.0


def extract_experience_score(text: str) -> float:
    score = 0.0
    for kw, val in SCORING.get("experience_keywords", {}).items():
        if kw.lower() in text:
            score = max(score, float(val))

    years = re.findall(r"(\d+)\s*(\+)?\s*years", text)
    if years:
        y = max(int(x[0]) for x in years)
        score = max(score, float(min(6, y)))

    return float(score)  # 0..6


def extract_education_score(text: str) -> float:
    score = 0.0
    for kw, val in SCORING.get("education_keywords", {}).items():
        if kw.lower() in text:
            score = max(score, float(val))
    return float(score)  # 0..6


def match_skills(text: str) -> List[Dict[str, Any]]:
    found: List[Dict[str, Any]] = []
    tokens = text.split()

    for s in SKILLS_DB:
        name = (s.get("name") or "").strip()
        if not name:
            continue
        name_l = name.lower()

        # exact substring match
        if name_l in text:
            found.append({**s, "match": "exact"})
            continue

        # fuzzy token match
        best = 0.0
        for t in tokens:
            best = max(best, similarity(name_l, t))

        if best >= 85.0:
            found.append({**s, "match": f"fuzzy({best:.0f})"})

    # de-duplicate by skill name
    unique = {}
    for item in found:
        unique[item["name"]] = item

    return list(unique.values())


def score_candidate_for_role(text: str, role_name: str) -> Dict[str, Any]:
    if role_name not in ROLES_DB:
        raise ValueError(f"Unknown role: {role_name}")

    role = ROLES_DB[role_name]
    required = set(role.get("required_skills", []))
    bonus = set(role.get("bonus_skills", []))

    skills_found = match_skills(text)
    found_names = set(s.get("name") for s in skills_found if s.get("name"))

    required_hits = len(required.intersection(found_names))
    required_total = max(1, len(required))
    required_ratio = required_hits / required_total

    weighted = sum(float(s.get("weight", 0)) for s in skills_found)
    weighted_norm = min(1.0, weighted / 35.0)

    bonus_hits = len(bonus.intersection(found_names))
    bonus_ratio = min(1.0, bonus_hits / max(1, len(bonus)))

    skills_component = (0.55 * required_ratio) + (0.35 * weighted_norm) + (0.10 * bonus_ratio)

    exp_raw = extract_experience_score(text)  # 0..6
    edu_raw = extract_education_score(text)   # 0..6
    exp_component = min(1.0, exp_raw / 6.0)
    edu_component = min(1.0, edu_raw / 6.0)

    w = SCORING.get("weights", {"skills": 0.7, "experience": 0.2, "education": 0.1})
    total_score = 100.0 * (
        (float(w["skills"]) * skills_component) +
        (float(w["experience"]) * exp_component) +
        (float(w["education"]) * edu_component)
    )

    rookie_th = float(SCORING.get("thresholds", {}).get("rookie", 45))
    pro_th = float(SCORING.get("thresholds", {}).get("pro", 70))

    # Rookie < Pro < Expert
    if total_score < rookie_th:
        level = "Rookie"
    elif total_score < pro_th:
        level = "Pro"
    else:
        level = "Expert"

    strengths: List[str] = []
    weaknesses: List[str] = []

    if required_hits == required_total:
        strengths.append("All required skills detected for this role.")
    else:
        missing = sorted(list(required - found_names))
        if missing:
            weaknesses.append(f"Missing required skills: {', '.join(missing)}")

    if exp_raw >= 4:
        strengths.append("Strong experience indicators detected.")
    elif exp_raw == 0:
        weaknesses.append("No clear experience indicators detected.")
    else:
        weaknesses.append("Limited experience indicators detected.")

    if edu_raw >= 4:
        strengths.append("Strong education indicators detected.")
    elif edu_raw == 0:
        weaknesses.append("No clear education indicators detected.")
    else:
        weaknesses.append("Basic education indicators detected.")

    return {
        "role": role_name,
        "score": round(total_score, 2),
        "level": level,
        "matched_skills": sorted(list(found_names)),
        "strengths": strengths,
        "weaknesses": weaknesses,
    }


def detect_best_role(text: str) -> Tuple[str, Dict[str, Any], List[Dict[str, Any]]]:
    all_results: List[Dict[str, Any]] = []
    for role_name in ROLES_DB.keys():
        all_results.append(score_candidate_for_role(text, role_name))

    all_results.sort(key=lambda x: x["score"], reverse=True)
    best = all_results[0]
    top3 = all_results[:3]
    return best["role"], best, top3
