"""Optional operator-provisioned LLMLingua-2 subprocess. No default downloads.
Run only in an operator-reviewed, network-isolated Python environment.
"""
import json
import os
import sys
from pathlib import Path
from contextlib import redirect_stdout

def main():
    model = Path(os.environ["LLMLINGUA_MODEL_DIR"]).resolve(strict=True)
    if not model.is_dir():
        raise ValueError("Local model directory required")
    request = json.load(sys.stdin)
    texts = request.get("texts")
    if not isinstance(texts, list) or not 1 <= len(texts) <= 16 or any(not isinstance(t, str) or len(t) > 4000 for t in texts):
        raise ValueError("Invalid input")
    with redirect_stdout(sys.stderr):
        from llmlingua import PromptCompressor
        compressor = PromptCompressor(model_name=str(model), device_map="cpu", use_llmlingua2=True)
        results = [
            compressor.compress_prompt([text], rate=0.6, use_context_level_filter=False,
                                       force_reserve_digit=True,
                                       force_tokens=["not", "no", "never", ";", "."])["compressed_prompt"]
            for text in texts
        ]
    print(json.dumps(results, ensure_ascii=False))

if __name__ == "__main__":
    main()
