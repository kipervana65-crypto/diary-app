from pydantic import BaseModel, Field
from datetime import datetime

class SchemaUser(BaseModel):
    id: int = Field(..., description="User ID")
    email: str = Field(..., description="User email")
    password: str = Field(..., description="User password")

class CreateUser(BaseModel):
    email: str = Field(..., description="User email", pattern=r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', min_length=6, max_length=100)
    password: str = Field(..., description="User password", min_length=10, max_length=100)

class CreateNote(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(max_length=500)

class SchemaNote(BaseModel):
    id: int
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(max_length=500)
    created_at: datetime
