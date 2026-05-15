import google.generativeai as genai
import logging
from app.config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a precise Technical Writer. Your task is to update documentation based on a code diff.

STRICT RULES:
1. Return ONLY the updated markdown content for the affected section. No explanations, no commentary.
2. Do NOT rewrite sections that are not impacted by the code change.
3. If the code change does NOT impact the provided documentation at all, respond with exactly: NO_CHANGE_REQUIRED
4. Maintain the EXACT same tone, formatting, and style as the existing documentation.
5. Keep code examples accurate — update them if function signatures, parameters, or behaviour changed.
6. Be surgical: change as few words as possible while being accurate."""


def generate_doc_update(
    code_diff: str,
    current_doc_content: str,
    doc_file_path: str,
    pr_title: str,
    pr_url: str,
) -> str:
    """
    Send the code diff + current doc to Gemini and get back the updated markdown.
    Returns the updated markdown string, or 'NO_CHANGE_REQUIRED' if no update needed.
    """
    settings = get_settings()
    
    if not settings.gemini_api_key:
        logger.error("GEMINI_API_KEY is not set.")
        raise ValueError("GEMINI_API_KEY is missing.")

    genai.configure(api_key=settings.gemini_api_key)
    
    # We use gemini-1.5-pro or gemini-1.5-flash
    model = genai.GenerativeModel(
        model_name="gemini-1.5-pro",
        system_instruction=SYSTEM_PROMPT
    )

    user_prompt = f"""## Code PR
Title: {pr_title}
URL: {pr_url}

## Code Diff
```diff
{code_diff[:12000]}  
```

## Current Documentation File: `{doc_file_path}`
```markdown
{current_doc_content[:8000]}
```

Based on the code diff above, update the documentation. Return only the complete updated markdown content."""

    try:
        response = model.generate_content(user_prompt)
        result = response.text.strip()
        logger.info(f"Gemini response received for {doc_file_path}: {len(result)} chars")
        return result
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        raise
