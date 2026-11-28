import { Router } from "express";

import { HttpFactory } from "../../factory/HttpFactory";
import {
  ClientManagementRateLimit,
  TokenRateLimit,
  whenEnabled,
} from "../middleware/RateLimitMiddleware";

type ClientRegistry =
  ReturnType<typeof HttpFactory.create>["clients"];

export function createClientRoutes(
  clients: ClientRegistry,
): Router {

  const router = Router();
  const controllers = clients.controllers;

  router.get(
    "/:clientId/display-info",
    controllers.displayInfo.handle.bind(
      controllers.displayInfo,
    ),
  );

  router.post(
    "/register",
    whenEnabled(ClientManagementRateLimit),
    controllers.registerClient.handle.bind(
      controllers.registerClient,
    ),
  );

  router.post(
    "/redirect-uris",
    whenEnabled(ClientManagementRateLimit),
    controllers.registerRedirectUri.handle.bind(
      controllers.registerRedirectUri,
    ),
  );

  router.post(
    "/approve",
    whenEnabled(ClientManagementRateLimit),
    controllers.approveClient.handle.bind(
      controllers.approveClient,
    ),
  );

  router.post(
    "/rotate-secret",
    whenEnabled(ClientManagementRateLimit),
    controllers.rotateClientSecret.handle.bind(
      controllers.rotateClientSecret,
    ),
  );

  return router;

}