from fastapi import APIRouter, HTTPException, Response
from datetime import datetime
from fastapi.responses import JSONResponse

from schemas.auth import LoginRequest, LoginResponse
from core.jwt_handler import create_access_token
from core.security import verify_password
from models.user import User
from utils.token import create_password_reset_token
from config import LOCAL_TIMEZONE

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=LoginResponse)
async def login(data: LoginRequest, response: Response):
    print("LOGIN HIT:", data.email)  # ✅ debug

    user = await User.get_or_none(email=data.email)

    if not user or not verify_password(data.password, user.password):
        raise HTTPException(status_code=400, detail="Invalid email or password")

    if user.password_expires_at and datetime.now(LOCAL_TIMEZONE) > user.password_expires_at:
        token = create_password_reset_token(user.email)
        response = JSONResponse(
            content={"detail": "Password expired. Please reset your password."},
            status_code=403
        )
        response.headers["X-Reset-Token"] = token
        return response

    token = create_access_token({
        "sub": user.email,
        "id": user.id,
        "role": user.role
    })

    return {
        "access_token": token,
        "token_type": "bearer"
    }