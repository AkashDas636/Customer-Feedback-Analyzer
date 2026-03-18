# FeedbackIQ — Customer Sentiment Analyzer
### Akash Das | Roll No. 03 | CSE (AI/ML) | Enrollment: 12024002028249

A full-stack AI-powered customer feedback analyzer. Classifies feedback as **Positive / Negative / Neutral** using NLP.

---

## 🏗️ Architecture

```
Frontend (React + Vite)          Backend (FastAPI + Python)
  → Deployed on Vercel     ←→      → Deployed on Render
                                   → PostgreSQL on Render DB
```

---

## 🚀 Deployment Guide

### Step 1 — Deploy Backend on Render

1. Push the `backend/` folder to a GitHub repository
2. Go to [render.com](https://render.com) → **New → Web Service**
3. Connect your GitHub repo
4. Set these values:
   - **Environment:** Python
   - **Build Command:**
     ```
     pip install -r requirements.txt && python -c "import nltk; nltk.download('punkt'); nltk.download('averaged_perceptron_tagger')"
     ```
   - **Start Command:**
     ```
     uvicorn main:app --host 0.0.0.0 --port $PORT
     ```
5. Under **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `SECRET_KEY` | (any random string, 32+ chars) |
   | `DATABASE_URL` | (auto-filled if using Render DB) |

6. Add a **PostgreSQL Database** on Render → copy the **Internal Connection String** → paste as `DATABASE_URL`

7. Deploy! Your API will be live at: `https://your-service.onrender.com`

---

### Step 2 — Deploy Frontend on Vercel

1. Push the `frontend/` folder to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import repo
3. Set **Framework Preset** to `Vite`
4. Under **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://your-service.onrender.com` |
5. Click **Deploy!**

Your app will be live at: `https://your-project.vercel.app`

---

## 💻 Local Development

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -c "import nltk; nltk.download('punkt'); nltk.download('averaged_perceptron_tagger')"
cp .env.example .env            # Edit .env with your values
uvicorn main:app --reload
# API runs at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local      # Set VITE_API_URL=http://localhost:8000
npm run dev
# App runs at http://localhost:3000
```

---

## 🔐 Features

| Feature | Details |
|---------|---------|
| Authentication | JWT tokens, bcrypt hashed passwords |
| Role-based access | `user` sees own data, `admin` sees all |
| Single analysis | Paste text → instant sentiment + keywords |
| Bulk CSV upload | Upload CSV with `text` column → batch analysis |
| Dashboard | Pie chart + bar chart of sentiment trends |
| History | Filter, search, delete, export to CSV |
| NLP Engine | TextBlob polarity scoring + keyword extraction |

---

## 📁 Project Structure

```
feedback-analyzer/
├── backend/
│   ├── main.py          # FastAPI routes
│   ├── models.py        # SQLAlchemy DB models
│   ├── schemas.py       # Pydantic schemas
│   ├── auth.py          # JWT + bcrypt auth
│   ├── sentiment.py     # TextBlob NLP engine
│   ├── database.py      # DB connection
│   ├── requirements.txt
│   ├── render.yaml      # Render deploy config
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx   # Stats + charts
    │   │   ├── Analyze.jsx     # Manual + bulk analysis
    │   │   └── History.jsx     # Filter + export
    │   ├── components/
    │   │   └── Layout.jsx      # Sidebar + navigation
    │   ├── context/
    │   │   └── AuthContext.jsx # Global auth state
    │   ├── utils/
    │   │   └── api.js          # Axios API layer
    │   ├── App.jsx
    │   └── main.jsx
    ├── vercel.json
    └── .env.example
```

---

## 🔮 Future Scope (from project brief)

- [ ] Real-time social media sentiment tracking
- [ ] Multilingual sentiment analysis
- [ ] Emotion detection (anger, joy, frustration)
- [ ] ML models (BERT, fine-tuned transformers) for better accuracy
- [ ] Voice feedback via speech-to-text
- [ ] PDF export of analysis reports

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | FastAPI, Python 3.11 |
| NLP | TextBlob, NLTK |
| Database | PostgreSQL (Render) |
| Auth | JWT (python-jose), bcrypt (passlib) |
| Hosting | Vercel (frontend) + Render (backend) |
