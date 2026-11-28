import { Router } from "express";

import { HttpFactory } from "../../factory/HttpFactory";
import { ExpressHttpAdapter } from "../adapters/express/ExpressHttpAdapter";

import {
  AuthenticationRateLimit,
  ClientManagementRateLimit,
  EmailDeliveryRateLimit,
  RegistrationRateLimit,
  SessionRateLimit,
  TokenRateLimit,
  whenEnabled,
} from "../middleware/RateLimitMiddleware";

type IdentityRegistry =
  ReturnType<typeof HttpFactory.create>["identity"];

/**
 * Identity and browser session routes.
 */
export function createIdentityRoutes(
  identity: IdentityRegistry,
): Router {

  const router = Router();

  const controllers = identity.controllers;

  const authentication =
    controllers.authentication;

  router.post(
    "/authenticate",
    whenEnabled(AuthenticationRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.authenticate,
    ),
  );

  router.post(
    "/register",
    whenEnabled(RegistrationRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.register,
    ),
  );

  router.post(
    "/verify",
    whenEnabled(EmailDeliveryRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.verify,
    ),
  );

  router.post(
    "/logout",
    ExpressHttpAdapter.adapt(
      authentication.logout,
    ),
  );

  router.post(
    "/session",
    whenEnabled(SessionRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.validateSession,
    ),
  );

  router.post(
    "/session/refresh",
    whenEnabled(SessionRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.refreshSession,
    ),
  );

  router.post(
    "/session/touch",
    whenEnabled(SessionRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.touchSession,
    ),
  );

  router.post(
    "/sessions",
    ExpressHttpAdapter.adapt(
      authentication.listSessions,
    ),
  );

  router.delete(
    "/sessions",
    ExpressHttpAdapter.adapt(
      authentication.revokeSession,
    ),
  );

  router.delete(
    "/sessions/all",
    ExpressHttpAdapter.adapt(
      authentication.revokeAllSessions,
    ),
  );

  router.post(
    "/session/rotate",
    ExpressHttpAdapter.adapt(
      authentication.rotateSession,
    ),
  );

  router.post(
    "/session/terminate",
    ExpressHttpAdapter.adapt(
      authentication.terminateSession,
    ),
  );

  router.post(
    "/forgot-password",
    whenEnabled(EmailDeliveryRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.forgotPassword,
    ),
  );

  router.post(
    "/reset-password",
    whenEnabled(AuthenticationRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.resetPassword,
    ),
  );

  router.post(
    "/change-password",
    whenEnabled(AuthenticationRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.changePassword,
    ),
  );

  router.post(
    "/resend-verification",
    whenEnabled(EmailDeliveryRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.resendVerification,
    ),
  );

  router.post(
    "/contact-email/request",
    whenEnabled(EmailDeliveryRateLimit),
    ExpressHttpAdapter.adapt(
      authentication.requestContactEmailChange,
    ),
  );

  router.post(
    "/contact-email/verify",
    ExpressHttpAdapter.adapt(
      authentication.verifyContactEmailChange,
    ),
  );

  return router;

}
