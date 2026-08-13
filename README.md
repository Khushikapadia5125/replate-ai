# 🍽️ RePlate AI

**An Intelligent Food Waste Redistribution and Analytics Platform**

RePlate AI connects **Restaurants**, **NGOs**, and **Volunteers** to redistribute surplus food before it spoils — closing the gap between *"food exists"* and *"someone claims it"* with a real-time AI layer that automatically ranks pickup urgency instead of relying on manual judgment.

This mirrors real food-rescue operations (e.g. Feeding America, Too Good To Go, Robin Hood Army) — connecting surplus food from restaurants/caterers/events to hunger-relief NGOs via volunteer logistics, with data-driven prioritization so the most urgent, most perishable donations get picked up first.

---

## 📖 Table of Contents

- [Problem Statement](#-problem-statement)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Project Flow](#-project-flow)
- [Machine Learning](#-machine-learning)
- [Engineering Challenges & Solutions](#-engineering-challenges--solutions)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [Sample Data](#-sample-data)
- [Future Improvements](#-future-improvements)

---

## 🎯 Problem Statement

Every day, restaurants throw away edible food while NGOs have no visibility into what's available, and volunteers have no way to know which pickup is most time-sensitive. Food spoils in the gap between when it becomes available and when someone claims it.

**RePlate AI closes that gap** with a coordination platform plus a real-time AI layer that ranks urgency automatically — instead of relying on manual, error-prone judgment calls.

---

## ✨ Key Features

- 🧠 **Two real, independently trained ML models** — not mocks or stubs:
  - A custom **CNN** (92.6% validation accuracy) for visual freshness classification
  - A **Random Forest Regressor** (R² ≈ 0.97) for priority scoring
  - Both trained with proper train/test splits, evaluation metrics, and saved evaluation plots
- 🛡️ **Full 4-role RBAC system** (Restaurant / NGO / Volunteer / Admin) enforced at both the route level and the UI level
- 🔄 **Graceful degradation architecture** — every AI endpoint checks whether its trained model file exists before using it, falling back to a deterministic rule-based formula otherwise, so the platform stayed demoable at every stage of development
- ⚖️ **Honest scope-limiting, not overclaiming** — the CNN is explicitly documented as reliable only for produce, and the priority-score weighting was deliberately rebalanced so the food-type-agnostic shelf-life signal dominates — a real engineering tradeoff, openly documented
- 🔗 **Cross-service file transfer** — forwards an already-uploaded image from Express to Django as multipart form-data
- 🧹 **Data-cleaning pipeline** for free-text user input, explicitly distinguishing fixable formatting inconsistencies from genuine data-entry variants that shouldn't be auto-merged
- 📊 **Server-rendered analytics** — Matplotlib/Seaborn charts generated on the backend and embedded as base64 images in JSON responses, so the frontend renders them with a plain `<img>` tag (no client-side charting library needed)
- 🎨 **Custom, non-templated UI** — hand-chosen color palette and typography rather than default component-library styling
- 🔔 **Complete real-time notification system** (in-app bell + email) firing at every meaningful state transition

---

## 🛠️ Tech Stack

### Full Stack (FSD) side
| Layer | Technology |
|---|---|
| Frontend | React (Vite dev server) |
| Backend | Node.js + Express |
| Database | MongoDB |
| Auth | JWT |
| File Uploads | Multer |
| Cross-service calls | Axios |

### Data Science / ML side
| Layer | Technology |
|---|---|
| Framework | Django + Django REST Framework |
| ML Models | TensorFlow/Keras (CNN), Scikit-learn (Random Forest) |
| Data Processing | Pandas |
| Visualization | Matplotlib, Seaborn |
| DB Access | PyMongo (direct, read-only, for analytics) |

### Tools / Environment
- Node.js + npm
- Python 3.10+ (virtual environment: `ml-service`)
- MongoDB (local or Atlas connection string)
- Postman (used throughout development/testing)
- **Three concurrent processes:** Express (`:5000`), React dev server (`:5173`), Django (`:8000`)

> **Note:** No external third-party APIs are used. Express and Django communicate directly over HTTP (Axios ↔ Django REST Framework), and Django additionally reads MongoDB directly via PyMongo for analytics — bypassing Express entirely for that one feature.

---

## 🏗️ Architecture

```
┌──────────────┐        ┌──────────────────┐        ┌──────────────────┐
│   React      │  HTTP  │  Express (Node)   │  HTTP  │  Django (Python)  │
│  Frontend    │◄──────►│  Backend / API     │◄──────►│  ML Service       │
│  :5173       │        │  :5000             │        │  :8000            │
└──────────────┘        └────────┬──────────┘        └─────────┬─────────┘
                                  │                              │
                                  ▼                              ▼
                            ┌──────────┐                  ┌────────────┐
                            │ MongoDB  │◄─────PyMongo──────│  Analytics │
                            │ (data)   │      (read-only)  │  (Pandas)  │
                            └──────────┘                  └────────────┘
```

---

## 🔄 Project Flow

```
Restaurant registers/logs in (JWT issued)
        │
        ▼
Restaurant creates a listing (photo + storage metadata) via React form
        │
        ▼
Express saves the listing to MongoDB (status: "Pending Prediction")
   and saves the image to disk via Multer
        │
        ▼
Express → Django: POST /predict-shelf-life/   (rule-based)
Express → Django: POST /predict-freshness/    (image → trained CNN)
Express → Django: POST /predict-priority/     (→ trained Random Forest)
        │
        ▼
Express writes results back, flips status → "Available"
Email + in-app notification sent to the restaurant
        │
        ▼
NGO Dashboard: searches/filters "Available" listings (sorted by priorityScore)
        │
        ▼
NGO requests pickup → status: "Requested" → notification to restaurant
        │
        ▼
Volunteer accepts → status: "Accepted" → notification to NGO
        │
        ▼
Volunteer marks Completed → status: "Completed" → notifications to both
        │
        ▼
Review left on the completed pickup → reviewee's averageRating recalculated
        │
        ▼
Admin → Analytics tab → Django/Pandas/Matplotlib generate live charts
```

---

## 🤖 Machine Learning

### 1. Freshness Classification — CNN
- Custom convolutional neural network trained to classify food freshness (Fresh / Rotten)
- **92.6% validation accuracy**
- Training data: Kaggle's *"Fruits Fresh and Rotten for Classification"* dataset, downloaded manually and used only during offline training — never touched at runtime
- Data prep (`reorganize_dataset.py`): Kaggle's per-fruit folder structure (`freshapples/`, `rottenbanana/`, etc.) merged into a clean binary `fresh/` / `rotten/` structure suitable for `image_dataset_from_directory`
- **Scoped honestly**: since only produce/meat freshness datasets exist publicly, the CNN is explicitly scoped to produce rather than falsely claimed to generalize to all cooked food

### 2. Priority Scoring — Random Forest Regressor
- Combines multiple signals (freshness prediction, shelf-life estimate, storage conditions, etc.) into a single actionable priority score
- **R² ≈ 0.97** on held-out test data
- No historical ground-truth data existed for this new platform, so a **synthetic, domain-rule-labeled dataset (2,000 samples)** was generated with Gaussian noise to simulate real-world label imprecision, then split 80/20 train/test
- Priority formula deliberately re-weighted so the food-type-agnostic **shelf-life signal dominates** over the CNN's narrower freshness signal — an intentional architectural tradeoff, not an oversight

### Sample listing document (illustrative)
```json
{
  "foodType": "Rice and Curry",
  "quantity": 50,
  "image": "1784822692795-file.jpg",
  "packaging": "Sealed",
  "storageTime": 2,
  "temperature": 25,
  "humidity": 60,
  "prediction": { "label": "Fresh", "confidence": 0.87, "scores": {...} },
  "shelfLife": { "status": "Safe for 8.0 hours", "hoursRemaining": 8.0 },
  "priorityScore": 41.1,
  "status": "Available"
}
```

---

## 🧩 Engineering Challenges & Solutions

| Challenge | Solution |
|---|---|
| Forwarding an already-uploaded image from Express to Django | Used Node's `form-data` package + `fs.createReadStream` to send it as multipart form-data |
| No historical training data for priority scoring | Generated a synthetic, domain-rule-labeled dataset with realistic Gaussian noise |
| No public dataset for general cooked-food freshness | Scoped the CNN to produce only, and re-weighted the priority formula so shelf-life dominates |
| Inconsistent free-text input (`"Rice and Curry"` vs `"rice and curry"`) fragmenting analytics charts | Pandas cleaning step (`.str.strip().str.title()`) plus input trimming at write-time — while deliberately *not* merging genuine spelling variants like "kadhi" vs "khadhi" |
| Windows path separators breaking image URLs | Stored just `req.file.filename` instead of the full path, and let the frontend build the URL |
| Mongoose async middleware crash on 8.x | Replaced an outdated `next()`-callback pattern in a `pre('save')` hook with a plain async function |

---

## 🚀 Getting Started

### Prerequisites
- Node.js + npm
- Python 3.10+
- MongoDB (local instance or Atlas connection string)


### 1. Backend (Express)
```bash
cd backend
npm install
# create a .env file with your MongoDB URI, JWT secret, etc.
npm start
# runs on http://localhost:5000
```

### 2. Frontend (React)
```bash
cd frontend
npm install
npm run dev
# runs on http://localhost:5173
```

### 3. ML Service (Django)
```bash
cd ml-service
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
python manage.py runserver
# runs on http://localhost:8000
```

> All three services (Express, React, Django) must be running concurrently for the full platform to work.

---

## 📁 Project Structure

```
replate-ai/
├── backend/          # Express API — auth, listings, RBAC, notifications
├── frontend/          # React app — role-based dashboards for all 4 user types
├── ml-service/         # Django app — CNN + Random Forest models, analytics
│   ├── models/          # Saved trained model files
│   ├── analytics/         # Pandas/Matplotlib chart generation
│   └── reorganize_dataset.py
└── README.md
```

---

## 🔮 Future Improvements

- Deploy live demo (e.g. Render/Vercel + MongoDB Atlas)
- Expand CNN training data to cover cooked/prepared food categories
- Add geolocation-based routing for volunteer pickups
- Real-time WebSocket updates instead of polling for status changes

---

## 📬 Contact

Built by **[Khushi Kapadia]** — feel free to reach out via [LinkedIn]( https://www.linkedin.com/in/khushi-kapadia-90a082386/) or open an issue on this repo.
