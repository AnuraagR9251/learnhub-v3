from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import recommendations, predictions, proctoring

app = FastAPI(
    title="LearnHub AI Services",
    description="AI-powered recommendation, prediction, and proctoring analysis APIs",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recommendations.router, prefix="/ai/recommend", tags=["Recommendations"])
app.include_router(predictions.router, prefix="/ai/predict", tags=["Predictions"])
app.include_router(proctoring.router, prefix="/ai/proctoring", tags=["Proctoring"])


@app.get("/health")
def health():
    return {"status": "healthy", "service": "learnhub-ai"}
