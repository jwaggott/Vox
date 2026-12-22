import test from "node:test";
import assert from "node:assert/strict";
import { ProgressSync, ProgressConflict } from "../src/cloud-sync.js";
import { validateConfig, Accounts } from "../src/accounts.js";
import { accountScreen } from "../src/account-ui.js";
const deferred = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
};
test("queued device saves are serialized and intermediate snapshots coalesced", async () => {
  const gate = deferred(),
    writes = [];
  let first = true;
  const sync = new ProgressSync({
    read: async () => ({ revision: 4, data: { value: 0 } }),
    write: async (data, revision, id) => {
      writes.push({ data, revision, id });
      if (first) {
        first = false;
        await gate.promise;
      }
      return { revision: revision + 1 };
    },
  });
  await sync.open("alice");
  const promise = sync.enqueue({ value: 1 });
  sync.enqueue({ value: 2 });
  sync.enqueue({ value: 3 });
  gate.resolve();
  await promise;
  assert.deepEqual(writes, [
    { data: { value: 1 }, revision: 4, id: "alice" },
    { data: { value: 3 }, revision: 5, id: "alice" },
  ]);
  assert.equal(sync.revision, 6);
});
test("an offline save stays pending without a retry loop and retries explicitly", async () => {
  let attempts = 0,
    online = false;
  const status = [];
  const sync = new ProgressSync({
    read: async () => null,
    write: async () => {
      attempts++;
      if (!online) throw Error("Offline");
      return { revision: 1 };
    },
    onStatus: (s) => status.push(s),
  });
  await sync.open("alice");
  await sync.enqueue({ value: 1 });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(attempts, 1);
  await sync.enqueue({ value: 2 });
  assert.equal(attempts, 1);
  assert.deepEqual(sync.pending, { value: 2 });
  assert.equal(status.at(-1), "offline");
  online = true;
  await sync.retry();
  assert.equal(attempts, 2);
  assert.equal(sync.pending, null);
  assert.equal(status.at(-1), "saved");
});
test("a stale device preserves its data and never blindly retries a conflict", async () => {
  let attempts = 0;
  const sync = new ProgressSync({
    read: async () => ({ revision: 2 }),
    write: async () => {
      attempts++;
      throw new ProgressConflict();
    },
  });
  await sync.open("alice");
  await sync.enqueue({ valuable: "notes" });
  await sync.retry();
  await sync.enqueue({ valuable: "more notes" });
  assert.equal(attempts, 1);
  assert.equal(sync.conflict, true);
  assert.deepEqual(sync.pending, { valuable: "notes" });
});
test("an in-flight request from a signed-out user cannot become a new account save", async () => {
  const gate = deferred(),
    writes = [];
  const sync = new ProgressSync({
    read: async () => null,
    write: async (data, revision, id) => {
      writes.push({ data, id });
      if (id === "alice") await gate.promise;
      return { revision: revision + 1 };
    },
  });
  await sync.open("alice");
  const first = sync.enqueue({ owner: "alice" });
  sync.close();
  await sync.open("bob");
  sync.enqueue({ owner: "bob" });
  gate.resolve();
  await first;
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(writes, [
    { data: { owner: "alice" }, id: "alice" },
    { data: { owner: "bob" }, id: "bob" },
  ]);
  assert.equal(sync.userId, "bob");
  assert.equal(sync.revision, 1);
});
test("account configuration cannot embed server credentials or a plain HTTP service", () => {
  assert.equal(validateConfig({ url: "", publishableKey: "" }), null);
  assert.throws(() =>
    validateConfig({
      url: "http://example.test",
      publishableKey: "sb_publishable_test",
    }),
  );
  assert.throws(() =>
    validateConfig({
      url: "https://example.test",
      publishableKey: "sb_secret_test",
    }),
  );
  assert.deepEqual(
    validateConfig({
      url: "https://example.test",
      publishableKey: "sb_publishable_test",
    }),
    { url: "https://example.test", publishableKey: "sb_publishable_test" },
  );
});
test("a queued REST write captures its account identity before a later sign-in", async () => {
  const original = globalThis.fetch,
    requests = [];
  const service = new Accounts({ onSession() {} });
  service.config = {
    url: "https://example.test",
    publishableKey: "sb_publishable_test",
  };
  service.session = {
    user: { id: "alice" },
    access_token: "alice-test-session",
  };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, token: options.headers.Authorization });
    return { ok: true, json: async () => ({ revision: 1 }) };
  };
  try {
    await assert.rejects(service.write({}, 0, "bob"));
    await service.write({}, 0, "alice");
    assert.equal(requests.length, 1);
    assert.equal(requests[0].token, "Bearer alice-test-session");
  } finally {
    globalThis.fetch = original;
  }
});
test("account pages escape identity fields and do not pretend unconfigured auth works", () => {
  assert.doesNotMatch(accountScreen({ enabled: false }), /<form/);
  assert.match(accountScreen({ enabled: false }), /aren’t available/);
  const html = accountScreen({
    enabled: true,
    user: { email: "<script>alert(1)</script>" },
  });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('a malformed successful response does not falsely mark account progress as synced', async () => {
  const status=[];
  const sync=new ProgressSync({read:async()=>({revision:4}),write:async()=>({revision:4}),onStatus:value=>status.push(value)});
  await sync.open('alice');await sync.enqueue({important:'progress'});
  assert.equal(sync.revision,4);assert.deepEqual(sync.pending,{important:'progress'});assert.equal(status.at(-1),'offline');
});
