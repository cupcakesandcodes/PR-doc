import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase-server";
import * as github from "@/lib/services/github";
import { parseConfig, getAffectedDocFiles, shouldSkipFile } from "@/lib/services/config-parser";
import { generateDocUpdate } from "@/lib/services/gemini";
import { v4 as uuidv4 } from "uuid";

// ── Signature Verification ───────────────────────────────────────────────────
function verifySignature(payload: string, signature: string, secret: string) {
  const hmac = crypto.createHmac("sha256", secret);
  const digest = "sha256=" + hmac.update(payload).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}

export async function POST(req: NextRequest) {
  const settings = {
    webhookSecret: process.env.GITHUB_WEBHOOK_SECRET,
  };

  const signature = req.headers.get("x-hub-signature-256");
  const event = req.headers.get("x-github-event");
  console.log(`Incoming GitHub webhook: ${event}`);
  const payloadText = await req.text();

  // 1. Verify Signature
  if (!signature || !settings.webhookSecret || !verifySignature(payloadText, signature, settings.webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  const payload = JSON.parse(payloadText);

  // 2. Only handle merged Pull Requests
  if (event !== "pull_request") {
    return NextResponse.json({ status: "ignored", reason: "not a pull_request event" });
  }

  if (payload.action !== "closed" || !payload.pull_request.merged) {
    return NextResponse.json({ status: "ignored", reason: "PR not merged" });
  }

  const prUrl = payload.pull_request.html_url;
  const prNumber = payload.pull_request.number;
  const prTitle = payload.pull_request.title;
  const repoFullName = payload.repository.full_name;
  const installationId = payload.installation?.id;

  if (!installationId) {
    return NextResponse.json({ error: "Missing installation ID" }, { status: 400 });
  }

  const supabase = createAdminClient();

  // 3. Idempotency Check
  const { data: existing } = await supabase
    .from("drafts")
    .select("id")
    .eq("code_pr_url", prUrl)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ status: "ignored", reason: "already processed" });
  }

  // 4. Look up repository in DB
  const { data: repoDb } = await supabase
    .from("repositories")
    .select("*")
    .eq("github_repo_id", payload.repository.id)
    .single();

  if (!repoDb) {
    return NextResponse.json({ status: "ignored", reason: "repository not registered" }, { status: 200 });
  }

  // ── 5. Process in Background (Async) ─────────────────────────────────────────
  // Note: On Vercel, this might time out if it takes >10s.
  // We use a "fire and forget" pattern here, but for production SaaS, 
  // you should use Inngest or a separate worker.
  
  const processTask = async () => {
    try {
      console.log(`Processing PR #${prNumber} for ${repoFullName}`);
      // a. Fetch Diff
      const { changedFiles, combinedDiff } = await github.getPrDiff(installationId, repoFullName, prNumber);

      // b. Fetch Config
      const rawConfig = await github.getPrdocConfig(installationId, repoFullName);
      const config = parseConfig(rawConfig || "");

      // c. Filter & Map
      const filteredFiles = changedFiles.filter(f => !shouldSkipFile(f, config));
      const affectedDocs = getAffectedDocFiles(filteredFiles, config);

      if (affectedDocs.length === 0) return;

      // d. Generate updates for each doc
      for (const mapping of affectedDocs) {
        const docPath = mapping.doc_file;
        try {
          const { content: currentContent, sha: fileSha } = await github.getDocFileContent(
            installationId,
            repoDb.docs_repo_full_name,
            docPath
          );

          const aiContent = await generateDocUpdate({
            codeDiff: combinedDiff,
            currentDocContent: currentContent,
            docFilePath: docPath,
            prTitle,
            prUrl
          });

          const status = aiContent === "NO_CHANGE_REQUIRED" ? "NO_CHANGE" : "REVIEW_READY";

          await supabase.from("drafts").insert({
            id: uuidv4(),
            repo_id: repoDb.id,
            code_pr_url: prUrl,
            code_pr_number: prNumber,
            doc_file_path: docPath,
            original_content: currentContent,
            ai_generated_content: aiContent,
            file_sha: fileSha,
            status: status,
          });

        } catch (err) {
          console.error(`Error processing doc ${docPath}:`, err);
        }
      }
    } catch (err) {
      console.error("Background task failed:", err);
    }
  };

  // Trigger background task
  // In Next.js 15+, you would use: event.waitUntil(processTask())
  // For now, we just invoke it and don't await.
  processTask();

  return NextResponse.json({ status: "queued", pr: prUrl }, { status: 202 });
}
