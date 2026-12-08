import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mock, test } from "node:test";
import { NextRequest } from "next/server.js";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
process.env.VAULT_MASTER_KEY = "test-key-not-for-production";
const { getWorkspacePool } = await import("../app/api/workspace/_database.ts");
const route = await import("../app/api/workspace/vault/files/route.ts");
const { encryptVaultBytes, decryptVaultBytes } =
  await import("../app/api/workspace/_vault-crypto.ts");
const itemId = "b207bc01-fde1-4601-8a8b-2d47c884994f";
const url = "https://workspace.example.com/api/workspace/vault/files";
const chunkSize = 2_000_000;

function request(path = "", method = "GET", body, account = "owner") {
  return new NextRequest(`${url}${path}`, {
    method,
    headers: {
      origin: "https://workspace.example.com",
      cookie: `evantra_session_id=${account}`,
    },
    ...(body === undefined
      ? {}
      : { body: Buffer.isBuffer(body) ? body : JSON.stringify(body) }),
  });
}

function setup() {
  const state = { item: null, chunks: new Map() };
  mock.method(globalThis, "fetch", async (_url, options) => {
    const { sessionId } = JSON.parse(options.body);
    return Response.json({ account: { id: sessionId } });
  });
  async function query(sql, params = []) {
    if (/SELECT id FROM identity.accounts/.test(sql))
      return { rows: [{ id: params[0] }] };
    if (/FROM workspace.workspaces AS w/.test(sql))
      return { rows: [{ id: "workspace" }] };
    if (
      /INSERT INTO workspace.members/.test(sql) ||
      /^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) ||
      /SELECT id FROM workspace.workspaces WHERE/.test(sql) ||
      /created_at < NOW/.test(sql)
    )
      return { rows: [] };
    if (/COALESCE\(SUM\(file_size\)/.test(sql))
      return { rows: [{ total: String(state.item?.file_size ?? 0) }] };
    if (/INSERT INTO workspace.vault_items/.test(sql)) {
      state.item = {
        id: itemId,
        account_id: params[1],
        category: params[2],
        title: params[3],
        iv: params[5],
        auth_tag: params[6],
        key_version: params[7],
        tags: params[8],
        file_name: params[9],
        file_size: params[10],
        file_status: "uploading",
        is_favorite: false,
        created_at: new Date(),
        updated_at: new Date(),
        encrypted_payload: null,
      };
      return { rows: [{ id: itemId }] };
    }
    if (/SELECT file_size FROM workspace.vault_items/.test(sql)) {
      return {
        rows:
          state.item?.id === params[0] &&
          state.item.account_id === params[2] &&
          state.item.file_status === "uploading"
            ? [state.item]
            : [],
      };
    }
    if (/INSERT INTO workspace.vault_file_chunks/.test(sql)) {
      state.chunks.set(params[1], {
        chunk_size: params[2],
        encrypted_payload: params[3],
        iv: params[4],
        auth_tag: params[5],
        key_version: params[6],
      });
      return { rows: [] };
    }
    if (/SELECT COUNT\(\*\)/.test(sql))
      return {
        rows: [
          {
            count: String(state.chunks.size),
            total: String(
              [...state.chunks.values()].reduce(
                (sum, c) => sum + c.chunk_size,
                0,
              ),
            ),
          },
        ],
      };
    if (/UPDATE workspace.vault_items SET file_status/.test(sql)) {
      state.item.file_status = "ready";
      return { rows: [state.item] };
    }
    if (/FROM workspace.vault_file_chunks c JOIN/.test(sql)) {
      const chunk =
        state.item?.id === params[0] &&
        state.item.account_id === params[2] &&
        state.item.file_status === "ready"
          ? state.chunks.get(params[3])
          : undefined;
      return { rows: chunk ? [chunk] : [] };
    }
    if (/DELETE FROM workspace.vault_items WHERE id/.test(sql)) {
      const removed =
        state.item?.id === params[0] &&
        state.item.account_id === params[2] &&
        state.item.file_status === "uploading";
      if (removed) {
        state.item = null;
        state.chunks.clear();
      }
      return { rowCount: removed ? 1 : 0 };
    }
    throw new Error(`unexpected SQL: ${sql}`);
  }
  const pool = getWorkspacePool();
  mock.method(pool, "query", query);
  mock.method(pool, "connect", async () => ({ query, release() {} }));
  return state;
}

