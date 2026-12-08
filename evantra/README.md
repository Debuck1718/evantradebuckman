# Evantra

Monorepo for the Evantra platform and the **public Evantra Identity SDK**.

## Public packages

These packages are published to npm and licensed under MIT. Anyone can
install them to add **Sign in with Evantra** to their own application.

| Package                                                | Install                            | For                                  |
| ------------------------------------------------------ | ---------------------------------- | ------------------------------------ |
| [`@evantra-identity/react`](./packages/identity-react) | `pnpm add @evantra-identity/react` | React, Next.js, React Native, Expo   |
| [`@evantra-identity/sdk`](./packages/sdk)              | `pnpm add @evantra-identity/sdk`   | Servers, desktop apps, CLI, backends |

```bash
npm install @evantra-identity/sdk
npm install @evantra-identity/react
```

Releases publish from CI via npm trusted publishing (OIDC), so every
version carries a signed provenance attestation. Prebuilt tarballs remain
available in [`dist-artifacts/`](./dist-artifacts) for environments that
cannot reach the registry — see the
[Distribution Guide](./docs/distribution.md).

Both implement **OAuth 2.0 Authorization Code flow with PKCE**
(RFC6749, RFC7636, RFC8252). There is no implicit flow and no
client-secret-only flow.

- Full walkthrough: [Client Integration Guide](./docs/identity-client-integration.md)
- Distribution: [Distribution Guide](./docs/distribution.md)
- Releasing: [Publishing Guide](./docs/publishing.md)
- License: [MIT](./LICENSE)

## Workspace layout

```
apps/
  identity/        Evantra Identity API (OAuth, tokens, userinfo)
  identity-web/    Hosted sign-in, registration and developer portal
  headquarters/    Corporate headquarters site
packages/
  sdk/             @evantra-identity/sdk                 (public)
  identity-react/  @evantra-identity/react      (public)
  …                internal workspace packages  (private)
docs/
  identity-client-integration.md
  publishing.md
```

## Development

Requires Node 18+ and pnpm. From this directory:

```bash
pnpm install
pnpm build       # turbo build across the workspace
pnpm typecheck   # turbo typecheck
pnpm lint        # turbo lint
pnpm dev         # turbo dev
```

To work on a single public package:

```bash
pnpm --filter @evantra-identity/sdk build
pnpm --filter @evantra-identity/react build
```

### Workspace assistant

The assistant provider chain runs in the identity-web workspace deployment,
not the Render identity service. AI is disabled unless `EVANTRA_AI_ENABLED=true`.
Set `GEMINI_API_KEY` there to use Gemini as a fallback after OpenAI; configure
`EVANTRA_AI_PROVIDER_ORDER=gemini` to use it first. `GEMINI_MODEL` overrides
the default `gemini-3.8-flash`. Redeploy after changing environment variables.
When enabled, questions and selected workspace context are sent to the
configured provider; knowledge titles, tags, promise titles and calendar titles
are included even when full knowledge content and finance details are disabled.
Review privacy and provider costs before enabling it.

### Vault documents

Vault accepts PDF, Office, text, CSV, JPG and PNG documents up to 10 MB
(decimal) per file, with 100 MB of document capacity per account. Files
are uploaded and downloaded in chunks, encrypted using the server-held
`VAULT_MASTER_KEY`, and stored in PostgreSQL. Titles, tags, filenames and
sizes are not encrypted; this is not zero-knowledge storage. Downloads
are not malware-scanned, so only open files you trust. Incomplete uploads
older than 24 hours are cleaned up when the account begins another upload.
Before deploying, apply `apps/identity-web/database/011_vault_files.sql`
to the confirmed workspace database and verify backups, key recovery and
available database capacity. Losing or changing the master key without a
key migration makes encrypted items unreadable.

## Contributing

Issues and pull requests are welcome. Please run `pnpm typecheck` and
`pnpm build` before opening a PR, and keep the security notes in the
[integration guide](./docs/identity-client-integration.md#10-security-checklist)
true — PKCE on every flow, no client secrets in public clients.

## License

MIT © Evantra De-Buckman Ventures. See [LICENSE](./LICENSE).
