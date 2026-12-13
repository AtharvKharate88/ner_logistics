# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

NER Logistics: route planning + environmental (terrain/rainfall/landslide) risk scoring for North-East India road transport. Three runtime pieces plus an offline ML pipeline:

```
React/Vite frontend  ──HTTP──>  Express API :5000  ──HTTP──>  FastAPI route-engine :8001
  (frontend/)                    (backend/)  + MongoDB          (route-engine/)
                                                                 ├─ NetworkX road graph (data/graph/*.joblib, node_index.parquet)
                                                                 └─ risk lookups from ml/data/processed/risk_predictions.parquet
Offline: ml/ scripts produce risk_predictions.parquet (Isolation Forest anomaly → 0–100 risk score)
```

`READMEdetail.md` is the authoritative, detailed design doc (endpoints, ML pipeline, scoring math, verified dataset sizes). `README.md` is outdated in places (e.g. it says the backend returns static payloads — it no longer does). `docs/` holds the original problem/API-contract docs. `docker-compose.yml` is empty.

## Commands

All three services run from their own directory. Shell is Windows (PowerShell / Git Bash).

```bash
# Route engine (Python/FastAPI) — must be run from route-engine/ because api.py imports `src.*`
cd route-engine
pip install -r requirements.txt
uvicorn src.api:app --host 127.0.0.1 --port 8001
python scripts/build_graph.py            # regenerate graph artifacts from data/roads/processed/roads.geojson
python -m unittest discover tests        # tests use unittest (insert src/ on sys.path)
python -m unittest tests.test_route_risk # single test module
python -m unittest tests.test_api.TestApi.test_health_endpoint  # single test

# Backend (Express) — copy .env.example to .env first
cd backend
npm install
npm start                                 # node src/server.js (no nodemon, no tests, no lint)
node scripts/createUser.js <username> <password> <ADMIN|FIELD_OFFICER> <name> [officerId]

# Frontend (React 19 + Vite)
cd frontend
npm install
npm run dev
npm run build
npm run lint
npm test                                  # Vitest behaviour tests in frontend/tests (API and map are mocked)

# ML pipeline (offline)
cd ml
pip install -r requirements.txt
python scripts/train_isolation_forest.py
python scripts/generate_risk_predictions.py
```

Note: `test_api.py` builds the graph if artifacts are missing, which is slow (graph is ~1.8M nodes / 3.5M edges). Large parquet files (`node_index.parquet`, `risk_predictions.parquet`, etc.) are git-ignored and must exist locally.

## Required local data files (git-ignored)

The route engine will not serve risk without these. They are not in git and must be copied in manually:

| File | Location | Notes |
|---|---|---|
| `risk_predictions.parquet` | `ml/data/processed/` | 8,249,000 rows = 22,600 segments × 365 days (2025 only) |
| `risk_model_features.parquet` | `ml/data/processed/` | Same keys; 7 features. `risk_service.py` refuses to load without it |
| `node_index.parquet` | `route-engine/data/graph/` | 1,787,359 nodes; must match `road_graph.joblib` (regenerable via `scripts/build_graph.py`) |

`road_graph.joblib` (DiGraph, 1,787,359 nodes / 3,524,679 edges) and `roads.geojson` are present locally. 22,600 of the graph's 23,647 road segments (95.6%) have risk data.

Data sources (inferred from file formats): roads = OpenStreetMap; rainfall = IMD 0.25° gridded NetCDF; terrain = DEM GeoTIFF; landslides = NASA Global Landslide Catalog (2007+).

## Architecture notes

