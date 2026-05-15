import hashlib
import hmac
import logging

from fastapi import APIRouter, Header, HTTPException, Request, status

from app.config import get_settings
from app.database import get_supabase
from app.models import WebhookPayload
from app.workers.tasks import process_pr

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


def _verify_signature(payload_bytes: bytes, signature_header: str, secret: str) -> bool:
    """Verify GitHub HMAC-SHA256 webhook signature."""
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(
        secret.encode(), payload_bytes, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header)


@router.post("/github", status_code=status.HTTP_202_ACCEPTED)
async def github_webhook(
    request: Request,
    x_github_event: str = Header(...),
    x_hub_signature_256: str = Header(...),
):
    settings = get_settings()
    payload_bytes = await request.body()

    # ── Security: verify HMAC signature ──────────────────────────────────────
    if not _verify_signature(payload_bytes, x_hub_signature_256, settings.github_webhook_secret):
        logger.warning("Invalid webhook signature received")
        raise HTTPException(status_code=403, detail="Invalid signature")

    # ── Only handle merged PRs ────────────────────────────────────────────────
    if x_github_event != "pull_request":
        return {"status": "ignored", "reason": "not a pull_request event"}

    payload = WebhookPayload.model_validate(await request.json())

    if payload.action != "closed" or not payload.pull_request.merged:
        return {"status": "ignored", "reason": "PR not merged"}

    # ── Idempotency: skip if we already queued this PR ────────────────────────
    db = get_supabase()
    pr_url = payload.pull_request.html_url
    existing = db.table("drafts").select("id").eq("code_pr_url", pr_url).execute()
    if existing.data:
        logger.info(f"Duplicate webhook for PR {pr_url} — skipping")
        return {"status": "ignored", "reason": "already processed"}

    # ── Look up repository config in DB ───────────────────────────────────────
    repo_result = (
        db.table("repositories")
        .select("*")
        .eq("github_repo_id", payload.repository.id)
        .single()
        .execute()
    )
    if not repo_result.data:
        logger.warning(f"Repo {payload.repository.full_name} not registered in PRDoc")
        return {"status": "ignored", "reason": "repository not registered"}

    repo_db = repo_result.data
    installation_id = payload.installation["id"] if payload.installation else repo_db.get("installation_id")

    # ── Queue the processing task immediately ─────────────────────────────────
    process_pr.delay(
        installation_id=installation_id,
        code_repo_full_name=payload.repository.full_name,
        pr_number=payload.pull_request.number,
        pr_title=payload.pull_request.title,
        pr_url=pr_url,
        repo_db_id=repo_db["id"],
        docs_repo_full_name=repo_db["docs_repo_full_name"],
    )

    logger.info(f"Queued process_pr for PR #{payload.pull_request.number}")
    return {"status": "queued", "pr": pr_url}
