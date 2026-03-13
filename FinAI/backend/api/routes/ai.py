"""
api/routes/ai.py  —  AI & Analytics endpoints
GET /ai/budget-recommendations
GET /ai/forecast-expenses    GET /forecast/expenses  GET /forecast/dashboard-stats
GET /ai/anomaly-alerts       PATCH /ai/anomaly-alerts/{id}
GET /ai/financial-score      GET /health-score
GET /budget/optimization
GET /fraud/alerts            POST /fraud/alerts/{id}/resolve
"""
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.middleware.auth import CurrentUser
from db.database import get_db
from models.orm import AnomalyAlert, FinancialHealthScore, Prediction, Transaction
from schemas.schemas import (
    AlertUpdateRequest, AnomalyAlertResponse,
    BudgetRecommendation, BudgetRecommendationsResponse,
    CategoryForecast, FinancialHealthResponse, HealthSubScores,
    ForecastResponse, MessageResponse,
)
from services.ai_service import compute_health_score, forecast_expenses, get_budget_recommendations

router = APIRouter(tags=["AI & Analytics"])


# ── Budget Recommendations ────────────────────────────────────────────────────
async def _budget_recs(current_user: CurrentUser, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await get_budget_recommendations(
        user_id=str(current_user.user_id),
        monthly_income=float(current_user.monthly_income or 50000),
        db=db,
    )
    return BudgetRecommendationsResponse(
        user_id         = result["user_id"],
        month           = result["month"],
        total_income    = Decimal(str(result["total_income"])),
        total_allocated = Decimal(str(result["total_allocated"])),
        total_spend     = Decimal(str(result["total_spend"])),
        recommendations = [BudgetRecommendation(**r) for r in result["recommendations"]],
        model_version   = result["model_version"],
    )

router.add_api_route("/ai/budget-recommendations",  _budget_recs, methods=["GET"], response_model=BudgetRecommendationsResponse)
router.add_api_route("/budget/optimization",        _budget_recs, methods=["GET"], response_model=BudgetRecommendationsResponse)


# ── Forecast ──────────────────────────────────────────────────────────────────
async def _forecast(current_user: CurrentUser, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await forecast_expenses(str(current_user.user_id), db)
    return ForecastResponse(
        user_id        = result["user_id"],
        forecast_month = result["forecast_month"],
        total_forecast = result["total_forecast"],
        previous_total = result["previous_total"],
        change_pct     = result["change_pct"],
        by_category    = [CategoryForecast(**c) for c in result["by_category"]],
        model_used     = result["model_used"],
        confidence     = result["confidence"],
        generated_at   = result["generated_at"],
    )

router.add_api_route("/ai/forecast-expenses", _forecast, methods=["GET"], response_model=ForecastResponse)
router.add_api_route("/forecast/expenses",    _forecast, methods=["GET"], response_model=ForecastResponse)


@router.get("/forecast/dashboard-stats")
async def dashboard_stats(current_user: CurrentUser, db: Annotated[AsyncSession, Depends(get_db)]):
    from sqlalchemy import func
    from datetime import timedelta
    thirty = date.today() - timedelta(days=30)
    sixty  = date.today() - timedelta(days=60)

    spend_30  = (await db.execute(
        select(func.sum(Transaction.amount)).where(
            Transaction.user_id == current_user.user_id, Transaction.date >= thirty)
    )).scalar_one() or 0

    spend_60  = (await db.execute(
        select(func.sum(Transaction.amount)).where(
            Transaction.user_id == current_user.user_id,
            Transaction.date >= sixty, Transaction.date < thirty)
    )).scalar_one() or 0

    anomaly_count = (await db.execute(
        select(func.count()).select_from(AnomalyAlert).where(
            AnomalyAlert.user_id == current_user.user_id, AnomalyAlert.status == "open")
    )).scalar_one() or 0

    return {
        "total_spend_30d":  float(spend_30),
        "total_spend_prev": float(spend_60),
        "spend_change_pct": round(((float(spend_30) - float(spend_60)) / float(spend_60) * 100)
                                  if spend_60 else 0, 1),
        "open_alerts":      anomaly_count,
        "monthly_income":   float(current_user.monthly_income or 0),
    }


# ── Anomaly Alerts ────────────────────────────────────────────────────────────
@router.get("/ai/anomaly-alerts", response_model=list[AnomalyAlertResponse])
@router.get("/fraud/alerts", response_model=list[AnomalyAlertResponse])
async def get_anomaly_alerts(current_user: CurrentUser, db: Annotated[AsyncSession, Depends(get_db)]):
    rows = (await db.execute(
        select(AnomalyAlert, Transaction).join(
            Transaction, AnomalyAlert.transaction_id == Transaction.transaction_id
        ).where(AnomalyAlert.user_id == current_user.user_id
        ).order_by(AnomalyAlert.created_at.desc()).limit(50)
    )).all()

    result = []
    for alert, txn in rows:
        d = AnomalyAlertResponse.model_validate(alert)
        d.txn_amount  = txn.amount
        d.txn_merchant = txn.merchant
        d.txn_date    = txn.date
        d.txn_payment = txn.payment_method
        result.append(d)
    return result


@router.patch("/ai/anomaly-alerts/{alert_id}", response_model=MessageResponse)
@router.post("/fraud/alerts/{alert_id}/resolve", response_model=MessageResponse)
async def update_alert(
    alert_id: str,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    payload: Optional[AlertUpdateRequest] = None,
):
    row = await db.execute(
        select(AnomalyAlert).where(
            AnomalyAlert.alert_id == alert_id,
            AnomalyAlert.user_id == current_user.user_id,
        )
    )
    alert = row.scalar_one_or_none()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = (payload.status if payload else "resolved")
    if alert.status == "resolved":
        alert.resolved_at = datetime.utcnow()
    await db.flush()
    return MessageResponse(message=f"Alert {alert.status}")


# ── Financial Health Score ─────────────────────────────────────────────────────
async def _health(current_user: CurrentUser, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await compute_health_score(
        user_id        = str(current_user.user_id),
        monthly_income = float(current_user.monthly_income or 50000),
        db             = db,
    )
    return FinancialHealthResponse(
        user_id        = result["user_id"],
        score_date     = result["score_date"],
        overall_score  = result["overall_score"],
        score_band     = result["score_band"],
        sub_scores     = HealthSubScores(**result["sub_scores"]),
        top_insights   = result["top_insights"],
        previous_score = result["previous_score"],
        score_delta    = result["score_delta"],
        model_version  = result["model_version"],
        generated_at   = result["generated_at"],
    )

router.add_api_route("/ai/financial-score", _health, methods=["GET"], response_model=FinancialHealthResponse)
router.add_api_route("/health-score",       _health, methods=["GET"], response_model=FinancialHealthResponse)
