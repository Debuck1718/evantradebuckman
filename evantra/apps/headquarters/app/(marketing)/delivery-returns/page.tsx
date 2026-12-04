import type { Metadata } from "next";
import Link from "next/link";

import { GlobalFooter, GlobalHeader } from "@/components/layout";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Delivery, Cancellations & Refunds | Evantra",
  description:
    "Learn how Evantra delivers digital products and professional services and how to request a cancellation or refund.",
};

export default function DeliveryReturnsPage() {
  return (
    <>
      <GlobalHeader />
      <main id="main-content" className="bg-white text-[#10182c]">
        <section className="px-6 pb-16 pt-36 sm:px-10 lg:px-16 lg:pb-20 lg:pt-44">
          <div className="mx-auto max-w-7xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#d99e20]">
              Customer Policy
            </p>
            <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
              Delivery, Cancellations &amp; Refunds
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-[#53627b]">
              This policy applies to digital products, software subscriptions,
              and professional services sold by Evantra De-Buckman Ventures.
              It should be read alongside the offer or order confirmation for
              your purchase.
            </p>
            <p className="mt-5 text-sm text-[#7b8798]">
              Last updated: December 4, 2026
            </p>
          </div>
        </section>

        <div className="border-y border-[#10182c]/10 bg-[#f8f9fb] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-4xl space-y-12">
            <section>
              <h2 className="text-2xl font-semibold">1. What this policy covers</h2>
              <div className="mt-4 space-y-4 leading-7 text-[#53627b]">
                <p>
                  Evantra currently offers digital products and software
                  subscriptions, along with technology and professional
                  services such as consulting and coaching. Physical goods are
                  not currently offered for sale through this website, so
                  shipping and physical-item returns do not apply.
                </p>
                <p>
                  The checkout, written proposal, or order confirmation will
                  identify the product or service, price and currency, what is
                  included, and any terms specific to that purchase. Where
                  those terms provide a customer protection that is more
                  favorable than this policy, the purchase-specific term
                  applies.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">2. Digital delivery</h2>
              <div className="mt-4 space-y-4 leading-7 text-[#53627b]">
                <p>
                  Digital access or download instructions are provided
                  electronically after payment is confirmed. The product page
                  or order confirmation states any setup steps and the
                  applicable delivery timeframe. Please ensure the email
                  address and account details supplied with your order are
                  accurate.
                </p>
                <p>
                  If access has not arrived within the stated timeframe, email
                  us with your order reference. We will investigate and restore
                  access or provide another appropriate resolution.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                3. Professional service delivery
              </h2>
              <div className="mt-4 space-y-4 leading-7 text-[#53627b]">
                <p>
                  Before payment, a service offer or agreement will set out the
                  agreed scope, deliverables, fees, schedule or milestones, and
                  how the work will be delivered. Work begins according to
                  that written agreement, after any stated prerequisites are
                  met.
                </p>
                <p>
                  If a schedule or deliverable changes, Evantra will communicate
                  the change and agree any material adjustment with the
                  customer. If Evantra cannot provide a paid service as agreed,
                  contact us so we can arrange a reasonable remedy, which may
                  include completing the work, rescheduling, or refunding the
                  undelivered portion as appropriate.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                4. Cancellations and refunds
              </h2>
              <ul className="mt-4 space-y-4 pl-6 leading-7 text-[#53627b] [&_li]:list-disc">
                <li>
                  <strong className="text-[#10182c]">Digital products:</strong>{" "}
                  You may request a refund within 14 calendar days of purchase
                  if the product has not been accessed or downloaded. This
                  does not limit remedies for a product that was not delivered,
                  is materially defective, or was materially different from its
                  description, or any rights that cannot be excluded by law.
                </li>
                <li>
                  <strong className="text-[#10182c]">Subscriptions:</strong>{" "}
                  You may cancel a subscription at any time using the method
                  stated at checkout or by contacting us before the next
                  renewal. Cancellation stops future renewals; access normally
                  continues through the period already paid. Refunds for an
                  unused subscription period are available where required by
                  law or where the service was not provided as agreed.
                </li>
                <li>
                  <strong className="text-[#10182c]">Professional services:</strong>{" "}
                  If you cancel before work begins, we will refund the amount
                  paid, less any non-recoverable third-party costs that were
                  disclosed and agreed before payment. If work has begun, we
                  may deduct the value of work already completed and agreed
                  non-recoverable costs, and refund any amount paid for
                  undelivered work.
                </li>
                <li>
                  If an order was charged more than once, access was not
                  provided, or a product or service was materially not as
                  described, contact us promptly so we can investigate and
                  provide an appropriate resolution.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">5. How to request help</h2>
              <div className="mt-4 space-y-4 leading-7 text-[#53627b]">
                <p>
                  Email{" "}
                  <a
                    className="font-semibold text-[#0b4f71] underline underline-offset-4"
                    href={`mailto:${siteConfig.email}`}
                  >
                    {siteConfig.email}
                  </a>{" "}
                  with your name, order email, order or transaction reference,
                  and a short description of the issue. Please do not send
                  full card numbers, security codes, passwords, or one-time
                  codes.
                </p>
                <p>
                  We aim to review requests within five business days. Approved
                  refunds are sent to the original payment method within ten
                  business days; the payment provider or bank may take
                  additional time to post the funds. We will contact you if we
                  need more information.
                </p>
                <p>
                  This policy does not take away rights or remedies available
                  under applicable consumer-protection law. Where the law
                  provides a stronger right, the law applies.
                </p>
              </div>
            </section>

            <div className="border-t border-[#10182c]/10 pt-8 text-sm text-[#7b8798]">
              Evantra De-Buckman Ventures operates from Ghana. For other
              questions, see our{" "}
              <Link
                href="/faq"
                className="font-semibold text-[#0b4f71] underline underline-offset-4"
              >
                FAQs
              </Link>{" "}
              or{" "}
              <Link
                href="/contact"
                className="font-semibold text-[#0b4f71] underline underline-offset-4"
              >
                contact us
              </Link>
              .
            </div>
          </div>
        </div>
      </main>
      <GlobalFooter />
    </>
  );
}
