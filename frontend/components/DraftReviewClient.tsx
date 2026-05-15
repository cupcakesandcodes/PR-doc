"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactDiffViewer, { DiffMethod } from "react-diff-viewer-continued";
import { Draft } from "@/types";
import { STATUS_META, approveDraft, rejectDraft } from "@/lib/api";
import { Check, X, ExternalLink, FileText, ArrowLeft, Loader2 } from "lucide-react";

interface DraftReviewClientProps {
  draft: Draft;
}

export function DraftReviewClient({ draft }: DraftReviewClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const meta = STATUS_META[draft.status];
  const isReviewable = draft.status === "REVIEW_READY";

  async function handleApprove() {
    setLoading("approve");
    setError("");
    try {
      await approveDraft(draft.id);
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch {
      setError("Failed to approve. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  async function handleReject() {
    if (!showRejectInput) {
      setShowRejectInput(true);
      return;
    }
    setLoading("reject");
    setError("");
    try {
      await rejectDraft(draft.id, rejectReason);
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch {
      setError("Failed to reject. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <FileText className="w-5 h-5 text-violet-400" />
            <h1 className="text-lg font-bold text-white font-mono">{draft.doc_file_path}</h1>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${meta.color}`}>
              {meta.label}
            </span>
            <a
              href={draft.code_pr_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-violet-400 flex items-center gap-1 transition-colors"
            >
              PR #{draft.code_pr_number} <ExternalLink className="w-3 h-3" />
            </a>
            {draft.docs_pr_url && (
              <a
                href={draft.docs_pr_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1 transition-colors"
              >
                View docs PR <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Action buttons */}
        {isReviewable && !done && (
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setShowRejectInput(false); handleApprove(); }}
                disabled={loading !== null}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-all disabled:opacity-50"
              >
                {loading === "approve" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Approve & Open PR
              </button>
              <button
                onClick={handleReject}
                disabled={loading !== null}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 text-sm font-medium transition-all disabled:opacity-50"
              >
                {loading === "reject" ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                {showRejectInput ? "Confirm Reject" : "Reject"}
              </button>
            </div>

            {showRejectInput && (
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Optional: reason for rejection"
                className="w-64 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-violet-500/50"
              />
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-500/20 bg-red-500/5 text-red-400 text-sm">{error}</div>
      )}

      {done && (
        <div className="mb-4 p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-sm">
          ✓ Action completed — redirecting to dashboard…
        </div>
      )}

      {/* Diff Viewer */}
      <div className="rounded-xl border border-white/5 overflow-hidden diff-viewer-container">
        <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.02] border-b border-white/5">
          <span className="text-xs text-gray-500 font-mono">Current docs</span>
          <span className="text-xs text-gray-500 font-mono">AI-generated update</span>
        </div>
        <ReactDiffViewer
          oldValue={draft.original_content}
          newValue={draft.ai_generated_content}
          splitView={true}
          compareMethod={DiffMethod.WORDS}
          useDarkTheme={true}
          styles={{
            variables: {
              dark: {
                diffViewerBackground: "#0d0d14",
                addedBackground: "#0d2818",
                addedColor: "#86efac",
                removedBackground: "#2d0d0d",
                removedColor: "#fca5a5",
                wordAddedBackground: "#166534",
                wordRemovedBackground: "#7f1d1d",
                gutterBackground: "#0a0a10",
                gutterColor: "#4b5563",
              },
            },
          }}
        />
      </div>
    </div>
  );
}
