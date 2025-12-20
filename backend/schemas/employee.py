from pydantic import BaseModel, EmailStr
from datetime import datetime, date
from typing import Optional


class ChangePasswordRequest(BaseModel):
    email: EmailStr
    old_password: str
    new_password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class ExpiredPasswordResetRequest(BaseModel):
    token: str
    new_password: str


class PunchLogResponse(BaseModel):
    date: date
    punch_in: Optional[datetime]
    punch_out: Optional[datetime]
