import {
  Router,
} from "express";

import {
  HttpFactory,
} from "../../factory/HttpFactory";

import {
  TokenRateLimit,
  whenEnabled,
} from "../middleware/RateLimitMiddleware";

type OAuthRegistry =
  ReturnType<
    typeof HttpFactory.create
  >["oauth"];

/**
 * OAuth Routes
 */
export function createOAuthRoutes(
  oauth: OAuthRegistry,
): Router {

  const router =
    Router();

  // ======================================================
  // Authorization Endpoint
  // ======================================================

  router.get(
    "/authorize",

    oauth.controllers.authorization
      .handle
      .bind(
        oauth.controllers.authorization,
      ),
  );

  // ======================================================
  // Token Endpoint
  // ======================================================

  router.post(
    "/token",

    whenEnabled(TokenRateLimit),

    oauth.controllers.token
      .handle
      .bind(
        oauth.controllers.token,
      ),
  );

  // ======================================================
  // Token Revocation
  // ======================================================

  router.post(
    "/revoke",

    whenEnabled(TokenRateLimit),

    oauth.controllers.revokeToken
      .handle
      .bind(
        oauth.controllers.revokeToken,
      ),
  );

  // ======================================================
  // Token Introspection
  // ======================================================

  router.post(
    "/introspect",

    whenEnabled(TokenRateLimit),

    oauth.controllers.introspectToken
      .handle
      .bind(
        oauth.controllers.introspectToken,
      ),
  );

  router.get(
  "/userinfo",

  oauth.controllers.userInfo
    .handle
    .bind(
      oauth.controllers.userInfo,
    ),
);

  return router;
}