# Space Fractions

A microservices-based learning tool for sixth-grade students.

> **For grading / quick demo:** see [../PROFESSOR_README.md](../PROFESSOR_README.md)

## Architecture

- **GameComponent** (port 3000): Game flow, `/play`, `/submit-answer`, `/help`, `/score`
- **QuestionComponent** (port 3001): Curriculum questions and answer validation
- **UserComponent** (port 3002): Authentication, score tracking, leaderboard

Components communicate over REST (`openapi.yaml`). Internal gRPC contracts are defined in `internal.proto` (implemented as REST endpoints for simplicity).

Data is stored in-memory by default for local development and testing. Set `DATABASE_URL` to use PostgreSQL (optional).

---

## Quick Start (local)

Requires [Node.js 18+](https://nodejs.org/).

```powershell
npm run install:all
npm run start
```

In a second terminal:

```powershell
npm run demo
```

Live endpoints:
- http://localhost:3000/help
- http://localhost:3000/play?userId=1
- http://localhost:3001/questions
- http://localhost:3002/scores

Stop with **Ctrl+C** in the start terminal.

---

## Run Tests

```powershell
npm run install:all
npm run test:all
```

---

## Manual Setup (three terminals)

Start each service in order:

```powershell
cd question-component; npm install; npm start
cd user-component; npm install; npm start
cd game-component; npm install; $env:QUESTION_SERVICE_URL="http://localhost:3001"; $env:USER_SERVICE_URL="http://localhost:3002"; npm start
```

---

## Other Artifacts

- `openapi.yaml` — REST API contract
- `internal.proto` — internal service contract
- `sql/` — PostgreSQL schemas (optional; used when `DATABASE_URL` is set)
- `k8s/` — Kubernetes deployment manifests
- `traceability_matrix.csv` — requirements traceability (FR-1 through ASR-2)
