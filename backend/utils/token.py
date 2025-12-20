from uuid import uuid4
from datetime import datetime, timedelta
from fastapi import HTTPException

reset_tokens = {}

def create_password_reset_token(email: str) -> str:
    token = str(uuid4())
    reset_tokens[token] = {
        "email": email,
        "expires": datetime.now() + timedelta(minutes=15)
    }
    return token

def verify_password_reset_token(token: str) -> str:
    entry = reset_tokens.get(token)
    if not entry or entry["expires"] < datetime.now():
        raise HTTPException(status_code=403, detail="Token invalid or expired")
    return entry["email"]

def delete_token(token: str):
    reset_tokens.pop(token, None)
