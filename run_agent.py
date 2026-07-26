import os
import argparse
import json
from preprocess.parser import parse_architecture
from agent.loop import run_agent_loop

def main():
    gemini_key = os.environ.get("GEMINI_API_KEY")
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY")
    
    default_model = "gemini-flash-lite-latest" if gemini_key else "claude-3-5-sonnet-latest"

    parser = argparse.ArgumentParser(description="Code Agent: Generates project code based on system architecture specs.")
    parser.add_argument("--arch", required=True, help="Path to Architecture Documentation (Markdown)")
    parser.add_argument("--views", required=True, help="Path to Architecture View (PlantUML)")
    parser.add_argument("--out", required=True, help="Output directory to generate scaffolded code")
    parser.add_argument("--model", default=None, help=f"LLM model to use (default: {default_model})")
    parser.add_argument("--max-steps", type=int, default=40, help="Maximum agent loop iterations")

    args = parser.parse_args()

    # Determine which model to run
    model = args.model if args.model is not None else default_model

    # Verify input files exist
    if not os.path.exists(args.arch):
        print(f"Error: Architecture Documentation file not found at '{args.arch}'")
        return
    if not os.path.exists(args.views):
        print(f"Error: Architecture View file not found at '{args.views}'")
        return

    # Create output directory
    os.makedirs(args.out, exist_ok=True)
    out_dir = os.path.abspath(args.out)

    print("==========================================")
    print("           SPACE FRACTIONS AGENT          ")
    print("==========================================")
    print(f"Arch spec: {args.arch}")
    print(f"Views spec: {args.views}")
    print(f"Output dir: {out_dir}")
    print(f"Model:     {model}")
    print("==========================================\n")

    # Step 1: Preprocessing
    try:
        parsed_spec = parse_architecture(args.arch, args.views, model=model)
        spec_path = os.path.join(out_dir, "architecture_spec.json")
        with open(spec_path, "w", encoding="utf-8") as f:
            json.dump(parsed_spec, f, indent=2)
        print(f"Successfully preprocessed architecture spec. Saved to {spec_path}\n")
    except Exception as e:
        print(f"Error during preprocessing step: {e}")
        return

    # Step 2: Running Agent Loop
    try:
        print("Starting Code Agent execution loop...")
        run_agent_loop(parsed_spec, out_dir, model=model, max_steps=args.max_steps)
        print("\nCode Agent execution complete!")
    except Exception as e:
        print(f"Error during agent execution: {e}")

if __name__ == "__main__":
    main()
