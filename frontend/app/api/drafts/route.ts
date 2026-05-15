import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";
import * as github from "@/lib/services/github";

export async function GET(req: NextRequest) {
  const supabase = createAdminClient();
  const { searchParams } = new URL(req.url);
  const repoId = searchParams.get("repoId");

  let query = supabase
    .from("drafts")
    .select("*, repositories(full_name)")
    .order("created_at", { ascending: false });

  if (repoId) {
    query = query.eq("repo_id", repoId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest) {
  const supabase = createAdminClient();
  const { draftId, action } = await req.json();

  if (!draftId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (action === "reject") {
    const { error } = await supabase
      .from("drafts")
      .update({ status: "REJECTED" })
      .eq("id", draftId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ status: "rejected" });
  }

  // Handle Approve (Open GitHub PR)
  try {
    const { data: draft, error: fetchError } = await supabase
      .from("drafts")
      .select("*, repositories(*)")
      .eq("id", draftId)
      .single();

    if (fetchError || !draft) throw new Error("Draft not found");

    const installationId = draft.repositories.installation_id;
    const branchName = `prdoc/update-docs-pr-${draft.code_pr_number}-${draft.id.substring(0, 8)}`;

    const prUrl = await github.createDocsPr({
      installationId,
      docsRepoFullName: draft.repositories.docs_repo_full_name,
      filePath: draft.doc_file_path,
      updatedContent: draft.ai_generated_content,
      fileSha: draft.file_sha,
      codePrNumber: draft.code_pr_number,
      codePrUrl: draft.code_pr_url,
      branchName,
    });

    await supabase
      .from("drafts")
      .update({ status: "PR_OPENED", docs_pr_url: prUrl })
      .eq("id", draftId);

    return NextResponse.json({ status: "approved", prUrl });
  } catch (err: any) {
    console.error("Approval failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
