import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  RegisterClientWorkflow,
  ValidateBrowserSessionWorkflow,
} from "../../workflows";

/**
 * Returns true for an absolute
 * http(s) URL.
 */
function isHttpUrl(value: string): boolean {

  try {

    const url = new URL(value);

    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );

  } catch {

    return false;

  }

}

/**
 * Registers a new OAuth client.
 */
export class RegisterClientController {
  constructor(
    private readonly workflow:
      RegisterClientWorkflow,
    private readonly validateSession:
      ValidateBrowserSessionWorkflow,
  ) {}

  async handle(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const sessionId =
        String(
          request.cookies?.evantra_session_id ??
            request.cookies?.session_id ??
            request.header("x-session-id") ??
            "",
        ).trim();

      if (!sessionId) {
        response.status(401).json({
          error: {
            code: "UNAUTHENTICATED",
            message: "An authenticated session is required.",
          },
        });
        return;
      }

      const session =
        await this.validateSession.execute({ sessionId });

      const ownerAccountId =
        session.identity.accountId;

      const name =
        String(request.body.name ?? "").trim();

      const slug =
        String(request.body.slug ?? "").trim();

      const homepageUrl =
        request.body.homepageUrl !== undefined
          ? String(request.body.homepageUrl).trim()
          : undefined;

      const description =
        request.body.description !== undefined
          ? String(request.body.description).trim()
          : undefined;

      const firstParty =
        request.body.firstParty === true ||
        request.body.firstParty === "true";

      /*
       * "public" for browser and native apps, which
       * must never hold a secret. Anything else stays
       * confidential so the default is unchanged.
       */
      const clientType =
        request.body.clientType === "public"
          ? "public"
          : "confidential";

      /*
       * Optional explicit scope set. The workflow
       * applies the OIDC identity defaults when this
       * is omitted, so a client that says nothing
       * still gets a working sign-in.
       */
      const requestedScopes =
        Array.isArray(request.body.scopes)
          ? request.body.scopes
              .map((scope: unknown) =>
                String(scope ?? "").trim(),
              )
              .filter(Boolean)
          : undefined;

      if (
        !name ||
        !slug
      ) {
        response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message:
              "name and slug are required.",
          },
        });

        return;
      }

      /*
       * Normalise before validating so
       * "Acme Dashboard" and "acme-dashboard"
       * cannot slip past the slug format
       * check and then collide in the
       * database as a raw 500.
       */
      const normalizedSlug =
        slug
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, "-")
          .replace(/-{2,}/g, "-")
          .replace(/^-+|-+$/g, "");

      if (
        normalizedSlug.length < 2 ||
        normalizedSlug.length > 63
      ) {
        response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message:
              "Slug must be between 2 and 63 characters using lowercase letters, numbers and hyphens.",
          },
        });

        return;
      }

      if (name.length > 120) {
        response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message:
              "Application name must be 120 characters or fewer.",
          },
        });

        return;
      }

      if (description && description.length > 1000) {
        response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message:
              "Description must be 1000 characters or fewer.",
          },
        });

        return;
      }

      if (homepageUrl && !isHttpUrl(homepageUrl)) {
        response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message:
              "Homepage URL must be an absolute http(s) URL.",
          },
        });

        return;
      }

      const payload: {
        ownerAccountId: string;
        name: string;
        slug: string;
        homepageUrl?: string;
        description?: string;
        firstParty?: boolean;
        clientType?: "public" | "confidential";
        scopes?: string[];
      } = {
        ownerAccountId,
        name,
        slug: normalizedSlug,
        firstParty,
        clientType,
      };

      if (requestedScopes) {
        payload.scopes = requestedScopes;
      }

      if (homepageUrl) {
        payload.homepageUrl = homepageUrl;
      }

      if (description) {
        payload.description = description;
      }

      const result =
        await this.workflow.execute(payload);

      response.status(201).json({
        client: {
          id: result.client.id,
          ownerAccountId:
            result.client.ownerAccountId,
          clientId:
            result.client.clientId.value(),
          name: result.client.name,
          slug: result.client.slug,
          homepageUrl:
            result.client.homepageUrl,
          description:
            result.client.description,
          firstParty:
            result.client.firstParty,
          clientType:
            result.client.isPublic()
              ? "public"
              : "confidential",
          scopes: requestedScopes ?? [
            "openid",
            "profile",
            "email",
          ],
          status:
            result.client.getStatus(),
          createdAt:
            result.client.createdAt.toISOString(),
        },
        clientSecret:
          result.clientSecret,
      });
    } catch (error) {
      next(error);
    }
  }
}
