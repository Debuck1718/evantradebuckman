import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  VAULT_FILE_CHUNK_BYTES,
  VAULT_FILE_EXTENSIONS,
  VAULT_FILE_MAX_BYTES,
} from "../../../../workspace/lib/vault-files";
import {
  requireAuthenticatedAccount,
  workspaceErrorResponse,
} from "../../_store";
import { isVaultConfigured } from "../../_vault-crypto";
import {
  beginVaultFile,
  cancelVaultFileUpload,
  finishVaultFile,
  getVaultFileChunk,
  VaultStorageLimitError,
  VaultUploadError,
  writeVaultFileChunk,
} from "../../repository";
import { vaultRequestSchema } from "../../validation";

const beginSchema = vaultRequestSchema.omit({ content: true }).extend({
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .regex(/^[^/\\\x00-\x1f\x7f]+$/),
  fileSize: z.number().int().min(1).max(VAULT_FILE_MAX_BYTES),
});
const idSchema = z.string().uuid();

function failure(error: unknown): NextResponse {
  if (
    error instanceof VaultStorageLimitError ||
    error instanceof VaultUploadError
  ) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return workspaceErrorResponse(error, "Unable to process the vault document.");
}

function requestParams(
  request: NextRequest,
): { id: string; index: number } | null {
  const id = idSchema.safeParse(request.nextUrl.searchParams.get("id"));
  const rawIndex = request.nextUrl.searchParams.get("index");
  if (!id.success || rawIndex === null || !/^[0-4]$/.test(rawIndex))
    return null;
  return { id: id.data, index: Number(rawIndex) };
}

async function readChunk(request: NextRequest): Promise<Buffer> {
  const reader = request.body?.getReader();
  if (!reader) throw new VaultUploadError("An upload chunk is required.");
  const parts: Buffer[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > VAULT_FILE_CHUNK_BYTES) {
        await reader.cancel();
        throw new VaultUploadError("Upload chunk exceeds the size limit.");
      }
      parts.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(parts, length);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 },
    );
  }
  try {
    if (!isVaultConfigured())
      return NextResponse.json(
        { error: "Vault encryption is not configured." },
        { status: 503 },
      );
    const accountId = await requireAuthenticatedAccount(request);
    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: "Invalid document request." },
          { status: 400 },
        );
      }
      throw error;
    }
    const finish = z.object({ id: idSchema }).safeParse(body);
    if (finish.success) {
      const item = await finishVaultFile(accountId, finish.data.id);
      return NextResponse.json(
        { item },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const parsed = beginSchema.safeParse(body);
    if (!parsed.success || !VAULT_FILE_EXTENSIONS.test(parsed.data.fileName)) {
      return NextResponse.json(
        { error: "Choose a supported document or image up to 10 MB." },
        { status: 400 },
      );
    }
    const id = await beginVaultFile(accountId, parsed.data);
    return NextResponse.json(
      { id },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 },
    );
  }
  try {
    if (!isVaultConfigured())
      return NextResponse.json(
        { error: "Vault encryption is not configured." },
        { status: 503 },
      );
    const accountId = await requireAuthenticatedAccount(request);
    const params = requestParams(request);
    if (!params)
      return NextResponse.json(
        { error: "Invalid upload parameters." },
        { status: 400 },
      );
    const data = await readChunk(request);
    await writeVaultFileChunk(accountId, params.id, params.index, data);
    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    if (!isVaultConfigured())
      return NextResponse.json(
        { error: "Vault encryption is not configured." },
        { status: 503 },
      );
    const accountId = await requireAuthenticatedAccount(request);
    const params = requestParams(request);
    if (!params)
      return NextResponse.json(
        { error: "Invalid download parameters." },
        { status: 400 },
      );
    const data = await getVaultFileChunk(accountId, params.id, params.index);
    if (!data)
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 },
      );
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 },
    );
  }
  try {
    const accountId = await requireAuthenticatedAccount(request);
    const id = idSchema.safeParse(request.nextUrl.searchParams.get("id"));
    if (!id.success)
      return NextResponse.json(
        { error: "Invalid upload id." },
        { status: 400 },
      );
    const removed = await cancelVaultFileUpload(accountId, id.data);
    if (!removed)
      return NextResponse.json(
        { error: "Incomplete upload not found." },
        { status: 404 },
      );
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return failure(error);
  }
}
