# LearnHub — AI-Powered EdTech Platform

A production-ready, scalable learning management system with AI-driven personalization, real-time proctoring, gamification, and certification.

## 🏗️ Architecture

```
learnhub-v3/
├── backend/          # NestJS API (TypeORM + PostgreSQL)
├── frontend/         # Next.js 14 (App Router + Tailwind CSS)
├── ai-services/      # FastAPI AI microservices (Python)
└── docker-compose.yml
```

## 🚀 Quick Start

### 1. Start Dependencies
```bash
docker-compose up -d   # PostgreSQL + Redis
```

### 2. Backend
```bash
cd backend
npm install
npx ts-node src/seeds/seed.ts   # Seed database
npm run start:dev               # http://localhost:3001
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev                     # http://localhost:3000
```

### 4. AI Services (optional)
```bash
cd ai-services
pip install -r requirements.txt
uvicorn app.main:app --port 8000 --reload
```

## 🔑 Demo Accounts

| Role       | Email                    | Password     |
|-----------|--------------------------|-------------|
| Student   | student@learnhub.com     | password123 |
| Instructor| instructor@learnhub.com  | password123 |
| Admin     | admin@learnhub.com       | password123 |

## ✨ Features

### Student Dashboard
- 📊 Performance analytics with study heatmap
- ⚡ XP system with 7 levels (Newcomer → Master)
- 🔥 Daily streak tracking with streak bonuses
- 📚 Course enrollment & lesson progress
- ❓ Timed quiz engine with auto-evaluation
- 🏆 Leaderboard rankings
- 🎓 Certificate generation & public verification
- 👤 Profile with badge achievements

### Instructor Panel
- 📖 Course creation with module/lesson builder
- 📈 Student analytics
- ❓ Quiz & question management

### Admin Panel
- 👥 User management with RBAC
- 📊 System-wide analytics
- 🛡️ Proctoring monitor

### AI Services
- 🤖 Topic weakness analysis & recommendations
- 📈 Score prediction with early warning
- 🛡️ Proctoring signal analysis

## 🛡️ API Endpoints

| Area              | Endpoints                                      |
|-------------------|-------------------------------------------------|
| **Auth**          | POST /auth/register, /auth/login, /auth/refresh |
| **Users**         | GET /users, PATCH /users/:id/role               |
| **Courses**       | GET/POST /courses, POST /courses/:id/enroll     |
| **Modules**       | POST /modules/:id/lessons                       |
| **Lessons**       | POST /lessons/:id/complete                      |
| **Quizzes**       | GET/POST /quizzes, POST /quizzes/:id/start      |
| **Attempts**      | POST /attempts/:id/answer, /attempts/:id/submit |
| **Gamification**  | GET /gamification/xp, /badges, /leaderboard     |
| **Analytics**     | GET /analytics/dashboard, /heatmap, /performance|
| **Proctoring**    | POST /proctoring/start, /signal, /end           |
| **Certificates**  | POST /certificates/generate, GET /verify/:id    |

Swagger docs: http://localhost:3001/api/docs

## 🔧 Tech Stack

- **Frontend**: Next.js 14, Tailwind CSS, Recharts, Axios
- **Backend**: NestJS 11, TypeORM, PostgreSQL, JWT/Passport
- **AI**: FastAPI, NumPy
- **Infra**: Docker Compose, Redis
