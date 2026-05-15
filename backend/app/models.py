from pydantic import BaseModel
from typing import Optional
from enum import Enum
import datetime


# ---------------------------------------------------------------------------
# GitHub Webhook Payloads
# ---------------------------------------------------------------------------

class GithubUser(BaseModel):
    login: str
    id: int


class GithubRepo(BaseModel):
    id: int
    name: str
    full_name: str
    private: bool
    html_url: str


class GithubPullRequest(BaseModel):
    number: int
    title: str
    html_url: str
    merged: bool
    base: dict
    head: dict
    user: GithubUser


class WebhookPayload(BaseModel):
    action: str
    pull_request: GithubPullRequest
    repository: GithubRepo
    installation: Optional[dict] = None


# ---------------------------------------------------------------------------
# Draft Status
# ---------------------------------------------------------------------------

class DraftStatus(str, Enum):
    PROCESSING = "PROCESSING"
    REVIEW_READY = "REVIEW_READY"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    PR_OPENED = "PR_OPENED"
    SKIPPED_TOO_LARGE = "SKIPPED_TOO_LARGE"
    NO_CHANGE = "NO_CHANGE"
    FAILED = "FAILED"


# ---------------------------------------------------------------------------
# API Request / Response Models
# ---------------------------------------------------------------------------

class DraftResponse(BaseModel):
    id: str
    repo_id: str
    code_pr_url: str
    code_pr_number: int
    doc_file_path: str
    original_content: str
    ai_generated_content: str
    status: DraftStatus
    created_at: datetime.datetime


class ApproveDraftRequest(BaseModel):
    draft_id: str


class RejectDraftRequest(BaseModel):
    draft_id: str
    reason: Optional[str] = None
