import express, {
  Express,
  NextFunction,
  Request,
  Response,
} from "express";

import cors from "cors";
import type { CorsOptions } from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";

import { HttpFactory } from "../../factory/HttpFactory";

import { configuredList } from "../security/TrustedHosts";

import { LoggingMiddleware } from "../middleware/LoggingMiddleware";
import { OAuthErrorMiddleware } from "../middleware/OAuthErrorMiddleware";
import { RequestIdMiddleware } from "../middleware/RequestIdMiddleware";
import { ErrorMiddleware } from "../middleware/ErrorMiddleware";
import { HostValidationMiddleware } from "../middleware/HostValidationMiddleware";
import { SameSiteEnforcementMiddleware } from "../middleware/SameSiteEnforcementMiddleware";
import {
  GlobalRateLimit,
  whenEnabled,
} from "../middleware/RateLimitMiddleware";

import { createRoutes } from "../routes";

type HttpRegistry =
  ReturnType<typeof HttpFactory.create>;

/**
 * Configures the Express application.
 *
 * This is the HTTP composition root
 * for Evantra Identity.
 */
export function configureExpress(
  http: HttpRegistry,
): Express {

  const app =
    express();

  // ==========================================================
  // Express
  // ==========================================================

  app.disable(
    "x-powered-by",
  );

  /*
   * Proxy trust.
   *
   * This used to be `true`, which tells
   * Express to believe the left-most
   * X-Forwarded-For entry. Behind the
   * single load balancer this service
   * actually runs behind, that means any
   * client can send its own
   * X-Forwarded-For and pick the IP the
   * rate limiter, audit log and session
   * records all key on — a free pass to
   * bypass every per-IP limit.
   *
   * The trusted hop count is configurable
   * because it depends on the hosting
   * topology. The default of 1 is correct
   * for one managed load balancer in
   * front of the service; set
   * EVANTRA_TRUST_PROXY_HOPS if there are
   * more.
   */
  app.set(
    "trust proxy",
    trustedProxyHops(),
  );

  // ==========================================================
  // Trusted Hosts
  // ==========================================================

  /*
   * Reject requests aimed at a host we
   * do not own. Without this, the Host
   * header flows into generated links
   * and turns the provider into a
   * password-reset-poisoning weapon.
   */
  app.use(
    HostValidationMiddleware,
  );

  // ==========================================================
  // Security Headers
  // ==========================================================

  app.use(
    helmet({

      /*
       * The API speaks JSON to first-party
       * web clients and to developer
       * backends. It never renders HTML, so
       * the document-centric defaults are
       * disabled rather than advertising a
       * policy for pages that do not exist.
       */
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          "default-src": ["'none'"],
          "frame-ancestors": ["'none'"],
          "base-uri": ["'none'"],
          "form-action": ["'none'"],
        },
      },

      crossOriginResourcePolicy: {
        policy: "same-site",
      },

      crossOriginOpenerPolicy: {
        policy: "same-origin",
      },

      referrerPolicy: {
        policy: "no-referrer",
      },

      /*
       * A short, fixed HSTS lifetime keeps
       * the door open for a compliant
       * rollback while still pinning
       * browsers to HTTPS.
       */
      strictTransportSecurity: {
        maxAge: 15552000,
        includeSubDomains: false,
        preload: false,
      },

      frameguard: {
        action: "deny",
      },

      noSniff: true,

    }),
  );

  /*
   * Responses to authenticated requests
   * must never be stored by a shared cache.
   */
  app.use((_request, response, next) => {

    response.setHeader(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private",
    );

    response.setHeader(
      "Pragma",
      "no-cache",
    );

    next();

  });

  app.use(
    applyCors,
  );

  // ==========================================================
  // Middleware
  // ==========================================================

  app.use(
    LoggingMiddleware,
  );

  app.use(
    RequestIdMiddleware,
  );

  app.use(
    compression(),
  );

  app.use(
    cookieParser(),
  );

  // ==========================================================
  // Body Parsers
  // ==========================================================

  /*
   * Bodies are small by nature here:
   * credentials, tokens, client metadata.
   * 100kb is generous for every endpoint
   * and shrinks the memory an attacker can
   * force the process to allocate per
   * connection.
   */
  app.use(
    express.json({

      limit: "100kb",

      strict: true,

    }),
  );

  app.use(
    express.urlencoded({

      extended: false,

      limit: "100kb",

      parameterLimit: 50,

    }),
  );

  /**
   * OAuth endpoints occasionally
   * accept text payloads.
   */
  app.use(
    express.text({
      limit: "100kb",
    }),
  );

  /**
   * Reserved for WebAuthn,
   * signed requests and
   * webhook verification.
   */
  app.use(
    express.raw({
      type: "application/octet-stream",
      limit: "2mb",
    }),
  );

  // ==========================================================
  // Abuse Controls
  // ==========================================================

  /*
   * A coarse ceiling for every route,
   * keyed per client address. Route
   * families that need tighter limits
   * apply their own on top.
   */
  app.use(
    whenEnabled(GlobalRateLimit),
  );

  /*
   * Cookie-authenticated state changes
   * must come from an Evantra origin.
   */
  app.use(
    SameSiteEnforcementMiddleware,
  );

  // ==========================================================
  // Health
  // ==========================================================

  app.get(

    "/health",

    (_request, response) => {

      response.status(200).json({

        status: "ok",

        service:
          "Evantra Identity",

        timestamp:
          new Date().toISOString(),

      });

    },

  );

  /**
   * Kubernetes /
   * Docker readiness.
   */
  app.get(

    "/ready",

    (_request, response) => {

      response.sendStatus(200);

    },

  );

  // ==========================================================
  // Routes
  // ==========================================================

  app.use(
    createRoutes(
      http,
    ),
  );

  // ==========================================================
  // 404
  // ==========================================================

  app.use(

    (_request, response) => {

      response.status(404).json({

        error:
          "not_found",

        error_description:
          "Resource not found.",

      });

    },

  );

  // ==========================================================
  // Error Handling
  // ==========================================================

  /**
   * OAuth RFC6749 errors.
   */
  app.use(
    OAuthErrorMiddleware,
  );

  /**
   * Unexpected application errors.
   */
  app.use(
    ErrorMiddleware,
  );

  return app;

}

