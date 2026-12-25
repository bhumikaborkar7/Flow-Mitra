# FlowMitra 🌱

**A community-centric shared water allocation and irrigation scheduling platform for farmers.**

FlowMitra helps farming communities manage limited shared water resources through transparent water allocation, crop-aware irrigation planning, and fair scheduling.

The platform aims to make water distribution more organized, explainable, and accessible to farmers sharing a common canal or well.

## 🌾 Problem Statement

Farmers sharing limited water resources often face:
- Unequal or unorganized water distribution.
- Difficulty deciding irrigation priorities.
- Lack of transparency in water allocation.
- Scheduling conflicts between farmers.
- Limited access to information about available water.

FlowMitra aims to address these challenges through a centralized digital platform.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| API Documentation | FastAPI / Swagger UI |

## 🧩 Project Modules

| Module | Responsibility |
|---|---|
| Module 1 | Farmer Management and Data |
| Module 2 | Crop Intelligence and Weather Engine |
| Module 3 | Water Allocation and Fairness Engine |
| Module 4 | Scheduling, Community and Dashboard |

### Module 1 — Farmer Management and Data

Implemented functionality:
- Farmer registration and login.
- JWT-based authentication.
- Farmer profile management.
- Plot and crop information management.
- Shared canal/well registration.
- Water availability updates.
- Complaint submission and tracking.
- Irrigation-related change requests.

## 📁 Project Structure

```text
FlowMitra/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   └── src/
│
├── docs/
│   └── API.md
│
├── .gitignore
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

- Python 3.12+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/bhumikaborkar7/Flow-Mitra.git
cd Flow-Mitra
```

### 2. Backend Setup

```bash
cd backend
```

Create and activate a virtual environment:

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

**Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Windows (CMD):**
```cmd
python -m venv venv
venv\Scripts\activate.bat
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Create a `.env` file inside `backend/` using `.env.example` as a reference.

Configure your PostgreSQL connection and secret key in the `.env` file.

Create the PostgreSQL database specified in your configuration.

Start the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

Swagger API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 📚 API Documentation

Detailed API endpoints, authentication requirements, request examples, and response formats are documented in:

[`docs/API.md`](docs/API.md)

## 🔐 Environment Variables

The backend requires environment variables for:
- PostgreSQL database connection (`DATABASE_URL`)
- JWT secret key (`SECRET_KEY`)

Refer to `backend/.env.example` for the required configuration.

**Never commit your `.env` file or expose database credentials and secret keys.**

## 🚧 Development Status

FlowMitra is being developed collaboratively, with each team member responsible for a separate project module.

Features and integrations are being progressively developed.

## 👥 Team

Developed collaboratively as part of the Agri-Tech Hackathon 2027.
