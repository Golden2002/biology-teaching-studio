import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import {
  loadWorkspace,
  saveWorkspace,
  getFile,
  storeFile,
} from "./app/storage.ts";
import { seed, inheritFoundations } from "./app/model.ts";
assert.equal((await loadWorkspace()).revision, 0);
assert.equal(await saveWorkspace(seed, 0), 1);
const attempts = await Promise.allSettled([
  saveWorkspace(seed, 1),
  saveWorkspace(seed, 1),
]);
assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
assert.equal((await loadWorkspace()).revision, 2);
assert.deepEqual((await loadWorkspace()).data, seed);
const saved = await storeFile(new File(["biology"], "test.md"));
assert.equal(await (await getFile(saved.id)).text(), "biology");
await assert.rejects(storeFile(new File([], "empty")));
const old = { ...seed, principles: seed.principles.slice(2) };
const updated = inheritFoundations(old);
assert.equal(inheritFoundations(updated), updated);
assert.equal(updated.principles.length, seed.principles.length);
updated.principles[0].detail = "教师手改";
assert.equal(inheritFoundations(updated).principles[0].detail, "教师手改");
