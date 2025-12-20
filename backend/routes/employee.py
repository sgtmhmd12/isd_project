from fastapi import APIRouter, HTTPException
from datetime import datetime, timedelta,timezone
import random

from schemas.employee import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ExpiredPasswordResetRequest,
)
from models.user import User
from core.security import verify_password, hash_password
from config import PASSWORD_EXPIRE_DAYS_PERMANENT,LOCAL_TIMEZONE
from helpers.reset_code_store import reset_codes
from utils.token import (
    create_password_reset_token,
    verify_password_reset_token,
    delete_token
)

router = APIRouter(prefix="/employee", tags=["Employee"])

@router.post("/change-password")
async def change_password(data: ChangePasswordRequest):
    user = await User.get_or_none(email=data.email)
    if not user or not verify_password(data.old_password, user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user.password = hash_password(data.new_password)
    user.password_expires_at = datetime.now(LOCAL_TIMEZONE) + timedelta(days=PASSWORD_EXPIRE_DAYS_PERMANENT)
    await user.save()
    return {"message": "Password updated successfully"}

@router.post("/request-password-reset")
async def request_password_reset(data: ForgotPasswordRequest):
    user = await User.get_or_none(email=data.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    token = create_password_reset_token(user.email)
    return {
        "message": "Reset link generated",
        "reset_link": f"https://yourdomain.com/reset-password?token={token}"
    }

@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    email = verify_password_reset_token(data.token)
    user = await User.get_or_none(email=email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password = hash_password(data.new_password)
    user.password_expires_at = datetime.now(LOCAL_TIMEZONE) + timedelta(days=PASSWORD_EXPIRE_DAYS_PERMANENT)
    await user.save()
    delete_token(data.token)
    return {"message": "Password reset successfully"}

@router.post("/expired-password-reset")
async def expired_password_reset(data: ExpiredPasswordResetRequest):
    email = verify_password_reset_token(data.token)
    user = await User.get_or_none(email=email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password = hash_password(data.new_password)
    user.password_expires_at = datetime.now(LOCAL_TIMEZONE) + timedelta(days=PASSWORD_EXPIRE_DAYS_PERMANENT)
    await user.save()
    delete_token(data.token)
    return {"message": "Password updated from expired state"}
