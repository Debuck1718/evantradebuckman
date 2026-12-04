import type { Metadata } from "next";
import Link from "next/link";

import { GlobalFooter, GlobalHeader } from "@/components/layout";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Customer Feedback | Evantra",
  description:
    "Share feedback about your experience with Evantra. Customer comments are published only with permission.",
};

export default function CustomerFeedbackPage() {
  return (
    <>
      <GlobalHeader />
      <main id="main-content" className="bg-white text-[#10182c]">
        <section className="px-6 pb-16 pt-36 sm:px-10 lg:px-16 lg:pb-20 lg:pt-44">
          <div className="mx-auto max-w-7xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#d99e20]">
              Customer Experience
            </p>
            <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
              Customer Feedback
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-[#53627b]">
              Honest feedback helps Evantra improve its digital products and
              professional services.
            </p>
          </div>
        </section>

        <section className="border-y border-[#10182c]/10 bg-[#f8f9fb] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-2xl font-semibold">
              How we work with customers and learners
            </h2>
            <p className="mt-4 max-w-3xl leading-7 text-[#53627b]">
              We aim to understand the real need, agree on clear expectations,
              and deliver work that helps people move forward. Our services
              include technology work, consulting, coaching, and mentoring.
              These are Evantra&apos;s working commitments, not customer
              quotations or promised outcomes.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Listen before proposing",
                  description:
                    "We start by understanding the customer, the problem, and what a useful result would look like.",
                },
                {
                  title: "Keep commitments clear",
                  description:
                    "We agree on scope, deliverables, timing, and fees before work begins, then communicate material changes.",
                },
                {
                  title: "Build capability",
                  description:
                    "Where coaching or mentoring is part of the engagement, we focus on practical guidance people can apply.",
                },
              ].map((principle) => (
                <article
                  key={principle.title}
                  className="rounded-2xl border border-[#10182c]/10 bg-white p-6"
                >
                  <h3 className="text-lg font-semibold">{principle.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#53627b]">
                    {principle.description}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-[#10182c]/10 bg-white p-6 sm:p-8">
              <h3 className="text-lg font-semibold">
                Founder-led work and mentoring references
              </h3>
              <p className="mt-3 leading-7 text-[#53627b]">
                The founder identified the following organizations in
                connection with prior personal work or mentoring. They are
                listed as experience references only; no testimonial,
                endorsement, or customer outcome is attributed to them here.
              </p>
              <ul className="mt-5 flex flex-wrap gap-3">
                {["Nick's Media", "ROLAC", "Youth Africa Forum (YAF Inc)"].map(
                  (organization) => (
                    <li
                      key={organization}
                      className="rounded-full border border-[#10182c]/10 bg-[#f8f9fb] px-4 py-2 text-sm font-medium"
                    >
                      {organization}
                    </li>
                  ),
                )}
              </ul>
            </div>

            <div className="mt-10 rounded-3xl border border-[#10182c]/10 bg-white p-8 sm:p-12">
              <h2 className="text-2xl font-semibold">
                Share your experience
              </h2>
              <div className="mt-5 space-y-4 leading-7 text-[#53627b]">
                <p>
                  We are gathering direct feedback and approved customer
                  stories. We do not publish a customer quotation or imply an
                  organization&apos;s endorsement without confirming the source
                  and receiving permission for the exact wording and
                  attribution.
                </p>
                <p>
                  If you have purchased an Evantra product or worked with us,
                  send your comments and tell us whether we may publish them.
                  We will confirm the final wording and attribution with you
                  before anything is shared publicly. Sharing feedback is
                  voluntary and does not affect the service you receive.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="inline-flex rounded-full bg-[#e6b24a] px-6 py-3 text-sm font-semibold text-[#091522] transition hover:bg-[#f0c261]"
                >
                  Share feedback
                </Link>
                <a
                  href={`mailto:${siteConfig.email}?subject=Evantra%20customer%20feedback`}
                  className="inline-flex rounded-full border border-[#10182c]/15 px-6 py-3 text-sm font-semibold text-[#10182c] transition hover:bg-[#f8f9fb]"
                >
                  Email {siteConfig.email}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <GlobalFooter />
    </>
  );
}
