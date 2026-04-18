from fastapi import APIRouter
from pydantic import BaseModel
import numpy as np

router = APIRouter()


class TopicMastery(BaseModel):
    topic: str
    mastery: float  # 0–100


class RecommendRequest(BaseModel):
    topic_mastery: list[TopicMastery]
    recent_scores: list[float] = []


class RecommendedTopic(BaseModel):
    topic: str
    mastery: float
    weakness_score: float
    priority: str  # high, medium, low
    suggestion: str


class ResourceRecommendation(BaseModel):
    topic: str
    resources: list[str]
    practice_type: str


@router.post("/topics", response_model=list[RecommendedTopic])
def recommend_topics(req: RecommendRequest):
    """Analyze student performance and recommend weak topics to focus on."""
    results = []

    # Calculate trend from recent scores
    trend = 0.0
    if len(req.recent_scores) >= 2:
        scores = req.recent_scores[-5:]
        trend = (scores[-1] - scores[0]) / max(len(scores), 1)

    for tm in req.topic_mastery:
        # Weakness score = inverse of mastery weighted with trend
        weakness = (1 - tm.mastery / 100) * 0.7 + max(0, -trend / 100) * 0.3
        weakness = round(min(1.0, max(0.0, weakness)), 3)

        if weakness > 0.6:
            priority = "high"
        elif weakness > 0.3:
            priority = "medium"
        else:
            priority = "low"

        # Generate contextual suggestion
        if tm.mastery < 30:
            suggestion = f"Start with fundamentals of {tm.topic}. Focus on introductory materials."
        elif tm.mastery < 60:
            suggestion = f"Practice more problems in {tm.topic}. Review core concepts."
        elif tm.mastery < 80:
            suggestion = f"Good progress in {tm.topic}! Try advanced exercises."
        else:
            suggestion = f"Excellent mastery of {tm.topic}. Consider teaching others!"

        results.append(RecommendedTopic(
            topic=tm.topic,
            mastery=tm.mastery,
            weakness_score=weakness,
            priority=priority,
            suggestion=suggestion,
        ))

    # Sort by weakness score descending
    results.sort(key=lambda x: -x.weakness_score)
    return results[:5]


@router.post("/resources", response_model=list[ResourceRecommendation])
def recommend_resources(req: RecommendRequest):
    """Recommend learning resources based on weak areas."""
    recommendations = []

    for tm in sorted(req.topic_mastery, key=lambda x: x.mastery):
        if tm.mastery >= 80:
            continue

        resources = []
        practice_type = "review"

        if tm.mastery < 30:
            resources = [
                f"📖 {tm.topic} - Beginner's Guide",
                f"🎥 {tm.topic} - Video Tutorial Series",
                f"📝 {tm.topic} - Interactive Exercises (Easy)",
            ]
            practice_type = "fundamentals"
        elif tm.mastery < 60:
            resources = [
                f"📚 {tm.topic} - Intermediate Problems",
                f"🧪 {tm.topic} - Practice Lab",
                f"📊 {tm.topic} - Concept Map Review",
            ]
            practice_type = "practice"
        else:
            resources = [
                f"🔥 {tm.topic} - Advanced Challenges",
                f"💡 {tm.topic} - Real-world Projects",
                f"🏆 {tm.topic} - Competitive Problems",
            ]
            practice_type = "challenge"

        recommendations.append(ResourceRecommendation(
            topic=tm.topic,
            resources=resources,
            practice_type=practice_type,
        ))

    return recommendations[:5]
