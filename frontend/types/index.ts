export type DraftStatus =
  | "PROCESSING"
  | "REVIEW_READY"
  | "APPROVED"
  | "REJECTED"
  | "PR_OPENED"
  | "SKIPPED_TOO_LARGE"
  | "NO_CHANGE"
  | "FAILED";

export interface Draft {
  id: string;
  repo_id: string;
  code_pr_url: string;
  code_pr_number: number;
  doc_file_path: string;
  original_content: string;
  ai_generated_content: string;
  status: DraftStatus;
  rejection_reason?: string;
  docs_pr_url?: string;
  created_at: string;
}

export interface Repository {
  id: string;
  org_id: string;
  code_repo_full_name: string;
  docs_repo_full_name: string;
  installation_id: number;
  created_at: string;
}
