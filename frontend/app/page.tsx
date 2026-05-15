import Link from "next/link";
import { GitPullRequest, Zap, Shield, GitMerge, ArrowRight, CheckCircle } from "lucide-react";

const features = [
  {
    icon: GitMerge,
    title: "Webhook-Triggered",
    description: "Fires the moment a PR is merged on GitHub. Zero manual steps required.",
  },
  {
    icon: Zap,
    title: "AI-Generated Drafts",
    description: "Claude analyses the exact diff and surgically updates only the affected doc sections.",
  },
  {
    icon: Shield,
    title: "Human Approved",
    description: "Every draft goes through your dashboard first. PRDoc never auto-merges anything.",
  },
];

const steps = [
  { num: "01", title: "Merge your code PR", desc: "Business as usual. GitHub fires a webhook to PRDoc." },
  { num: "02", title: "AI reads the diff", desc: "Claude analyses what changed and identifies the affected docs." },
  { num: "03", title: "Review the draft", desc: "See a clean side-by-side diff in your PRDoc dashboard." },
  { num: "04", title: "Approve & merge", desc: "One click opens the real docs PR. Docs stay fresh forever." },
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background glows */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[5%] w-[500px] h-[500px] rounded-full bg-indigo-600/8 blur-[100px]" />
      </div>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 pt-28 pb-20">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          Now in open beta — free for public repos
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white max-w-3xl leading-[1.05]">
          Docs that write
          <span className="block bg-gradient-to-r from-violet-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
            themselves.
          </span>
        </h1>

        <p className="mt-6 text-lg text-gray-400 max-w-xl leading-relaxed">
          PRDoc hooks into GitHub and automatically raises a documentation PR every time you merge a code PR.
          AI-generated, human-approved.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/dashboard"
            className="group flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-violet-500/20 transition-all duration-200"
          >
            Get started free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-6 py-3 rounded-xl border border-white/10 hover:border-white/20 bg-white/[0.03] hover:bg-white/[0.06] text-gray-300 text-sm font-medium transition-all duration-200"
          >
            <GitPullRequest className="w-4 h-4" />
            View on GitHub
          </a>
        </div>

        {/* Social proof */}
        <div className="mt-12 flex items-center gap-6 text-xs text-gray-600">
          {["No credit card required", "Free for open source", "Setup in 5 minutes"].map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-violet-500" />
              {t}
            </span>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group p-6 rounded-2xl border border-white/5 bg-white/[0.02] hover:border-violet-500/20 hover:bg-white/[0.04] transition-all duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4 group-hover:bg-violet-500/15 transition-colors">
                <Icon className="w-5 h-5 text-violet-400" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 pb-32">
        <h2 className="text-2xl font-bold text-white text-center mb-12">How it works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {steps.map(({ num, title, desc }) => (
            <div key={num} className="flex gap-4 p-5 rounded-xl border border-white/5 bg-white/[0.02]">
              <span className="text-2xl font-bold text-violet-500/30 font-mono leading-none pt-0.5">{num}</span>
              <div>
                <h4 className="text-sm font-semibold text-white mb-1">{title}</h4>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing CTA ────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-2xl mx-auto px-6 pb-32 text-center">
        <div className="p-10 rounded-2xl border border-violet-500/20 bg-gradient-to-b from-violet-600/5 to-indigo-600/5">
          <h2 className="text-3xl font-bold text-white mb-3">Start for free today</h2>
          <p className="text-gray-400 mb-8">
            Free forever for public repos. $29/month for private repos.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold shadow-xl shadow-violet-500/20 transition-all duration-200"
          >
            Install GitHub App
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
