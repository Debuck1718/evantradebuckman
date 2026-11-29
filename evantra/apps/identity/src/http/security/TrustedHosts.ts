/**
 * Hosts this identity provider answers for.
 *
 * The Host header is attacker-controlled, so
 * an allow-list is the only safe way to use
 * it. But the same allow-list is also the
 * thing that decides whether the provider is
 * reachable at all: a host that is missing
 * here is refused before any route runs, so
 * every sign-in, every OAuth redirect and
 * every token exchange fails at once.
 *
 * That is exactly what happened when the
 * allow-list was introduced — it was derived
 * only from the browser-facing origins, so
 * the API host that the identity web app,
 * the SDK and every third-party OAuth client
 * actually call was not on it.
 *
 * Two rules keep that from recurring:
 *
 *   1. The deployment the service ships with
 *      is always recognised. A correctly
 *      deployed service needs no extra
 *      variable to stay reachable.
 *   2. The public API URL is a host source in
 *      its own right, not something that is
 *      only read for CORS origins.
 *
 * EVANTRA_ALLOWED_HOSTS still wins when it is
 * set, so a deployment that knows its own
 * topology keeps full control. Loopback and IP
 * literals are accepted by the middleware so
 * container health checks keep working.
 */

/**
 * Hostnames the Evantra deployment is served
 * on out of the box.
 *
 * The identity web app, the SDK and the
 * published documentation all point at
 * these, so they must never be rejected.
 */
const DEPLOYED_HOSTS = [
  "identity.evantradebuckman.com",
  "workspace.evantradebuckman.com",
  "www.evantradebuckman.com",
  "evantradebuckman.com",
  "evantra-headquarters.onrender.com",
];

/**
 * Reads a comma-separated list from the
 * environment.
 */
export function configuredList(
  value: string | undefined,
): string[] {
  return (
    value
      ?.split(",")
      .map((entry) => entry.trim())
      .filter(Boolean) ?? []
  );
}

/**
 * Extracts a lowercase hostname from a URL,
 * a scheme-less URL or a bare hostname.
 *
 * Malformed entries are skipped rather than
 * allowed to reject every request.
 */
export function hostnameOf(
  value: string,
): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  try {
    return new URL(
      trimmed.includes("://")
        ? trimmed
        : `https://${trimmed}`,
    ).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Returns the hostnames a request may be
 * addressed to.
 */
export function trustedHosts(): string[] {
  const explicit = configuredList(
    process.env.EVANTRA_ALLOWED_HOSTS,
  ).map((host) => (host.split(":")[0] ?? "").toLowerCase());

  /*
   * An empty allow-list would mean "accept
   * anything", which is the password-reset
   * poisoning hole this exists to close.
   * Fall back to the deployment's own hosts
   * instead.
   */
  if (explicit.some(Boolean)) {
    return Array.from(
      new Set([
        ...explicit.filter(Boolean),
        ...DEPLOYED_HOSTS,
      ]),
    );
  }

  const derived: string[] = [...DEPLOYED_HOSTS];

  const sources = [
    process.env.EVANTRA_ALLOWED_ORIGINS,
    process.env.EVANTRA_IDENTITY_WEB_URL,
    process.env.EVANTRA_IDENTITY_API_URL,
    process.env.NEXT_PUBLIC_IDENTITY_API_URL,
    process.env.IDENTITY_API_URL,
  ];

  for (const source of sources) {
    for (const entry of configuredList(source)) {
      const hostname = hostnameOf(entry);

      if (hostname) {
        derived.push(hostname);
      }
    }
  }

  return Array.from(new Set(derived));
}

/**
 * Whether a hostname is a network address
 * rather than a DNS name.
 *
 * Health probes connect straight to the
 * container by IP, so these are never
 * resolvable from the internet and cannot be
 * used for host header poisoning.
 */
export function isIpLiteral(host: string): boolean {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return true;
  }

  return /^[0-9a-f:.]+$/i.test(host) && host.includes(":");
}
