import yaml
from pathlib import Path
from typing import Optional
import logging

logger = logging.getLogger(__name__)

DEFAULT_CONFIG = {
    "mappings": [],
    "skip_patterns": ["*.test.*", "*.spec.*", "*_test.py"],
    "max_files_threshold": 20,
    "docs_repo": None,
}


def parse_config(raw_yaml: str) -> dict:
    """Parse the .prdoc.yml config string into a dict."""
    try:
        config = yaml.safe_load(raw_yaml)
        if not isinstance(config, dict):
            return DEFAULT_CONFIG
        return {**DEFAULT_CONFIG, **config}
    except yaml.YAMLError as e:
        logger.warning(f"Failed to parse .prdoc.yml: {e}")
        return DEFAULT_CONFIG


def get_affected_doc_files(changed_files: list[str], config: dict) -> list[dict]:
    """
    Given a list of changed code files, return the list of doc files
    that need updating based on the mappings in .prdoc.yml.

    Config mapping format:
      mappings:
        - code: "src/api/**"
          docs: "docs/api-reference.md"
        - code: "src/auth/**"
          docs: "docs/authentication.md"
    """
    import fnmatch

    affected = []
    seen_docs = set()
    mappings = config.get("mappings", [])

    for changed_file in changed_files:
        for mapping in mappings:
            pattern = mapping.get("code", "")
            doc_path = mapping.get("docs", "")
            if fnmatch.fnmatch(changed_file, pattern) and doc_path not in seen_docs:
                affected.append({"code_file": changed_file, "doc_file": doc_path})
                seen_docs.add(doc_path)

    return affected


def should_skip_file(file_path: str, config: dict) -> bool:
    """Check if a file matches the skip patterns."""
    import fnmatch

    skip_patterns = config.get("skip_patterns", [])
    return any(fnmatch.fnmatch(file_path, pattern) for pattern in skip_patterns)
