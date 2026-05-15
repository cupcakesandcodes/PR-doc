import { Draft, DraftStatus } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchDrafts(repoId?: string): Promise<Draft[]> {
  const url = new URL(`${API_URL}/api/drafts/`);
  if (repoId) url.searchParams.set("repo_id", repoId);
  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch drafts");
  return res.json();
}

export async function fetchDraft(id: string): Promise<Draft> {
  const res = await fetch(`${API_URL}/api/drafts/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch draft");
  return res.json();
}

export async function approveDraft(draftId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/drafts/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ draft_id: draftId }),
  });
  if (!res.ok) throw new Error("Failed to approve draft");
}

export async function rejectDraft(draftId: string, reason?: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/drafts/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ draft_id: draftId, reason }),
  });
  if (!res.ok) throw new Error("Failed to reject draft");
}

export const STATUS_META: Record<DraftStatus, { label: string; color: string }> = {
  PROCESSING:        { label: "Processing",       color: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  REVIEW_READY:      { label: "Needs Review",     color: "bg-amber-500/20 text-amber-300 border-amber-500/30" },
  APPROVED:          { label: "Approved",          color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
  REJECTED:          { label: "Rejected",          color: "bg-red-500/20 text-red-300 border-red-500/30" },
  PR_OPENED:         { label: "PR Opened",         color: "bg-violet-500/20 text-violet-300 border-violet-500/30" },
  SKIPPED_TOO_LARGE: { label: "Skipped (Large)",  color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  NO_CHANGE:         { label: "No Change",         color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  FAILED:            { label: "Failed",            color: "bg-red-700/20 text-red-400 border-red-700/30" },
};
