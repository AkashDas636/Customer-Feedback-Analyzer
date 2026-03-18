from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List, Optional
import models, schemas, auth, sentiment
from database import engine, get_db
import csv
import io

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Customer Feedback Analyzer API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    user = auth.verify_token(token, db)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user


# ─── AUTH ROUTES ──────────────────────────────────────────────────────────────

@app.post("/auth/register", response_model=schemas.UserOut)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = auth.create_user(db, user)
    return new_user


@app.post("/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = auth.create_access_token({"sub": str(user.id), "role": user.role})
    return {"access_token": token, "token_type": "bearer", "role": user.role, "name": user.name}


@app.get("/auth/me", response_model=schemas.UserOut)
def get_me(current_user=Depends(get_current_user)):
    return current_user


# ─── FEEDBACK ROUTES ──────────────────────────────────────────────────────────

@app.post("/feedback/analyze", response_model=schemas.FeedbackOut)
def analyze_feedback(feedback: schemas.FeedbackCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    result = sentiment.analyze(feedback.text)
    db_feedback = models.Feedback(
        text=feedback.text,
        source=feedback.source,
        sentiment=result["sentiment"],
        score=result["score"],
        keywords=",".join(result["keywords"]),
        user_id=current_user.id
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    return {**db_feedback.__dict__, "keywords": result["keywords"]}


@app.post("/feedback/bulk", response_model=List[schemas.FeedbackOut])
def bulk_analyze(file: UploadFile = File(...), db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    content = file.file.read().decode("utf-8")
    reader = csv.DictReader(io.StringIO(content))
    results = []
    for row in reader:
        text = row.get("text") or row.get("review") or row.get("feedback") or ""
        if not text.strip():
            continue
        source = row.get("source", "CSV Import")
        result = sentiment.analyze(text)
        db_feedback = models.Feedback(
            text=text,
            source=source,
            sentiment=result["sentiment"],
            score=result["score"],
            keywords=",".join(result["keywords"]),
            user_id=current_user.id
        )
        db.add(db_feedback)
        db.commit()
        db.refresh(db_feedback)
        results.append({**db_feedback.__dict__, "keywords": result["keywords"]})
    return results


@app.get("/feedback", response_model=List[schemas.FeedbackOut])
def get_all_feedback(
    sentiment_filter: Optional[str] = None,
    source: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(models.Feedback)
    if current_user.role != "admin":
        query = query.filter(models.Feedback.user_id == current_user.id)
    if sentiment_filter:
        query = query.filter(models.Feedback.sentiment == sentiment_filter)
    if source:
        query = query.filter(models.Feedback.source == source)
    return [
        {**f.__dict__, "keywords": f.keywords.split(",") if f.keywords else []}
        for f in query.order_by(models.Feedback.created_at.desc()).offset(skip).limit(limit).all()
    ]


@app.get("/feedback/stats")
def get_stats(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    query = db.query(models.Feedback)
    if current_user.role != "admin":
        query = query.filter(models.Feedback.user_id == current_user.id)
    all_fb = query.all()
    total = len(all_fb)
    positive = sum(1 for f in all_fb if f.sentiment == "positive")
    negative = sum(1 for f in all_fb if f.sentiment == "negative")
    neutral = sum(1 for f in all_fb if f.sentiment == "neutral")
    avg_score = sum(f.score for f in all_fb) / total if total else 0
    return {
        "total": total,
        "positive": positive,
        "negative": negative,
        "neutral": neutral,
        "avg_score": round(avg_score, 3),
        "positive_pct": round((positive / total) * 100, 1) if total else 0,
        "negative_pct": round((negative / total) * 100, 1) if total else 0,
        "neutral_pct": round((neutral / total) * 100, 1) if total else 0,
    }


@app.delete("/feedback/{feedback_id}")
def delete_feedback(feedback_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    fb = db.query(models.Feedback).filter(models.Feedback.id == feedback_id).first()
    if not fb:
        raise HTTPException(status_code=404, detail="Not found")
    if fb.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden")
    db.delete(fb)
    db.commit()
    return {"message": "Deleted"}


# ─── HEALTH ───────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "message": "Customer Feedback Analyzer API is running 🚀"}