test("a 10 MB document round trips, is private and is encrypted", async () => {
  const state = setup();
  try {
    const file = randomBytes(10_000_000);
    const begin = await route.POST(
      request("", "POST", {
        title: "Test",
        category: "contract",
        tags: [],
        fileName: "test.pdf",
        fileSize: file.length,
      }),
    );
    assert.equal(begin.status, 201);
    assert.equal((await begin.json()).id, itemId);
    assert.equal(
      (await route.POST(request("", "POST", { id: itemId }))).status,
      400,
    );
    for (let i = 0; i < 5; i++) {
      const part = file.subarray(
        i * chunkSize,
        Math.min((i + 1) * chunkSize, file.length),
      );
      assert.equal(
        (await route.PUT(request(`?id=${itemId}&index=${i}`, "PUT", part)))
          .status,
        200,
      );
      assert.notDeepEqual(
        Buffer.from(state.chunks.get(i).encrypted_payload, "base64"),
        part,
      );
    }
    assert.equal(
      (await route.GET(request(`?id=${itemId}&index=0`))).status,
      404,
    );
    const done = await route.POST(request("", "POST", { id: itemId }));
    assert.equal(done.status, 200);
    assert.equal((await done.json()).item.fileSize, file.length);
    assert.equal(
      (
        await route.GET(
          request(`?id=${itemId}&index=0`, "GET", undefined, "other"),
        )
      ).status,
      404,
    );
    const parts = [];
    for (let i = 0; i < 5; i++) {
      const response = await route.GET(request(`?id=${itemId}&index=${i}`));
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control"), /no-store/);
      parts.push(Buffer.from(await response.arrayBuffer()));
    }
    assert.deepEqual(Buffer.concat(parts), file);
    state.chunks.get(0).auth_tag = Buffer.alloc(16).toString("base64");
    assert.equal(
      (await route.GET(request(`?id=${itemId}&index=0`))).status,
      500,
    );
    assert.equal(
      (await route.DELETE(request(`?id=${itemId}`, "DELETE"))).status,
      404,
    );
  } finally {
    mock.restoreAll();
  }
});

test("rejects uploads exceeding the account quota", async () => {
  const state = setup();
  try {
    state.item = { file_size: 95_000_000 };
    const result = await route.POST(
      request("", "POST", {
        title: "Test",
        category: "contract",
        tags: [],
        fileName: "file.pdf",
        fileSize: 10_000_000,
      }),
    );
    assert.equal(result.status, 400);
    assert.match((await result.json()).error, /storage limit/);
  } finally {
    mock.restoreAll();
  }
});

test("validates size, type and chunk bounds and supports safe cancellation", async () => {
  setup();
  try {
    const metadata = {
      title: "Test",
      category: "contract",
      tags: [],
      fileName: "file.pdf",
      fileSize: 10_000_000,
    };
    assert.equal(
      (
        await route.POST(
          request("", "POST", { ...metadata, fileSize: 10_000_001 }),
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await route.POST(
          request("", "POST", { ...metadata, fileName: "file.exe" }),
        )
      ).status,
      400,
    );
    assert.equal((await route.POST(request("", "POST", metadata))).status, 201);
    assert.equal(
      (
        await route.PUT(
          request(`?id=${itemId}&index=5`, "PUT", Buffer.alloc(1)),
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await route.PUT(
          request(`?id=${itemId}&index=0`, "PUT", Buffer.alloc(1)),
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await route.PUT(
          request(`?id=${itemId}&index=0`, "PUT", Buffer.alloc(chunkSize + 1)),
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await route.DELETE(
          request(`?id=${itemId}`, "DELETE", undefined, "other"),
        )
      ).status,
      404,
    );
    assert.equal(
      (await route.DELETE(request(`?id=${itemId}`, "DELETE"))).status,
      200,
    );
    const foreign = new NextRequest(url, {
      method: "POST",
      headers: { origin: "https://other.example.com" },
      body: "{}",
    });
    assert.equal((await route.POST(foreign)).status, 403);
  } finally {
    mock.restoreAll();
  }
});

test("encrypted chunks are bound to their item and position", () => {
  const encrypted = encryptVaultBytes(Buffer.from("document"), `${itemId}:0`);
  assert.equal(
    decryptVaultBytes(encrypted, `${itemId}:0`).toString(),
    "document",
  );
  assert.throws(() => decryptVaultBytes(encrypted, `${itemId}:1`));
});
