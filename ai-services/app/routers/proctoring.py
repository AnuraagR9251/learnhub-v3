from fastapi import APIRouter
from pydantic import BaseModel
import random

router = APIRouter()


class ProctoringSignal(BaseModel):
    signal_type: str  # face_not_detected, multiple_faces, gaze_away, audio_detected, tab_switch
    confidence: float  # raw confidence from client
    timestamp: float


class AnalyzeRequest(BaseModel):
    session_id: str
    signals: list[ProctoringSignal]


class AnalyzeResponse(BaseModel):
    session_id: str
    cheating_confidence: float
    risk_level: str
    violations_summary: dict[str, int]
    recommendation: str


# Violation severity weights
SEVERITY_WEIGHTS = {
    "face_not_detected": 0.3,
    "multiple_faces": 0.9,
    "gaze_away": 0.2,
    "audio_detected": 0.4,
    "tab_switch": 0.7,
}


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_proctoring(req: AnalyzeRequest):
    """Analyze proctoring signals and compute cheating confidence score."""
    if not req.signals:
        return AnalyzeResponse(
            session_id=req.session_id,
            cheating_confidence=0.0,
            risk_level="clean",
            violations_summary={},
            recommendation="No violations detected. Session is clean.",
        )

    # Count violations by type
    summary: dict[str, int] = {}
    total_weighted_score = 0.0

    for signal in req.signals:
        summary[signal.signal_type] = summary.get(signal.signal_type, 0) + 1
        weight = SEVERITY_WEIGHTS.get(signal.signal_type, 0.3)
        total_weighted_score += weight * signal.confidence

    # Normalize confidence
    cheating_confidence = min(1.0, total_weighted_score / max(len(req.signals), 1))
    cheating_confidence = round(cheating_confidence, 3)

    # Determine risk level
    if cheating_confidence > 0.7:
        risk_level = "high"
        recommendation = "🚨 Strong evidence of academic dishonesty. Manual review required."
    elif cheating_confidence > 0.4:
        risk_level = "medium"
        recommendation = "⚠️ Suspicious activity detected. Consider reviewing the session."
    elif cheating_confidence > 0.15:
        risk_level = "low"
        recommendation = "Minor anomalies detected, likely environmental factors."
    else:
        risk_level = "clean"
        recommendation = "No significant violations detected."

    return AnalyzeResponse(
        session_id=req.session_id,
        cheating_confidence=cheating_confidence,
        risk_level=risk_level,
        violations_summary=summary,
        recommendation=recommendation,
    )
