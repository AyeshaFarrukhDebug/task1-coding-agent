import os
import json
from tools.fs_tools import AgentTools

def run_agent_loop(parsed_spec: dict, workspace_dir: str, model: str = "claude-3-5-sonnet-latest", max_steps: int = 40):
    """
    Runs the agent loop to generate the project files.
    Supports both Anthropic Claude and Google Gemini.
    """
    print(f"Initializing agent tools in workspace: {workspace_dir}")
    tools_handler = AgentTools(workspace_dir)
    
    gemini_key = os.environ.get("GEMINI_API_KEY")
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY")

    if not gemini_key and not anthropic_key:
        raise ValueError("Neither GEMINI_API_KEY nor ANTHROPIC_API_KEY environment variable is set. Please set one.")

    # Construct the prompt and initial instructions
    system_prompt = """
You are a senior Software Engineer agent called "Code Agent". Your task is to scaffold a fully working microservices project for the "Space Fractions" fraction-learning game based on the parsed architecture specification JSON.

Your workspace root is the directory you are running in. You must write files and organize the code structure there.

You have access to the following tools:
- read_file: read the content of any file
- write_file: write/overwrite content of a file (intermediate directories are created automatically)
- create_directory: create a directory
- list_files: recursively list all files and directories in the workspace
- run_command: run a non-interactive shell command (e.g., to run tests or verify syntax)
- done: signal completion when the entire task is finished and verified.

CRITICAL DELIVERABLES you must create in the workspace:
1. Full directory structure reflecting the 3 microservice components:
   - `game-component/`: Handles game logic and state. Uses Node.js + Express.js.
   - `question-component/`: Handles question management and data persistence. Uses Node.js + Express.js.
   - `user-component/`: Handles user authentication, user management, and scoring. Uses Node.js + Express.js.
2. Source files for each component:
   - Implement the routes, controllers, and models using Node.js/Express.js.
   - Implement the inter-component REST or gRPC (via internal.proto) endpoints.
   - For example, GameComponent needs to fetch questions from QuestionComponent and record scores in UserComponent. Fulfill this logic using HTTP requests (e.g., using 'axios' or 'node-fetch' in Node.js).
3. A `package.json` file in each component directory with appropriate dependencies (express, pg, redis, dotenv, etc.) and startup scripts.
4. An `openapi.yaml` file in the root or a shared space, documenting the external HTTP routes of all components.
5. An `internal.proto` file in the root or a shared space, defining the gRPC schemas or protobuf messages for inter-component service calls.
6. SQL DDL files under a root `sql/` directory:
   - `sql/game_ddl.sql` (games table)
   - `sql/question_ddl.sql` (questions table)
   - `sql/user_ddl.sql` (users and scores tables)
7. Kubernetes deployment and service manifests under a root `k8s/` directory. Create a deployment and service for each of the 3 components.
8. A `traceability_matrix.csv` file mapping the requirements (FR-1, FR-2, FR-3, FR-4, NFR-1, ASR-1, ASR-2, etc.) to diagrams, components, artifacts, and rationales. Include at least 5 requirements.
9. A root `README.md` explaining the project architecture, how components interact, dependencies, and steps to build and run the services locally.
10. Basic test files (unit and integration tests) inside each component's test directories.
11. A root `run-local.ps1` or `scripts/start-all.js` script to start all services locally with Node.js (no Docker required).

PLAN YOUR ACTIONS:
First, list the files in the workspace to see if there's anything there. Then create directories, write the files step-by-step, check your work, and run commands if you need to verify or build anything. Be extremely thorough. Don't write placeholders: write real, syntactically correct JavaScript code.

When you are completely done and have verified that the project files are fully written and correct, call the `done` tool.
"""

    user_message = f"Here is the preprocessed architecture specification JSON:\n{json.dumps(parsed_spec, indent=2)}\n\nPlease begin scaffolding the project in the workspace."

    use_gemini = gemini_key is not None
    if use_gemini:
        if model.startswith("claude"):
            model = "gemini-flash-lite-latest"

        print(f"Running Code Agent using Gemini API ({model})...")
        import google.generativeai as genai
        genai.configure(api_key=gemini_key)

        # Flag to trace when done is called
        work_completed = [False]

        # Define wrapper functions as tools for Gemini
        def read_file(path: str) -> str:
            """Read the contents of a file in the workspace.

            Args:
                path: Relative path of the file to read
            """
            print(f"\n[Agent Tool Call] read_file: path='{path}'")
            res = tools_handler.read_file(path)
            print(f"[Tool Response] Read {len(res)} characters.")
            return res

        def write_file(path: str, content: str) -> str:
            """Write or overwrite the content of a file in the workspace. Parents are created automatically.

            Args:
                path: Relative path of the file to write
                content: The exact content to write in the file
            """
            print(f"\n[Agent Tool Call] write_file: path='{path}' (content length: {len(content)})")
            res = tools_handler.write_file(path, content)
            print(f"[Tool Response] {res}")
            return res

        def create_directory(path: str) -> str:
            """Create a directory in the workspace.

            Args:
                path: Relative path of the directory to create
            """
            print(f"\n[Agent Tool Call] create_directory: path='{path}'")
            res = tools_handler.create_directory(path)
            print(f"[Tool Response] {res}")
            return res

        def list_files() -> str:
            """Recursively list all files and directories in the workspace."""
            print(f"\n[Agent Tool Call] list_files")
            res = tools_handler.list_files()
            print(f"[Tool Response] Found {len(res.splitlines())} items.")
            return res

        def run_command(command: str) -> str:
            """Run a non-interactive shell command in the workspace directory (e.g. running tests, checking syntax).

            Args:
                command: The shell command to run
            """
            print(f"\n[Agent Tool Call] run_command: '{command}'")
            res = tools_handler.run_command(command)
            print(f"[Tool Response] {res[:300]}...")
            return res

        def done() -> str:
            """Call this tool to signal that all project scaffolding tasks have been completed and verified successfully."""
            print(f"\n[Agent Tool Call] done")
            work_completed[0] = True
            return "Success: Work completed."

        tools_list = [read_file, write_file, create_directory, list_files, run_command, done]

        model_instance = genai.GenerativeModel(
            model_name=model,
            tools=tools_list,
            system_instruction=system_prompt
        )

        chat = model_instance.start_chat(enable_automatic_function_calling=True)
        step = 0
        while step < max_steps and not work_completed[0]:
            step += 1
            print(f"\n--- [Agent Step {step}] ---")
            prompt = user_message if step == 1 else (
                "Continue scaffolding the project. Verify files with list_files/read_file, "
                "run npm test in each component, then call done when everything is complete."
            )
            try:
                response = chat.send_message(prompt)
            except Exception as e:
                print(f"Error calling Gemini API: {e}")
                break

            if response.text:
                print(f"\nAgent Response:\n{response.text}")

        if work_completed[0]:
            print("Gemini completed the project scaffolding successfully.")
        elif step >= max_steps:
            print(f"Reached maximum steps ({max_steps}) without calling done.")
        else:
            print("Gemini execution loop ended before 'done' was called.")

    else:
        print(f"Running Code Agent using Anthropic API ({model})...")
        import anthropic
        client = anthropic.Anthropic(api_key=anthropic_key)
        
        messages = [
            {
                "role": "user",
                "content": user_message
            }
        ]

        step = 0
        tools = tools_handler.get_tool_definitions()

        while step < max_steps:
            step += 1
            print(f"\n--- [Agent Step {step}] ---")
            
            try:
                response = client.messages.create(
                    model=model,
                    max_tokens=4000,
                    system=system_prompt,
                    tools=tools,
                    messages=messages
                )
            except Exception as e:
                print(f"Error calling Anthropic API: {e}")
                break

            # Log assistant text
            assistant_text = ""
            for block in response.content:
                if block.type == "text":
                    assistant_text += block.text

            if assistant_text:
                print(f"Agent Thinking:\n{assistant_text}")

            # Append assistant message to history
            messages.append({
                "role": "assistant",
                "content": response.content
            })

            # Process tool calls
            tool_calls = [block for block in response.content if block.type == "tool_use"]
            
            if not tool_calls:
                print("Agent did not call any tools. Ending loop.")
                break

            tool_responses = []
            is_done = False

            for tool_call in tool_calls:
                name = tool_call.name
                args = tool_call.input
                tool_id = tool_call.id
                
                print(f"Agent Tool Call: {name} with args: {json.dumps(args)}")
                
                result = tools_handler.execute_tool(name, args)
                print(f"Tool Response (first 200 chars): {str(result)[:200]}...")
                
                tool_responses.append({
                    "type": "tool_result",
                    "tool_use_id": tool_id,
                    "content": result
                })

                if name == "done":
                    is_done = True

            messages.append({
                "role": "user",
                "content": tool_responses
            })

            if is_done:
                print("Agent called done. Project scaffolding complete!")
                break
        else:
            print(f"Reached maximum steps ({max_steps}) without completing.")
