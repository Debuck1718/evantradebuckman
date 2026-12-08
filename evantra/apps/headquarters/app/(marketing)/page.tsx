import Link from "next/link";

import { GlobalHeader, GlobalFooter } from "@/components/layout";

import HeroSection from "@/components/hero/HeroSection";

import { EcosystemSection } from "@/components/home/ecosystem";
import { FeaturedCompaniesSection } from "@/components/home/companies";
import { InnovationCampusSection } from "@/components/home/innovation-campus";
import { ResearchSection } from "@/components/home/research";
import { GlobalImpactSection } from "@/components/home/impact";
import { CallToActionSection } from "@/components/home/cta";

import { CampusNavigator } from "@/components/campus";


export default function HomePage() {
  return (
    <>
      {/* ================================================= */}
      {/* Global Header */}
      {/* ================================================= */}

      <GlobalHeader />

      {/* ================================================= */}
      {/* Main Content */}
      {/* ================================================= */}

      <main
        id="main-content"
        className="relative overflow-x-hidden"
      >
        {/* Hero */}

        <HeroSection />

        {/* Business Ecosystem */}

        <EcosystemSection />

        <section className="border-y border-white/10 bg-[#06131f] px-6 py-20 text-white lg:px-10 lg:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e6b24a]">Evantra Workspace</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">Make room for what matters.</h2>
              <p className="mt-5 text-lg leading-8 text-white/65">Bring your commitments, ideas, calendar and important records together in one place—so you can focus on your next step.</p>
            </div>
            <Link href="/workspace" className="btn-glow shrink-0">Discover Workspace</Link>
          </div>
        </section>

        {/* Evantra Identity */}

        <section className="relative overflow-hidden border-y border-white/10 bg-[#081521] py-24">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(230,178,74,.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(11,79,113,.24),transparent_34%)]" />

          <div className="relative mx-auto grid max-w-[1440px] gap-10 px-6 lg:grid-cols-[1.1fr_.9fr] lg:px-10">
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full border border-ev-gold/25 bg-ev-gold/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-ev-gold">
                Evantra Identity
              </span>
              <h2 className="mt-6 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                A secure public front door for users, developers, and operators.
              </h2>
              <p className="mt-5 text-lg leading-8 text-white/72">
                Evantra Identity is the centralized login, consent, and session layer for the Evantra ecosystem. It keeps authentication consistent while leaving product-specific permissions inside each application.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/identity" className="btn-glow">
                  Open Identity
                </Link>
                <Link href="/identity#docs" className="btn-outline">
                  View standards
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
                <h3 className="text-xl font-semibold text-white">Users</h3>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  Sign in, manage sessions, and move safely between Evantra services.
                </p>
              </article>
              <article className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
                <h3 className="text-xl font-semibold text-white">Developers</h3>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  Register clients, review identity rules, and integrate with OAuth flows.
                </p>
              </article>
              <article className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
                <h3 className="text-xl font-semibold text-white">Workers</h3>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  Review approvals, suggestions, and operational policy with clear accountability.
                </p>
              </article>
              <article className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
                <h3 className="text-xl font-semibold text-white">Terms</h3>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  Keep production identity use governed by documented rules and review.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Featured Centers */}

        <FeaturedCompaniesSection />

        {/* Innovation Campus */}

        <InnovationCampusSection />

        {/* Interactive Campus */}

        <CampusNavigator />

        {/* Research */}

        <ResearchSection />

        {/* Global Impact */}

        <GlobalImpactSection />

        <section className="border-y border-[#10182c]/10 bg-[#f8f9fb] px-6 py-20 sm:px-10 lg:px-16 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-12">
            <div className="max-w-3xl">
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#d99e20]">
                Customer Feedback
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Real words from someone we helped.
              </h2>
              <p className="mt-4 text-base leading-7 text-[#53627b]">
                Our work is grounded in understanding the need, keeping
                commitments clear, and helping people build lasting capability.
                We publish customer comments only when they are genuine and the
                customer has approved their use.
              </p>
              <Link
                href="/customer-feedback"
                className="mt-6 inline-flex items-center justify-center rounded-full border border-[#10182c]/15 px-6 py-3.5 text-sm font-semibold text-[#10182c] transition hover:border-[#e6b24a] hover:bg-white"
              >
                More customer feedback
              </Link>
            </div>

            <figure className="rounded-3xl border border-[#10182c]/10 bg-white p-6 shadow-sm sm:p-8">
              <blockquote className="text-lg leading-8 text-[#27344a] sm:text-xl">
                &ldquo;Small but mighty. You made it possible for us to publish
                our first website. We truly appreciate your guidance, advice,
                and direction. Thank you so much.&rdquo;
              </blockquote>
              <figcaption className="mt-6 border-t border-[#10182c]/10 pt-5">
                <p className="font-semibold text-[#10182c]">Ann Mensah</p>
                <p className="mt-1 text-sm text-[#53627b]">Smart Student Act</p>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Call To Action */}

        <CallToActionSection />
      </main>

      {/* ================================================= */}
      {/* Global Footer */}
      {/* ================================================= */}

      <GlobalFooter />
    </>
  );
}
