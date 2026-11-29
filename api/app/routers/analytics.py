from typing import Optional, List
import datetime
from datetime import date
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.group import GroupMember
from app.models.activity import ActivityLog
from app.schemas.analytics import DashboardAnalyticsResponse
from app.services.analytics_service import get_dashboard_analytics
from app.utils.dependencies import get_group_member

router = APIRouter(prefix="/groups/{group_id}", tags=["Analytics & Activity"])

def parse_date_param(val: Optional[str]) -> Optional[date]:
    if not val:
        return None
    val = str(val).strip()
    if not val or val.lower() in ("null", "undefined", "none", ""):
        return None
    try:
        clean = val.split("T")[0]
        return date.fromisoformat(clean)
    except Exception:
        return None

@router.get("/analytics", response_model=DashboardAnalyticsResponse)
def get_analytics(
    group_id: int,
    from_date: Optional[str] = Query(None, description="Start date YYYY-MM-DD"),
    to_date: Optional[str] = Query(None, description="End date YYYY-MM-DD"),
    membership: GroupMember = Depends(get_group_member),
    db: Session = Depends(get_db)
):
    f_date = parse_date_param(from_date)
    t_date = parse_date_param(to_date)
    if f_date and t_date and f_date > t_date:
        f_date, t_date = t_date, f_date
    return get_dashboard_analytics(db, group_id, f_date, t_date)

@router.get("/activities")
def get_recent_activities(
    group_id: int,
    limit: int = Query(20, le=100),
    membership: GroupMember = Depends(get_group_member),
    db: Session = Depends(get_db)
):
    logs = db.query(ActivityLog)\
        .filter(ActivityLog.group_id == group_id)\
        .order_by(ActivityLog.created_at.desc())\
        .limit(limit).all()
        
    return [
        {
            "id": l.id,
            "action_type": l.action_type,
            "description": l.description,
            "user_name": l.user.full_name if l.user else "System",
            "created_at": l.created_at.isoformat()
        }
        for l in logs
    ]
