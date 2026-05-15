"use client";

import Link from "next/link";
import { Draft } from "@/types";
import { STATUS_META } from "@/lib/api";
import { FileText, ExternalLink, Clock } from "lucide-react";

interface DraftCardProps {
  draft: Draft;
}

export function DraftCard({ draft }: DraftCardProps) {
  const meta = STATUS_META[draft.status];
  const date = new Date(draft.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Link href={`/dashboard/drafts/${draft.id}`}>
      <div className="group relative p-5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-violet-500/20 transition-all duration-200 cursor-pointer">
        {/* Glow on hover */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600/0 to-indigo-600/0 group-hover:from-violet-600/5 group-hover:to-indigo-600/5 transition-all duration-300" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-4 h-4 text-violet-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{draft.doc_file_path}</p>
              <a
                href={draft.code_pr_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-0.5 text-xs text-gray-500 hover:text-violet-400 flex items-center gap-1 transition-colors"
              >
                PR #{draft.code_pr_number}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${meta.color}`}>
              {meta.label}
            </span>
            <span className="text-xs text-gray-600 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {date}
            </span>
          </div>
        </div>

        {draft.status === "PR_OPENED" && draft.docs_pr_url && (
          <a
            href={draft.docs_pr_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            View docs PR on GitHub
          </a>
        )}
      </div>
    </Link>
  );
}
