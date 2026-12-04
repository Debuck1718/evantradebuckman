import type { Metadata } from "next";
import Link from "next/link";

import { GlobalFooter, GlobalHeader } from "@/components/layout";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Evantra",
  description:
    "Answers about Evantra products, digital delivery, professional services, payments, and customer support.",
};

const questions = [
  {
    question: "What is Evantra De-Buckman Ventures?",
    answer:
      "Evantra De-Buckman Ventures is a Ghana-based technology business. Its work includes digital products and software, technology and engineering, and professional services such as consulting and coaching.",
  },
  {
    question: "What can I purchase from Evantra?",
    answer:
      "Availability depends on the product or service listing. Offerings may include digital products, software subscriptions, and scoped technology, consulting, or coaching services. A product or service is available to purchase only when its official checkout or written offer is provided.",
  },
  {
    question: "How do I pay?",
    answer:
      "Use only the payment method and currency shown on the official checkout or invoice for your order. The total price, what is included, and any recurring billing terms are shown before you confirm. Never send card details, passwords, or one-time codes by email or social media.",
  },
  {
    question: "When will I receive a digital product?",
    answer:
      "Access is provided electronically after payment is confirmed. Any setup or access timeframe shown on the product listing or order confirmation applies. If you have not received access within that stated timeframe, contact us with your order or transaction reference.",
  },
  {
    question: "How are consulting, coaching, and other services delivered?",
    answer:
      "Before payment, the written offer or service agreement should describe the agreed scope, deliverables, fees, schedule, and communication method. We confirm service commencement and milestones through that written agreement.",
  },
  {
    question: "Does Evantra currently ship physical goods?",
    answer:
      "No physical goods are currently offered for purchase through this website. The delivery policy therefore covers digital products and professional services, not shipping or physical returns.",
  },
  {
    question: "Can I cancel or request a refund?",
    answer:
      "Yes, subject to the product or service type and the applicable terms. Our delivery, cancellation, and refund policy explains eligibility and how to contact us.",
    href: "/delivery-returns",
    linkLabel: "Read the Delivery, Cancellations & Refunds Policy",
  },
  {
    question: "How do software subscription cancellations work?",
    answer:
      "Any renewal frequency, next charge date, and cancellation instructions are shown before you subscribe. Unless the offer states otherwise, cancellation stops the next renewal; access remains available until the end of the already-paid period. Statutory rights and eligible refund requests are not affected.",
  },
  {
    question: "What if I have a payment or access problem?",
    answer:
      `Email ${siteConfig.email} with your name, the email used for the order, and the order or transaction reference. Do not include full card numbers, security codes, passwords, or one-time codes.`,
  },
  {
    question: "Where can I share feedback?",
    answer:
      "We welcome direct feedback and publish customer stories only with the customer's approval. Visit our Customer Feedback page to learn how to share your experience.",
    href: "/customer-feedback",
    linkLabel: "Customer Feedback",
  },
];

export default function FAQPage() {
  return (
    <>
      <GlobalHeader />
      <main id="main-content" className="bg-white text-[#10182c]">
        <section className="px-6 pb-16 pt-36 sm:px-10 lg:px-16 lg:pb-20 lg:pt-44">
          <div className="mx-auto max-w-7xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#d99e20]">
              Support
            </p>
            <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
              Frequently Asked Questions
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-[#53627b]">
              Clear information about Evantra, digital products, professional
              services, payments, and support.
            </p>
          </div>
        </section>

        <section className="border-y border-[#10182c]/10 bg-[#f8f9fb] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-4xl divide-y divide-[#10182c]/10">
            {questions.map((item) => (
              <details key={item.question} className="group py-6">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold marker:content-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b4f71]">
                  {item.question}
                  <span
                    aria-hidden="true"
                    className="text-2xl leading-none text-[#d99e20] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-4 max-w-3xl text-base leading-7 text-[#53627b]">
                  {item.answer}
                </p>
                {item.href && (
                  <Link
                    href={item.href}
                    className="mt-3 inline-block text-sm font-semibold text-[#0b4f71] underline underline-offset-4"
                  >
                    {item.linkLabel}
                  </Link>
                )}
              </details>
            ))}
          </div>
          <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-[#10182c]/10 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-semibold">Still need help?</h2>
            <p className="mt-2 leading-7 text-[#53627b]">
              Contact Evantra and include enough detail for us to identify your
              question or order.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex rounded-full bg-[#e6b24a] px-6 py-3 text-sm font-semibold text-[#091522] transition hover:bg-[#f0c261]"
            >
              Contact us
            </Link>
          </div>
        </section>
      </main>
      <GlobalFooter />
    </>
  );
}
