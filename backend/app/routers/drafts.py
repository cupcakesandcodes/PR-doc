import logging
from fastapi import APIRouter, HTTPException, status
from app.database import get_supabase
from app.models import ApproveDraftRequest, DraftResponse, DraftStatus, RejectDraftRequest
from app.workers.tasks import create_github_pr

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/drafts", tags=["Drafts"])


@router.get("/", response_model=list[DraftResponse])
async def list_drafts(repo_id: str | None = None):
    """List all drafts, optionally filtered by repo_id."""
    db = get_supabase()
    query = db.table("drafts").select("*").order("created_at", desc=True)
    if repo_id:
        query = query.eq("repo_id", repo_id)
    result = query.execute()
    return result.data


@router.get("/{draft_id}", response_model=DraftResponse)
async def get_draft(draft_id: str):
    """Get a single draft by ID."""
    db = get_supabase()
    result = db.table("drafts").select("*").eq("id", draft_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Draft not found")
    return result.data


@router.post("/approve", status_code=status.HTTP_202_ACCEPTED)
async def approve_draft(body: ApproveDraftRequest):
    """Approve a draft — triggers GitHub PR creation."""
    db = get_supabase()
    result = db.table("drafts").select("*, repositories(*)").eq("id", body.draft_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Draft not found")

    draft = result.data
    if draft["status"] not in [DraftStatus.REVIEW_READY]:
        raise HTTPException(status_code=400, detail=f"Draft is in state '{draft['status']}' and cannot be approved")

    repo = draft.get("repositories", {})
    installation_id = repo.get("installation_id")
    docs_repo = repo.get("docs_repo_full_name")

    # Mark as APPROVED immediately in DB
    db.table("drafts").update({"status": DraftStatus.APPROVED}).eq("id", body.draft_id).execute()

    # Queue the GitHub PR creation task
    create_github_pr.delay(
        draft_id=body.draft_id,
        installation_id=installation_id,
        docs_repo_full_name=docs_repo,
    )

    return {"status": "approved", "message": "GitHub PR is being created in the background"}


@router.post("/reject", status_code=status.HTTP_200_OK)
async def reject_draft(body: RejectDraftRequest):
    """Reject a draft."""
    db = get_supabase()
    result = db.table("drafts").select("id").eq("id", body.draft_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Draft not found")

    db.table("drafts").update({
        "status": DraftStatus.REJECTED,
        "rejection_reason": body.reason,
    }).eq("id", body.draft_id).execute()

    return {"status": "rejected"}
