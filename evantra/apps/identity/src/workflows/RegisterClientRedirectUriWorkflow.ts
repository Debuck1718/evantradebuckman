import {
  ClientService,
  ClientRedirectUri,
  ClientRedirectUriService,
  RedirectUri,
} from "../client";

import {
  IdGenerator,
} from "../platform/IdGenerator";

import {
  HttpError,
  HttpStatus,
} from "../http";

/**
 * Registers a Redirect URI
 * for an OAuth Client.
 */
export class RegisterClientRedirectUriWorkflow {
  constructor(
    private readonly clients: ClientService,
    private readonly redirectUris: ClientRedirectUriService,
    private readonly ids: IdGenerator,
  ) {}

  async execute(params: {
    clientId: string;
    redirectUri: string;
    primary?: boolean;
    ownerAccountId: string;
  }): Promise<ClientRedirectUri> {

    const client =
      await this.clients.findByClientId(
        params.clientId
      );

    if (!client) {
      throw new HttpError(
        HttpStatus.NOT_FOUND,
        "Client not found.",
      );
    }

    if (client.ownerAccountId !== params.ownerAccountId) {
      throw new HttpError(
        HttpStatus.FORBIDDEN,
        "You do not own this client.",
      );
    }

    const redirect =
      ClientRedirectUri.create({
        id: this.ids.redirectUri(),
        clientId: client.id,
        redirectUri: RedirectUri.from(
          params.redirectUri
        ),
        primary: params.primary ?? false,
      });

    await this.redirectUris.register(
      redirect
    );

    return redirect;
  }
}