from pydantic import BaseModel, Field
from typing import Literal


class FamilyCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, example="Семья Ивановых")

class FamilyJoin(BaseModel):
    invite_code: str = Field(..., min_length=1)

class FamilyResponse(BaseModel):
    id: int
    name: str
    invite_code: str

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=50)
    display_name: str | None = Field(None, max_length=100, example="Дедушка Вася")

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: str | None = None

class UserResponse(BaseModel):
    id: int
    username: str
    display_name: str | None
    role: Literal["head", "member"]
    family_id: int | None

    class Config:
        from_attributes = True
