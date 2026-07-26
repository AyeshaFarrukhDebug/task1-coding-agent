# Space Fractions - Professor Quick Start

## Prerequisites

- **Node.js 18+** ([download](https://nodejs.org/))

No Docker or database setup is required. Services use in-memory storage by default.

---

## Step 1: Install dependencies

Open a terminal in the `space_fractions_project` folder:

```powershell
cd space_fractions_project
npm run install:all
```

---

## Step 2: Start the app

**Terminal 1** — start all three microservices:

```powershell
npm run start
```

Wait until you see:
- `QuestionComponent listening on port 3001`
- `UserComponent listening on port 3002`
- `GameComponent listening on port 3000`

**Terminal 2** — verify the demo:

```powershell
cd space_fractions_project
npm run demo
```

Expected output includes successful responses for `/help`, `/questions`, `/play`, `/submit-answer`, and `/scores`.

Or open in a browser:
- http://localhost:3000/help
- http://localhost:3000/play?userId=1
- http://localhost:3001/questions
- http://localhost:3002/scores

Stop services with **Ctrl+C** in Terminal 1.

---

## Step 3: Run automated tests

From the `space_fractions_project` folder:

```powershell
npm run test:all
```

This runs unit and integration tests for all three microservices (no running servers needed).

---

## Optional: Run the Code Agent (generates the project)

From the repository root:

```powershell
pip install -r requirements.txt
$env:GEMINI_API_KEY="YOUR_KEY"
python run_agent.py --arch Architecture_Documentation.md --views Architecture_View.md --out ./space_fractions_project
```

Set `ANTHROPIC_API_KEY` instead to use Claude.

---

## What this project includes

| Component | Port | Purpose |
|-----------|------|---------|
| GameComponent | 3000 | Game flow, `/play`, `/submit-answer`, `/help` |
| QuestionComponent | 3001 | Question bank, answer validation |
| UserComponent | 3002 | Login, auth tokens, score tracking |

Additional artifacts: `openapi.yaml`, `internal.proto`, `sql/`, `k8s/`, `traceability_matrix.csv`

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Port already in use | Stop other apps on ports 3000–3002, then restart |
| Tests fail on first run | Run `npm run install:all` first |
| `npm run demo` fails | Make sure `npm run start` is running in another terminal |
| PowerShell script blocked | Use `npm run start` instead of `.\run-local.ps1` |
