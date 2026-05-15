import { fetchDrafts } from "@/lib/api";
import { DraftCard } from "@/components/DraftCard";
import { Draft } from "@/types";
import { LayoutDashboard, GitMerge, Clock, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let drafts: Draft[] = [];
  let error = false;

  try {
    drafts = await fetchDrafts();
  } catch {
    error = true;
  }

  const pending = drafts.filter((d) => d.status === "REVIEW_READY");
  const approved = drafts.filter((d) => ["APPROVED", "PR_OPENED"].includes(d.status));
  const rejected = drafts.filter((d) => d.status === "REJECTED");
  const total = drafts.length;

  const approvalRate = total > 0 ? Math.round(((approved.length) / total) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-1">
          <LayoutDashboard className="w-5 h-5 text-violet-400" />
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
        </div>
        <p className="text-sm text-gray-500">Review AI-generated documentation drafts before they become real PRs.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Total Drafts", value: total, icon: GitMerge, color: "text-violet-400" },
          { label: "Needs Review", value: pending.length, icon: Clock, color: "text-amber-400" },
          { label: "Approved", value: approved.length, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Approval Rate", value: `${approvalRate}%`, icon: CheckCircle2, color: "text-indigo-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="p-4 rounded-xl border border-white/5 bg-white/[0.02]">
            <Icon className={`w-4 h-4 ${color} mb-2`} />
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-red-400 text-sm">
          ⚠️ Could not connect to the PRDoc API. Make sure the backend is running.
        </div>
      )}

      {/* Drafts sections */}
      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Needs Review ({pending.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pending.map((d) => <DraftCard key={d.id} draft={d} />)}
          </div>
        </section>
      )}

      {approved.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-widest mb-3">
            Approved ({approved.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {approved.map((d) => <DraftCard key={d.id} draft={d} />)}
          </div>
        </section>
      )}

      {rejected.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-red-400 uppercase tracking-widest mb-3">
            Rejected ({rejected.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rejected.map((d) => <DraftCard key={d.id} draft={d} />)}
          </div>
        </section>
      )}

      {!error && drafts.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
            <GitMerge className="w-7 h-7 text-violet-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No drafts yet</h3>
          <p className="text-sm text-gray-500 max-w-xs">
            Merge a code PR on GitHub and PRDoc will automatically generate a documentation draft here.
          </p>
        </div>
      )}
    </div>
  );
}
