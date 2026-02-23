import secrets
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.family import Family
from app.models.user import User
from app.services.health_stats import HealthStatsService
from app.services.log_service import LogService


class FamilyService:
    def __init__(self, db: Session):
        self.db = db

    def create_family(self, user: User, name: str) -> Family:
        if user.family_id is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Вы уже состоите в семье. Сначала покиньте текущую."
            )
        family = Family(name=name, invite_code=secrets.token_urlsafe(8))
        self.db.add(family)
        self.db.flush()
        user.family_id = family.id
        user.role = "head"
        self.db.commit()
        self.db.refresh(family)
        LogService(self.db).log_action(user.id, "family_created", f"family_id={family.id}")
        return family

    def join_family(self, user: User, invite_code: str) -> Family:
        if user.family_id is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Вы уже состоите в семье. Сначала покиньте текущую."
            )
        family = self.db.query(Family).filter(Family.invite_code == invite_code).first()
        if not family:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail="Неверный код приглашения.")
        user.family_id = family.id
        user.role = "member"
        self.db.commit()
        LogService(self.db).log_action(user.id, "family_joined", f"family_id={family.id}")
        return family

    def leave_family(self, user: User) -> dict:
        if user.family_id is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                                detail="Вы не состоите ни в одной семье.")
        family_id = user.family_id
        if user.is_head:
            members = self.db.query(User).filter(User.family_id == family_id).all()
            for m in members:
                m.family_id = None
                m.role = "member"
            family = self.db.query(Family).filter(Family.id == family_id).first()
            if family:
                self.db.delete(family)
            self.db.commit()
            LogService(self.db).log_action(user.id, "family_deleted", f"family_id={family_id}")
            return {"detail": "Семья расформирована, все участники откреплены."}
        else:
            user.family_id = None
            user.role = "member"
            self.db.commit()
            LogService(self.db).log_action(user.id, "family_left", f"family_id={family_id}")
            return {"detail": "Вы покинули семью."}

    def get_members(self, user: User) -> list[User]:
        self._require_family(user)
        return self.db.query(User).filter(User.family_id == user.family_id).all()

    def get_head(self, user: User) -> User:
        self._require_family(user)
        head = (self.db.query(User)
                .filter(User.family_id == user.family_id, User.role == "head")
                .first())
        if not head:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail="Глава семьи не найден.")
        return head

    def get_head_metrics(self, user: User, metric_type: str = None, days: int = 30):
        head = self.get_head(user)
        LogService(self.db).log_action(
            user.id, "view_head_stats",
            f"head_id={head.id} metric_type={metric_type} days={days}"
        )
        return HealthStatsService(self.db).get_metrics(head.id, metric_type, days)

    def refresh_invite_code(self, user: User) -> Family:
        self._require_head(user)
        family = self.db.query(Family).filter(Family.id == user.family_id).first()
        family.invite_code = secrets.token_urlsafe(8)
        self.db.commit()
        self.db.refresh(family)
        LogService(self.db).log_action(user.id, "invite_code_refreshed", f"family_id={family.id}")
        return family

    def _require_family(self, user: User):
        if user.family_id is None:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                                detail="Вы не состоите ни в одной семье.")

    def _require_head(self, user: User):
        self._require_family(user)
        if not user.is_head:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                                detail="Только глава семьи может выполнять это действие.")
