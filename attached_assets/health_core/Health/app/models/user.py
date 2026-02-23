from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    display_name = Column(String, nullable=True)
    family_id = Column(Integer, ForeignKey("families.id"), nullable=True, index=True)
    role = Column(String, nullable=False, default="member")  # 'head' или 'member'
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    family = relationship("Family", back_populates="members")

    @property
    def is_head(self) -> bool:
        return self.role == "head"

    @property
    def is_member(self) -> bool:
        return self.role == "member"
