import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, FolderLock, ListChecks, Sparkles, WalletCards } from "lucide-react";

import { GlobalFooter, GlobalHeader } from "@/components/layout";

const workspaceUrl = process.env.NEXT_PUBLIC_WORKSPACE_WEB_URL ?? "https://workspace.evantradebuckman.com";

export const metadata: Metadata = {
  title: "Evantra Workspace",
  description: "Bring commitments, notes, calendar and important records together in Evantra Workspace.",
  alternates: { canonical: "/workspace" },
};

const features = [
  { icon: ListChecks, title: "Keep commitments visible", text: "Record promises and due dates so important commitments have a place to live." },
  { icon: CalendarDays, title: "Make time for what matters", text: "Schedule events and focus blocks alongside your other workspace information." },
  { icon: BookOpen, title: "Build your knowledge", text: "Capture notes, research and ideas so you can find them again when you need them." },
  { icon: FolderLock, title: "Keep records in your Vault", text: "Store private notes and documents with encryption at rest, accessible through your account." },
  { icon: WalletCards, title: "See your financial picture", text: "Record income and expenses to keep a simple view of your finances." },
  { icon: Sparkles, title: "Find your next step", text: "Ask the Workspace Assistant for a briefing using the workspace context available to it." },
];

export default function WorkspacePage() {
  return (
    <>
      <GlobalHeader />
      <main id="main-content" className="overflow-hidden bg-[#06131f] text-white">
        <section className="relative px-6 pb-20 pt-40 lg:px-10 lg:pb-28 lg:pt-48">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(230,178,74,.15),transparent_35%),radial-gradient(circle_at_90%_50%,rgba(11,79,113,.3),transparent_40%)]" />
          <div className="relative mx-auto grid max-w-[1440px] items-center gap-14 lg:grid-cols-2">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#e6b24a]">Evantra Workspace</p>
              <h1 className="mt-6 text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">Make room for what matters.</h1>
              <p className="mt-6 text-lg leading-8 text-white/70">Your commitments, ideas, time and important records belong together. Evantra Workspace gives you one place to bring them into focus and move forward with clarity.</p>
              <div className="mt-9 flex flex-wrap gap-4">
                <a href={`${workspaceUrl}/workspace/hub`} className="btn-glow">Open Workspace <ArrowRight size={17} aria-hidden="true" /></a>
                <a href="#how-it-helps" className="btn-outline">See how it helps</a>
              </div>
              <p className="mt-5 text-sm text-white/45">Sign in with your Evantra ID to get started.</p>
            </div>
            <div className="rounded-[2rem] border border-white/10 bg-[#0b2030]/90 p-6 shadow-[0_35px_100px_rgba(0,0,0,.35)] sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e6b24a]">A more connected day</p>
              <h2 className="mt-4 text-2xl font-semibold">From an idea to your next action.</h2>
              <div className="mt-7 space-y-3">
                {[
                  ["01", "Capture", "Save an idea or note while it is fresh."],
                  ["02", "Commit", "Give the work a clear promise and due date."],
                  ["03", "Make time", "Schedule a focus block to move it forward."],
                  ["04", "Return with context", "Find your notes and records when you need them."],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <span className="text-sm font-semibold text-[#e6b24a]">{number}</span>
                    <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-white/55">{description}</p></div>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-white/40">An example of how the tools can work together.</p>
            </div>
          </div>
        </section>

        <section id="how-it-helps" className="border-t border-white/10 px-6 py-20 lg:px-10 lg:py-28">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e6b24a]">Built for everyday progress</p>
            <h2 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">Less scattered. More intentional.</h2>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/60">Whether you are working on a project or managing personal responsibilities, bring the details you rely on into one place.</p>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-[1.5rem] border border-white/10 bg-white/[0.035] p-6">
                  <Icon size={22} className="text-[#e6b24a]" aria-hidden="true" />
                  <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-white/60">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 bg-[#0a1a28] px-6 py-20 lg:px-10">
          <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e6b24a]">Your information</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight">Useful tools, with clear boundaries.</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/65">Vault content is encrypted at rest using a server-managed key; titles, tags and filenames are not encrypted. It is not zero-knowledge encryption. When AI is enabled, your question and selected workspace context may be sent to an AI provider.</p>
            </div>
            <div className="rounded-[1.5rem] border border-[#e6b24a]/20 bg-[#e6b24a]/5 p-7">
              <CheckCircle2 className="text-[#e6b24a]" size={24} aria-hidden="true" />
              <h3 className="mt-4 text-xl font-semibold">Start with what matters to you.</h3>
              <p className="mt-3 text-sm leading-6 text-white/60">Use one tool or bring several together. Workspace is connected to your Evantra ID, so your account is your starting point across the ecosystem.</p>
              <a href={`${workspaceUrl}/workspace/hub`} className="btn-glow mt-6">Explore Workspace <ArrowRight size={17} aria-hidden="true" /></a>
              <Link href="/identity" className="ml-4 inline-block text-sm text-white/65 underline underline-offset-4 hover:text-white">Learn about Evantra ID</Link>
            </div>
          </div>
        </section>
      </main>
      <GlobalFooter />
    </>
  );
}
