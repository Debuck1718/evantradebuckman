This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Contact form email

The contact form sends inquiries through Resend. Set `RESEND_API_KEY` in the
headquarters app's local environment and Vercel project. The sender defaults to
`Evantra Website <website@evantradebuckman.com>`; override it with
`EVANTRA_EMAIL_FROM` if the verified sender address differs. Submissions go to
`info@evantradebuckman.com` by default; set `CONTACT_TO_EMAIL` to route them to
another monitored inbox. The visitor's email is set as the reply-to address so
the team can respond directly. The Contact page also provides a `mailto:` link
to the public inbox as a fallback to the form. Ensure that inbox is configured
to receive mail independently of Resend's sending-domain verification.
For delivery to the workspace admin inbox, configure the receiving domain and
MX records in Resend, or arrange forwarding from the existing mail provider,
and subscribe to `email.received` at
`https://workspace.evantradebuckman.com/api/webhooks/resend/inbound`. Configure
`RESEND_WEBHOOK_SECRET` on the identity-web workspace deployment, and configure
the same workspace database and a `RESEND_API_KEY` with received-email read
access on the workspace and identity deployments. Apply
`database/002_support_organizations.sql`, `database/009_inbound_reply_to.sql`,
and `database/010_inbound_resend_id.sql` from identity-web
to that database. Deploy and verify
the endpoint before re-enabling the webhook in Resend; send a real test email
and confirm it appears in the admin inbound inbox. Resend's sending-domain
verification alone does not configure inbound delivery.
Monitor failed deliveries in the Resend dashboard and identity-web logs, and
alert on repeated webhook failures or a disabled endpoint. Retries for an
already stored Resend email are deduplicated; older rows created before the
Resend ID was recorded cannot be automatically deduplicated.
Review existing mail hosting before changing MX records: doing so can redirect
mail for every address on the domain. The workspace inbox stores message text
and HTML, not attachments; it currently displays plain text only.
Platform owners and admins can reply from the admin inbox. Replies default to
`info@evantradebuckman.com`; set `INBOUND_REPLY_FROM` on the identity-web
identity deployment to override it with a verified Resend sender. Use a Resend API key
that permits both receiving and sending. Replies are sent to the message's
Reply-To address, or the sender when Reply-To is unavailable (including older
messages received before this field was stored). Sent replies are visible in
Resend, not in the workspace inbox.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
