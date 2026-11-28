# Atheer (أثير) — FastAPI + MySQL Backend

Complete Python **FastAPI** + **MySQL 8.0** API server matching the `/api/*` contract used by both the Web Console and the Flutter Android app (`mobile-flutter`).

## Quick Start (Docker Compose)

```bash
cd backend-fastapi
docker compose up --build
```

- **FastAPI OpenAPI Swagger UI:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`
- **MySQL 8.0:** `localhost:3306` (`atheer_db`, initialized from `database/mysql_schema.sql` + seeded with the 3 unified accounts).

## Local Run (without Docker)

```bash
cd backend-fastapi
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set your MYSQL_* values
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
