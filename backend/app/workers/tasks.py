import logging
import uuid
from datetime import datetime, timezone

import sentry_sdk
from celery import shared_task

from app.database import get_supabase
from app.models import DraftStatus
from app.services import gemini, github

from app.services.config_parser import (
    get_affected_doc_files,
    parse_config,
    should_skip_file,
)
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)

MAX_FILES_THRESHOLD = 20


@celery_app.task(bind=True, max_retries=3, default_retry_delay=30, name="tasks.process_pr")
def process_pr(
    self,
    installation_id: int,
    code_repo_full_name: str,
    pr_number: int,
    pr_title: str,
    pr_url: str,
    repo_db_id: str,
    docs_repo_full_name: str,
):
    """
    Core Celery task: extract diff → map to docs → call Claude → persist drafts.
    """
    db = get_supabase()

    try:
        # ── 1. Fetch diff ─────────────────────────────────────────────────────
        changed_files, combined_diff = github.get_pr_diff(
            installation_id, code_repo_full_name, pr_number
        )
        logger.info(f"[process_pr] PR #{pr_number} changed {len(changed_files)} files")

        # ── 2. Guard: skip massive PRs ─────────────────────────────────────────
        if len(changed_files) > MAX_FILES_THRESHOLD:
            logger.warning(f"PR #{pr_number} exceeds threshold — marking SKIPPED_TOO_LARGE")
            db.table("drafts").insert({
                "id": str(uuid.uuid4()),
                "repo_id": repo_db_id,
                "code_pr_url": pr_url,
                "code_pr_number": pr_number,
                "doc_file_path": "N/A",
                "original_content": "",
                "ai_generated_content": "",
                "status": DraftStatus.SKIPPED_TOO_LARGE,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }).execute()
            return

        # ── 3. Fetch & parse .prdoc.yml ───────────────────────────────────────
        raw_config = github.get_prdoc_config(installation_id, code_repo_full_name)
        config = parse_config(raw_config or "")

        # Filter out test/skip files
        filtered_files = [f for f in changed_files if not should_skip_file(f, config)]

        # ── 4. Map code files → doc files ─────────────────────────────────────
        affected_docs = get_affected_doc_files(filtered_files, config)
        if not affected_docs:
            logger.info(f"No doc mappings found for PR #{pr_number} — marking NO_CHANGE")
            return

        # ── 5. For each affected doc, generate an update ──────────────────────
        for mapping in affected_docs:
            doc_file_path = mapping["doc_file"]
            try:
                current_content, file_sha = github.get_doc_file_content(
                    installation_id, docs_repo_full_name, doc_file_path
                )
            except Exception as e:
                logger.error(f"Could not fetch {doc_file_path}: {e}")
                continue

            ai_content = gemini.generate_doc_update(

                code_diff=combined_diff,
                current_doc_content=current_content,
                doc_file_path=doc_file_path,
                pr_title=pr_title,
                pr_url=pr_url,
            )

            status = (
                DraftStatus.NO_CHANGE
                if ai_content == "NO_CHANGE_REQUIRED"
                else DraftStatus.REVIEW_READY
            )

            db.table("drafts").insert({
                "id": str(uuid.uuid4()),
                "repo_id": repo_db_id,
                "code_pr_url": pr_url,
                "code_pr_number": pr_number,
                "doc_file_path": doc_file_path,
                "original_content": current_content,
                "ai_generated_content": ai_content,
                "file_sha": file_sha,
                "status": status,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }).execute()

            logger.info(f"Draft created for {doc_file_path} — status: {status}")

    except Exception as exc:
        logger.error(f"process_pr task failed: {exc}")
        sentry_sdk.capture_exception(exc)
        raise self.retry(exc=exc)


@celery_app.task(bind=True, max_retries=3, default_retry_delay=30, name="tasks.create_github_pr")
def create_github_pr(self, draft_id: str, installation_id: int, docs_repo_full_name: str):
    """
    After a user approves a draft in the dashboard, this task opens the real GitHub PR.
    """
    db = get_supabase()
    try:
        result = db.table("drafts").select("*").eq("id", draft_id).single().execute()
        draft = result.data

        branch_name = f"prdoc/update-docs-pr-{draft['code_pr_number']}-{draft_id[:8]}"

        pr_url = github.create_docs_pr(
            installation_id=installation_id,
            docs_repo_full_name=docs_repo_full_name,
            file_path=draft["doc_file_path"],
            updated_content=draft["ai_generated_content"],
            file_sha=draft["file_sha"],
            code_pr_number=draft["code_pr_number"],
            code_pr_url=draft["code_pr_url"],
            code_pr_title=f"PR #{draft['code_pr_number']}",
            branch_name=branch_name,
        )

        db.table("drafts").update({
            "status": DraftStatus.PR_OPENED,
            "docs_pr_url": pr_url,
        }).eq("id", draft_id).execute()

        logger.info(f"Docs PR opened: {pr_url}")
        return pr_url

    except Exception as exc:
        logger.error(f"create_github_pr failed for draft {draft_id}: {exc}")
        sentry_sdk.capture_exception(exc)
        raise self.retry(exc=exc)
