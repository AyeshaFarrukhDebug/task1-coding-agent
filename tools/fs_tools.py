import os
import subprocess

class AgentTools:
    def __init__(self, workspace_root: str):
        self.workspace_root = os.path.abspath(workspace_root)
        if not os.path.exists(self.workspace_root):
            os.makedirs(self.workspace_root)

    def _resolve_path(self, relative_path: str) -> str:
        # Prevent directory traversal
        abs_path = os.path.abspath(os.path.join(self.workspace_root, relative_path))
        if not abs_path.startswith(self.workspace_root):
            raise ValueError(f"Path traversal detected: {relative_path} is outside workspace")
        return abs_path

    def read_file(self, path: str) -> str:
        full_path = self._resolve_path(path)
        if not os.path.exists(full_path):
            return f"Error: File '{path}' does not exist."
        if os.path.isdir(full_path):
            return f"Error: '{path}' is a directory. Use list_files or check details."
        try:
            with open(full_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception as e:
            return f"Error reading file '{path}': {str(e)}"

    def write_file(self, path: str, content: str) -> str:
        full_path = self._resolve_path(path)
        parent_dir = os.path.dirname(full_path)
        if not os.path.exists(parent_dir):
            os.makedirs(parent_dir)
        try:
            with open(full_path, "w", encoding="utf-8") as f:
                f.write(content)
            return f"Success: File '{path}' written successfully."
        except Exception as e:
            return f"Error writing file '{path}': {str(e)}"

    def create_directory(self, path: str) -> str:
        full_path = self._resolve_path(path)
        try:
            os.makedirs(full_path, exist_ok=True)
            return f"Success: Directory '{path}' created successfully."
        except Exception as e:
            return f"Error creating directory '{path}': {str(e)}"

    def list_files(self) -> str:
        files_list = []
        for root, dirs, files in os.walk(self.workspace_root):
            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, self.workspace_root)
                files_list.append(rel_path)
            for d in dirs:
                full_path = os.path.join(root, d)
                rel_path = os.path.relpath(full_path, self.workspace_root)
                files_list.append(rel_path + "/")
        if not files_list:
            return "Workspace is empty."
        return "\n".join(sorted(files_list))

    def run_command(self, command: str) -> str:
        try:
            result = subprocess.run(
                command,
                shell=True,
                cwd=self.workspace_root,
                capture_output=True,
                text=True,
                timeout=30
            )
            out = f"STDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
            if result.returncode != 0:
                out += f"\nCommand failed with return code {result.returncode}"
            return out
        except subprocess.TimeoutExpired:
            return "Error: Command timed out after 30 seconds."
        except Exception as e:
            return f"Error running command '{command}': {str(e)}"

    def get_tool_definitions(self) -> list:
        return [
            {
                "name": "read_file",
                "description": "Read the contents of a file in the workspace.",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "path": {
                            "type": "string",
                            "description": "Relative path of the file to read"
                        }
                    },
                    "required": ["path"]
                }
            },
            {
                "name": "write_file",
                "description": "Write or overwrite the content of a file in the workspace. Parents are created automatically.",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "path": {
                            "type": "string",
                            "description": "Relative path of the file to write"
                        },
                        "content": {
                            "type": "string",
                            "description": "The exact content to write in the file"
                        }
                    },
                    "required": ["path", "content"]
                }
            },
            {
                "name": "create_directory",
                "description": "Create a directory in the workspace.",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "path": {
                            "type": "string",
                            "description": "Relative path of the directory to create"
                        }
                    },
                    "required": ["path"]
                }
            },
            {
                "name": "list_files",
                "description": "Recursively list all files and directories in the workspace.",
                "input_schema": {
                    "type": "object",
                    "properties": {}
                }
            },
            {
                "name": "run_command",
                "description": "Run a non-interactive shell command in the workspace directory (e.g. running tests, lint checks, or creating files).",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "command": {
                            "type": "string",
                            "description": "The shell command to run"
                        }
                    },
                    "required": ["command"]
                }
            },
            {
                "name": "done",
                "description": "Call this tool to signal that all project scaffolding tasks have been completed and verified successfully.",
                "input_schema": {
                    "type": "object",
                    "properties": {}
                }
            }
        ]

    def execute_tool(self, name: str, args: dict) -> str:
        if name == "read_file":
            return self.read_file(args.get("path", ""))
        elif name == "write_file":
            return self.write_file(args.get("path", ""), args.get("content", ""))
        elif name == "create_directory":
            return self.create_directory(args.get("path", ""))
        elif name == "list_files":
            return self.list_files()
        elif name == "run_command":
            return self.run_command(args.get("command", ""))
        elif name == "done":
            return "Success: Work completed."
        else:
            return f"Error: Unknown tool '{name}'"
