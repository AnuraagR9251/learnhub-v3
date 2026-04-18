from fastapi import APIRouter
from pydantic import BaseModel
import numpy as np

router = APIRouter()


class PredictRequest(BaseModel):
    recent_scores: list[float]
    study_hours_per_week: float = 5.0
    streak_days: int = 0
    total_quizzes: int = 0


class ScorePrediction(BaseModel):
    predicted_score: float
    confidence: float
    trend: str  # improving, declining, stable
    factors: list[str]


class RiskAssessment(BaseModel):
    risk_level: str  # low, medium, high
    risk_score: float
    warning_message: str
    recommendations: list[str]


@router.post("/score", response_model=ScorePrediction)
def predict_score(req: PredictRequest):
    """Predict next quiz score based on historical performance."""
    scores = req.recent_scores

    if len(scores) == 0:
        return ScorePrediction(
            predicted_score=50.0,
            confidence=0.2,
            trend="stable",
            factors=["No quiz history — prediction based on average"],
        )

    # Simple weighted moving average with recency bias
    weights = np.array([1.0 + i * 0.3 for i in range(len(scores[-10:]))])
    weights /= weights.sum()
    recent = scores[-10:]
    weighted_avg = float(np.dot(recent, weights[-len(recent):] / weights[-len(recent):].sum()))

    # Trend calculation
    if len(scores) >= 3:
        recent_3 = scores[-3:]
        slope = (recent_3[-1] - recent_3[0]) / 2
        if slope > 3:
            trend = "improving"
        elif slope < -3:
            trend = "declining"
        else:
            trend = "stable"
    else:
        slope = 0
        trend = "stable"

    # Adjust prediction with study habits
    study_bonus = min(5, req.study_hours_per_week * 0.5)
    streak_bonus = min(3, req.streak_days * 0.3)

    predicted = round(min(100, max(0, weighted_avg + slope * 0.5 + study_bonus + streak_bonus)), 1)

    # Confidence based on data quantity
    confidence = min(0.9, 0.3 + len(scores) * 0.05)

    factors = []
    if trend == "improving":
        factors.append("📈 Scores are trending upward")
    elif trend == "declining":
        factors.append("📉 Scores are trending downward")
    if req.streak_days >= 5:
        factors.append(f"🔥 {req.streak_days}-day streak boosting prediction")
    if req.study_hours_per_week >= 10:
        factors.append("📚 High study volume detected")
    if len(scores) < 5:
        factors.append("⚠️ Limited data — prediction may vary")

    return ScorePrediction(
        predicted_score=predicted,
        confidence=round(confidence, 2),
        trend=trend,
        factors=factors,
    )


@router.post("/risk", response_model=RiskAssessment)
def predict_risk(req: PredictRequest):
    """Early warning system for students at risk of poor performance."""
    scores = req.recent_scores

    if len(scores) == 0:
        return RiskAssessment(
            risk_level="medium",
            risk_score=0.5,
            warning_message="No quiz data available. Take assessments to track your progress.",
            recommendations=["Take your first quiz to establish a baseline"],
        )

    avg_score = np.mean(scores)
    recent_avg = np.mean(scores[-3:]) if len(scores) >= 3 else avg_score

    # Risk factors
    risk_score = 0.0
    recommendations = []

    # Low average
    if avg_score < 40:
        risk_score += 0.4
        recommendations.append("Review fundamental concepts across all topics")
    elif avg_score < 60:
        risk_score += 0.2
        recommendations.append("Focus on weak areas identified in analytics")

    # Declining trend
    if len(scores) >= 3 and scores[-1] < scores[-3]:
        decline = (scores[-3] - scores[-1]) / max(scores[-3], 1)
        risk_score += min(0.3, decline)
        recommendations.append("Your recent scores are declining — consider reviewing basics")

    # Low engagement
    if req.study_hours_per_week < 2:
        risk_score += 0.15
        recommendations.append("Increase study time to at least 5 hours per week")

    if req.streak_days == 0:
        risk_score += 0.1
        recommendations.append("Build a daily study habit — even 15 minutes helps")

    if req.total_quizzes < 3:
        risk_score += 0.1
        recommendations.append("Take more practice quizzes to strengthen understanding")

    risk_score = round(min(1.0, risk_score), 2)

    if risk_score > 0.6:
        risk_level = "high"
        warning = "⚠️ High risk of poor performance. Immediate action recommended."
    elif risk_score > 0.3:
        risk_level = "medium"
        warning = "⚡ Moderate risk detected. Consider adjusting your study plan."
    else:
        risk_level = "low"
        warning = "✅ You're on track! Keep up the good work."

    return RiskAssessment(
        risk_level=risk_level,
        risk_score=risk_score,
        warning_message=warning,
        recommendations=recommendations[:4],
    )
