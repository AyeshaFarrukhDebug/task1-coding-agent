# Code Agent: Automated Project Scaffolding Agent

A simplified coding agent (inspired by Anthropic's Claude Code) that takes an architecture specification and PlantUML diagrams as inputs, processes them into a structured JSON schema, and leverages an LLM in a loop with filesystem tools to plan and generate a complete, working microservices codebase.

> **Professor / grader quick start:** see [PROFESSOR_README.md](PROFESSOR_README.md)

---

## Agent Architecture

The agent is implemented in Python and has a modular structure:
1. **`run_agent.py`**: CLI entrypoint that orchestrates parsing arguments, executing the preprocessor, and running the agent execution loop.
2. **`preprocess/parser.py`**: Reads markdown specification and PlantUML diagrams, calling the LLM to structure them into a unified JSON representation (`architecture_spec.json`).
3. **`tools/fs_tools.py`**: Implements filesystem and execution tools with strict schemas for the agent loop:
   - `read_file(path)`
   - `write_file(path, content)`
   - `create_directory(path)`
   - `list_files()`
   - `run_command(command)`
   - `done()`
4. **`agent/loop.py`**: Implements the core agent loop. Supports both **Google Gemini** (using `gemini-flash-lite-latest` via Google GenAI SDK) and **Anthropic Claude** (using `claude-3-5-sonnet-latest` via Anthropic SDK).

---

## Getting Started

### 1. Install Dependencies
```bash
pip install google-generativeai anthropic requests
```

### 2. Configure API Keys
The agent automatically detects which API key is set and switches engine fallbacks.

To use Google Gemini (Free / Developer Tier):
```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

To use Anthropic Claude (Paid Tier):
```powershell
$env:ANTHROPIC_API_KEY="YOUR_CLAUDE_API_KEY"
```

### 3. Run the Agent
Run the agent CLI by pointing to the architecture specification and views, specifying the target output directory:
```bash
python run_agent.py --arch Architecture_Documentation.md --views Architecture_View.md --out ./space_fractions_project
```

---

## Generated Project Layout (`./space_fractions_project`)

The agent generates a production-ready, structured microservices project layout:
- **`game-component/`**: Express.js game controller and state manager.
- **`question-component/`**: Express.js question bank service.
- **`user-component/`**: Express.js user authentication and score tracking.
- **`sql/`**: PostgreSQL DDL files for all persistent entities (`game_ddl.sql`, `question_ddl.sql`, `user_ddl.sql`).
- **`k8s/`**: Kubernetes deployments and services for each component.
- **`openapi.yaml` & `internal.proto`**: External HTTP API and internal RPC contract definitions.
- **`traceability_matrix.csv`**: Traceability map linking requirements to component artifacts.
- **Unit & Integration Test Stubs**: Located under `test/` inside each component.

To run tests within any generated component:
```bash
cd space_fractions_project/game-component
npm install
npm test
```
