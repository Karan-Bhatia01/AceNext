from pydantic import BaseModel, EmailStr
from typing import Optional

class SignupModel(BaseModel):
    email: EmailStr
    password: str
    confirm_password: str

class LoginModel(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    token: str