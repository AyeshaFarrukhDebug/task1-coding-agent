import os
import json
import re

def sanitize_json_escapes(json_str: str) -> str:
    # Match backslashes that are NOT followed by valid JSON escape characters
    # Valid characters: ", \, /, b, f, n, r, t, or uXXXX
    pattern = re.compile(r'\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})')
    return pattern.sub(r'\\\\', json_str)

def parse_architecture(arch_doc_path: str, views_path: str, model: str = "gemini-flash-lite-latest") -> dict:
    """
    Parses the Architecture_Documentation.md and Architecture_View.md into a structured JSON.
    Supports Anthropic or Google Gemini APIs depending on which environment variable is set.
    """
    print(f"Reading documentation from {arch_doc_path}...")
    with open(arch_doc_path, "r", encoding="utf-8") as f:
        arch_content = f.read()

    print(f"Reading views from {views_path}...")
    with open(views_path, "r", encoding="utf-8") as f:
        views_content = f.read()

    gemini_key = os.environ.get("GEMINI_API_KEY")
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY")

    if not gemini_key and not anthropic_key:
        raise ValueError("Neither GEMINI_API_KEY nor ANTHROPIC_API_KEY environment variable is set. Please set one.")

    prompt = f"""
You are a precise systems architect and parsing assistant. Your task is to parse two files describing a software system:
1. Architecture Documentation (Markdown spec)
2. Architecture View (containing PlantUML diagrams representing Use Case, Class, Object, State, Activity, Sequence, Collaboration, Package, Component, Deployment, Container diagrams)

You must combine and parse both files into a single, unified, structured JSON object to be consumed by a downstream code generation agent.

Here is the Architecture Documentation:
---
{arch_content}
---

Here is the Architecture View (PlantUML diagrams):
---
{views_content}
---

Your response must be a JSON object with the following schema:
{{
  "project_metadata": {{
    "name": "string",
    "description": "string",
    "style": "string",
    "deployment": "string"
  }},
  "components": [
    {{
      "name": "string",
      "responsibilities": "string",
      "recommended_stack": {{
        "language_runtime": "string",
        "web_framework": "string",
        "rpc_http": "string",
        "persistence": "string",
        "cache": "string",
        "messaging": "string",
        "search": "string",
        "authn_authz": "string",
        "observability": "string",
        "container_runtime": "string"
      }},
      "external_apis": "string (openapi YAML spec, extended/derived from documentation/diagrams to cover this component's routes)",
      "internal_contracts": "string (protobuf schema, extended/derived to cover this component's gRPC calls)",
      "data_model": "string (SQL DDL statements for this component's tables)",
      "dependencies": ["string (other components it depends on based on diagrams)"]
    }}
  ],
  "requirements": [
    {{
      "id": "string (e.g. FR-1, NFR-1, ASR-1)",
      "short_text": "string",
      "diagrams": ["string (relevant diagrams)"],
      "components": ["string (relevant components)"],
      "artifacts": ["string (relevant artifacts generated)"],
      "rationale": "string"
    }}
  ],
  "k8s_deployments": {{
    "spec": "string (Kubernetes deployment/service YAML configs for ALL components)"
  }},
  "operations_security": {{
    "auth": "string",
    "secrets": "string",
    "observability": {{
      "metrics": ["string"],
      "slo": "string"
    }}
  }}
}}

CRITICAL INSTRUCTIONS:
1. Ensure the JSON is valid and fully populated.
2. The markdown spec has fully detailed GameComponent, but QuestionComponent and UserComponent are mentioned but left thin. You must logically flesh out QuestionComponent and UserComponent based on the patterns (Node.js/Express stack, API structure, SQL structure) set by GameComponent.
   - For QuestionComponent: Define its responsibilities (question management, persistent storage of questions, etc.), define its OpenAPI paths (e.g., /questions GET, POST, PUT, DELETE), Protobuf contract, and DDL schema (`questions` table with id, prompt, options list, correct answer).
   - For UserComponent: Define its responsibilities (user registration, scores, authentication), define its OpenAPI paths (e.g., /users POST registration, /users/:id/score GET/POST), Protobuf contract, and DDL schema (`users` table and `scores` table).
3. Extract and map ALL requirements. Extend the traceability matrix to include all FRs, NFRs, and ASRs mentioned across both files (e.g. FR-1 Play Game, FR-2 View Score, FR-3 Update Questions, FR-4 View Help, NFR-1 Performance, ASR-1 Data Durability, ASR-2 Security, etc.)
4. Combine the k8s deployment configurations into a single valid YAML spec representing deployments for all components (GameComponent, QuestionComponent, UserComponent).
5. Dependencies between components must be accurately mapped from the plantuml diagrams (e.g., GameComponent depends on QuestionComponent, UserComponent, etc.).

Return ONLY the raw JSON. Do not include markdown code block formatting (e.g., do not wrap in ```json ... ```) or any other text.
"""

    use_gemini = gemini_key is not None
    # If the user specified a Claude model but only has a Gemini key, or vice-versa, warn or select automatically
    if use_gemini:
        # Default model to gemini-flash-lite-latest if Claude was selected but no Claude key
        if model.startswith("claude"):
            model = "gemini-flash-lite-latest"

        print(f"Calling Google Gemini API ({model}) to parse and structure the specification...")
        import google.generativeai as genai
        genai.configure(api_key=gemini_key)
        
        # We can enforce JSON response using generation_config
        gemini_model = genai.GenerativeModel(
            model_name=model,
            system_instruction="You are a precise architecture parser. You output ONLY raw, valid JSON matching the requested schema. Never output markdown code blocks, conversational greetings, or explanations."
        )
        response = gemini_model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        content = response.text.strip()
    else:
        print(f"Calling Anthropic API ({model}) to parse and structure the specification...")
        import anthropic
        client = anthropic.Anthropic(api_key=anthropic_key)
        response = client.messages.create(
            model=model,
            max_tokens=8192,
            system="You are a precise architecture parser. You output ONLY raw, valid JSON matching the requested schema. Never output markdown code blocks, conversational greetings, or explanations.",
            messages=[{"role": "user", "content": prompt}]
        )
        content = response.content[0].text.strip()

    if content.startswith("```json"):
        content = content[len("```json"):].strip()
    if content.startswith("```"):
        content = content[3:].strip()
    if content.endswith("```"):
        content = content[:-3].strip()

    # Try parsing to validate it is correct JSON
    try:
        content = sanitize_json_escapes(content)
        parsed_json = json.loads(content, strict=False)
        return parsed_json
    except json.JSONDecodeError as e:
        print("Failed to parse JSON response:")
        # Write to file for debugging
        os.makedirs("scratch", exist_ok=True)
        with open("scratch/raw_spec_fail.json", "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Written raw response to scratch/raw_spec_fail.json")
        
        # Print context around the error position
        pos = e.pos
        start = max(0, pos - 100)
        end = min(len(content), pos + 100)
        print("--- Context around error ---")
        print(content[start:pos] + " >>> " + content[pos] + " <<< " + content[pos+1:end])
        print("----------------------------")
        raise e
