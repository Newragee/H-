from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.v1.auth import get_current_user
from app.core.database import get_db
from app.models.family import Family
from app.models.user import User
from app.schemas.user import FamilyCreate, FamilyJoin, FamilyResponse, UserResponse
from app.services.family_service import FamilyService

router = APIRouter()


@router.post("/create", response_model=FamilyResponse, summary="Создать семью")
def create_family(
    data: FamilyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return FamilyService(db).create_family(current_user, data.name)


@router.post("/join", response_model=FamilyResponse, summary="Вступить в семью")
def join_family(
    data: FamilyJoin,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return FamilyService(db).join_family(current_user, data.invite_code)


@router.post("/leave", summary="Покинуть семью")
def leave_family(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return FamilyService(db).leave_family(current_user)


@router.get("/info", response_model=FamilyResponse, summary="Информация о семье")
def get_family_info(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.family_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="Вы не состоите ни в одной семье.")
    return db.query(Family).filter(Family.id == current_user.family_id).first()


@router.get("/members", response_model=list[UserResponse], summary="Члены семьи")
def get_members(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return FamilyService(db).get_members(current_user)


@router.get("/head/stats", summary="Статистика главы семьи")
def get_head_stats(
    metric_type: str | None = Query(None, description="Тип: blood_pressure, pulse, weight"),
    days: int = Query(30, ge=1, le=365, description="За сколько дней"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    metrics = FamilyService(db).get_head_metrics(current_user, metric_type, days)
    return [
        {
            "id": m.id,
            "metric_type": m.metric_type,
            "value": m.value_json,
            "timestamp": m.timestamp.isoformat()
        }
        for m in metrics
    ]


@router.post("/invite/refresh", response_model=FamilyResponse,
             summary="Обновить код приглашения")
def refresh_invite_code(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return FamilyService(db).refresh_invite_code(current_user)
