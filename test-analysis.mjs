import { seed } from "./app/model.ts";
import { analyze, init } from "./app/analysis.ts";
import assert from "node:assert/strict";
const l = seed.chapters[0].lessons[0],
  p = init(l);
const rows = () => analyze(l, p, p.groups[0]);
assert.deepEqual(
  rows().map((x) => x.fresh.length),
  [1, 1, 4, 2, 0, 0, 0],
);
assert.equal(analyze(l, p, p.groups[1])[2].fresh.length, 2);
assert.equal(rows()[6].unknown.length, 1);
assert.equal(rows()[2].over, true);
p.pages.s3.push("糖酵解");
assert.equal(rows()[2].fresh.length, 4);
p.pages.s1 = [];
p.pages.s2 = [];
assert.deepEqual(rows()[2].missing, ["ATP"]);
p.groups[0].levels.ATP = "能解释";
assert.equal(rows()[2].missing.length, 0);
assert.equal(rows()[2].fresh.length, 4);
assert.equal(rows()[3].repeat.length, 1);

import { intervals } from "./app/analysis.ts";
const sample = init(l),
  a = analyze(l, sample, sample.groups[0]);
assert.deepEqual(
  intervals(a, sample).map((x) => x.count),
  [2, 6, 0],
);
sample.checks.s3 = "理解检查";
assert.deepEqual(
  intervals(a, sample).map((x) => x.count),
  [2, 4, 2, 0],
);