/**
 * Number of reverse proxies to trust
 * when resolving the client address.
 */
function trustedProxyHops(): number {

  const configured =
    Number.parseInt(
      process.env.EVANTRA_TRUST_PROXY_HOPS ?? "",
      10,
    );

  if (Number.isFinite(configured) && configured >= 0) {
    return configured;
  }

  return 1;

}

function trustedOrigins(): string[] {
  const configured = configuredList(
    process.env.EVANTRA_ALLOWED_ORIGINS,
  );

  if (configured.length) {
    return configured;
  }

  return [
    "https://identity.evantradebuckman.com",
    "https://workspace.evantradebuckman.com",
    "https://www.evantradebuckman.com",
    "https://evantradebuckman.com",
    "https://evantra-headquarters.onrender.com",
    "http://localhost:3000",
    "http://localhost:3001",
  ];
}

/**
 * OAuth protocol endpoints.
 *
 * These are called by applications Evantra
 * has never seen before — that is the whole
 * point of an OAuth provider. A fixed origin
 * list can never enumerate them, so before
 * this the browser preflight answered without
 * `Access-Control-Allow-Origin` and every
 * in-browser token exchange from a third-party
 * application was blocked by the browser.
 */
const OPEN_CORS_PATHS = new Set([
  "/oauth/token",
  "/oauth/revoke",
  "/oauth/introspect",
  "/oauth/userinfo",
  "/.well-known/openid-configuration",
  "/.well-known/jwks.json",
]);

/**
 * Cross-origin policy.
 *
 * First-party surfaces keep a strict origin
 * allow-list. The OAuth protocol endpoints
 * accept any origin and never answer with
 * `Access-Control-Allow-Credentials`, so no
 * site can ride a visitor's session cookie:
 * the OAuth spec authenticates those calls
 * with client credentials and Bearer tokens,
 * not with cookies.
 */
const corsOptions: CorsOptions = {

  /*
   * The decision depends on the route, so
   * it is made in applyCors below rather
   * than by a static allow-list.
   */
  origin: true,

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Request-Id",
    "X-Session-Id",
    "X-Client-Id",
    "X-Device-Id",
    "X-Device-Name",
    "X-Browser",
    "X-OS",
    "X-Platform",
  ],

  exposedHeaders: [
    "RateLimit",
    "RateLimit-Policy",
    "Retry-After",
    "X-Request-Id",
  ],

  maxAge: 600,

};

/**
 * Applies the cross-origin policy.
 *
 * First-party surfaces get both
 * `Access-Control-Allow-Origin` and
 * `Access-Control-Allow-Credentials`, but
 * only for the origins the product actually
 * runs on — that is what stops any other site
 * from reading cookie-authenticated responses.
 *
 * The OAuth protocol endpoints get
 * `Access-Control-Allow-Origin` for any
 * caller but never the credentials flag, so a
 * third-party application can complete a
 * token exchange in the browser while no site
 * can ride a visitor's session cookie.
 */
function applyCors(
  request: Request,
  response: Response,
  next: NextFunction,
): void {

  const origin = request.headers.origin;

  /*
   * No Origin header: server-to-server, a
   * native client or a same-origin navigation.
   * Not a CORS request.
   */
  if (!origin) {
    cors(corsOptions)(request, response, next);
    return;
  }

  if (OPEN_CORS_PATHS.has(request.path)) {

    cors({
      origin: true,
      credentials: false,
      methods: corsOptions.methods,
      allowedHeaders: corsOptions.allowedHeaders,
      exposedHeaders: corsOptions.exposedHeaders,
      maxAge: corsOptions.maxAge,
    })(request, response, next);

    return;
  }

  if (isFirstPartyOrigin(origin, trustedOrigins())) {
    cors(corsOptions)(request, response, next);
    return;
  }

  /*
   * A foreign origin on a first-party
   * endpoint gets no CORS grant at all, so the
   * browser refuses to expose the response.
   * The request itself still reaches the
   * routes, which enforce their own
   * authentication.
   */
  cors({
    origin: false,
    methods: corsOptions.methods,
    allowedHeaders: corsOptions.allowedHeaders,
    exposedHeaders: corsOptions.exposedHeaders,
  })(request, response, next);

}

function isFirstPartyOrigin(
  origin: string,
  trusted: string[],
): boolean {

  let normalized: string;

  try {
    normalized = new URL(origin).origin.toLowerCase();
  } catch {
    return false;
  }

  return trusted.some(
    (candidate) => candidate.toLowerCase() === normalized,
  );

}