### Route planning flow (the core feature)
1. Frontend `services/api.js` → `POST /api/routes/plan` (base URL from `VITE_API_BASE_URL`, default `http://localhost:5000`).
2. Backend: `routes/route.routes.js` → `validation.middleware.js` → `controllers/route.controller.js` → `services/routeRisk.service.js` → `services/route.service.js`, which calls the Python service at `PYTHON_SERVICE_URL` (`POST /routes/plan`).
3. Route engine `src/api.py`: snaps coordinates to graph nodes (cKDTree), generates up to 3 candidate routes via Dijkstra with edge penalties (`src/route_finder.py`), then `src/risk/route_risk.py` enriches each route by joining its `roadSegmentIds` against date-specific risk predictions — computing meanRisk, maxRisk, coverage, riskLevel, and a `routeScore` (normalized distance + risk), and picks `recommendedRouteId`.
4. If the Python service is unreachable (502/503), `routeRisk.service.js` falls back to `demoRoute.fallback.js` demo routes — be aware of this when debugging "working" responses.

Risk scoring thresholds and weights live in `route-engine/src/risk/config.py` and are env-overridable (`RISK_PREDICTIONS_PATH`, `ROUTE_RISK_MIN_COVERAGE`, `ROUTE_RISK_HIGH_THRESHOLD`, `ROUTE_RISK_MEDIUM_THRESHOLD`, `ROUTE_DISTANCE_WEIGHT`, `ROUTE_RISK_WEIGHT`). The risk score is a relative anomaly index, not a calibrated probability.

### Backend
- All routers are mounted under `/api` in `server.js` (`auth.routes`, `route.routes`, `risk.routes`, `admin.routes`). Express also serves `uploads/` statically (incident photos via multer).
- Auth: JWT (`middleware/auth.middleware.js`) + roles `USER` / `FIELD_OFFICER` / `ADMIN` (`middleware/role.middleware.js`). Public sign-up (`/api/auth/register`) only ever creates `USER`; officers and admins are created by an admin (`/api/admin/users`), the first admin with `scripts/createUser.js`. Route planning works anonymously (`optionalAuthenticate`); route history requires login and is per account (admins see all).
- Incident lifecycle: `REPORTED` (awaiting review) → admin approves → `CONFIRMED` (Alert created) → `RESOLVED`, or → `REJECTED` with a reason shown to the officer. Only `CONFIRMED` incidents appear on planned routes. Transitions live in `services/admin.service.js`.
- Errors: throw `AppError(message, statusCode)` from `middleware/error.middleware.js`; the global handler formats responses.
- Mongoose models in `src/models/`.

### Duplicate / legacy files — check which is live before editing
The backend has parallel files with dot-case vs camelCase names. **The live ones are the dot-case files wired from `server.js`:** `route.routes.js`, `risk.routes.js`, `route.controller.js`, `risk.controller.js`, `route.service.js`, `routeRisk.service.js`, `risk.service.js`. `routeRoutes.js`, `riskRoutes.js`, `routeController.js`, `routeService.js`, `riskService.js`, `mapService.js` are legacy (not mounted). Exceptions: `riskController.js` still supplies `predictRisk` to `risk.controller.js`, and `route-risk.service.js` is a thin re-export of `routeRisk.service.js`. Also `controllers/role.middleware.js` duplicates `middleware/role.middleware.js` (the latter is used).

Similarly in route-engine, `src/api.py` uses `src/route_finder.py` and `src/graph_builder.py`; `src/graph/`, `src/routing/`, `src/scoring/` are older scaffolding. In ml/, `*_backup.py` scripts are old copies.

### Frontend
React Router pages in `src/pages/` (Landing, Login, Signup, RoutePlanner, RiskPrediction, RouteHistory, Dashboard, ReportIncident, AdminPanel). Login state lives in `auth/AuthProvider.jsx` (`useAuth()`); guard pages with `components/RequireRole.jsx`, and call the API through `apiRequest` in `services/api.js`, which attaches the token and signs out on an expired one. Map rendering uses Leaflet/react-leaflet (`components/route-planner/RouteMap.jsx`, optional `VITE_CARTO_API_KEY`). Plain CSS files co-located with components; design tokens and shared button styles are in `src/styles/`. The look ("Rain Ridge": olive, cream, gold) uses `components/Backdrop.jsx` for the painted rain scene and `src/motion/` for Lenis smooth scrolling and GSAP reveals, both switched off under reduced motion.
