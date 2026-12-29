import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  reviewJob,
  packet,
  address,
  request,
  resolveResult,
  verifyTrace,
  sceneJob,
} from "./app/inference.ts";
import { decide, report } from "./app/evidence.ts";
import {
  sanitize,
  sceneHTML,
  example,
  blank,
  rect,
  expression,
  validateBoards,
  sceneScript,
} from "./app/scene.ts";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
const a = {
  id: "g",
  group: "班级内情",
  prior: "特殊学情",
  goal: "解释关系",
  activity: "读图",
  question: "为什么",
  criteria: "预期",
  standard: "推断",
  assessment: "回答",
  evidence: "个人观察",
};
const refs = [
  {
    id: "a",
    kind: "教材",
    quote: "相关关系不能单独证明因果关系。",
    name: "隐私文件",
  },
  { id: "b", kind: "课件", quote: "两条曲线同时上升，因此前者一定导致后者。" },
  { id: "c", kind: "经验", quote: "先排除其他可能性。" },
];
const links = refs.map((p, i) => ({ id: "S" + (i + 1), quote: p.quote }));
const item = {
  links,
  relation: "冲突",
  title: "关联与因果",
  field: "question",
  reason: "同时变化不足以确定因果方向",
  limit: "仍需排除其它解释。",
  proposal: "还有没有别的解释？",
};
const batch = (...items) =>
  resolveResult(
    { items, summary: "检查证据" },
    a,
    refs,
    { provider: "本机", name: "test", focus: "", context: false },
    "r",
    "today",
  );
test("模型仅收到明确选择的摘录与教学字段，学情需另外勾选", () => {
  const job = reviewJob(a, refs.slice(0, 2), "审查推理", false);
  const x = JSON.stringify(packet(defaults, job));
  assert.doesNotMatch(
    x,
    /隐私文件|班级内情|特殊学情|个人观察|先排除其他可能性/,
  );
  assert.match(JSON.stringify(reviewJob(a, refs, "", true).data), /特殊学情/);
  assert.throws(() => reviewJob(a, [refs[0]], "", false));
  assert.throws(() => reviewJob(a, [refs[0], refs[0]], "", false));
  assert.throws(() => packet(defaults, { ...job, data: "a".repeat(24001) }));
});
test("伪造、单源、重复、未选引用和越界写入均会被拦截", () => {
  for (const broken of [
    { links: links.slice(0, 1) },
    { links: [links[0], links[0]] },
    { links: [links[0], { ...links[1], id: "S9" }] },
    { links: [links[0], { ...links[1], quote: "并不存在的引文" }] },
    { field: "goal" },
  ])
    assert.throws(() => batch({ ...item, ...broken }));
  const b = batch(item, { ...item, links: [] });
  verifyTrace(b);
  assert.equal(b.trace.discarded, 1);
  assert.equal(b.items.length, 1);
  assert.match(report(b), /引用 \[3\]/);
  b.refs[2].quote = "已替换";
  assert.throws(() => verifyTrace(b));
});
test("三处原文均可定位，拒绝无副作用，改稿后不能用旧建议覆盖", () => {
  const b = batch(item),
    old = structuredClone(a);
  assert.equal(b.items[0].links.length, 3);
  assert.ok(decide(a, b, 0, "拒绝", "证据不充分", "today"));
  assert.deepEqual(a, old);
  assert.equal(
    decide(
      { ...a, goal: "另一目标" },
      batch(item),
      0,
      "采纳",
      "",
      "now",
      "补充",
    ),
    false,
  );
});
test("不允许非本机明文地址、地址内凭据和自动切换服务", () => {
  const supplied = new URL("https://example.invalid/");
  supplied.username = "user";
  supplied.password = "test";
  for (const url of [
    "http://model.example/api",
    supplied.href,
    "https://example.invalid/?k=abc",
    "javascript:void(0)",
  ])
    assert.throws(() => address({ ...defaults, type: "compatible", url }));
  assert.throws(() =>
    address({ ...defaults, url: "https://example.invalid/api/chat" }),
  );
  assert.throws(() => address({ ...defaults, model: "test-cloud" }));
});
test("模拟两种服务的响应、密钥隔离、跳转限制与取消", async (t) => {
  let count = 0;
  const job = reviewJob(a, refs, "", false),
    key = "TEST_ONLY_FAKE";
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    count++;
    assert.equal(opts.redirect, "error");
    assert.equal(opts.credentials, "omit");
    assert(!opts.body.includes(key));
    const body = JSON.parse(opts.body);
    if (count === 1) {
      assert(body.format);
      assert(!opts.headers.Authorization);
      return Response.json({ message: { content: '{"a":1}' } });
    }
    assert.equal(opts.headers.Authorization, "Bearer " + key);
    if (count === 2)
      return Response.json({ choices: [{ message: { content: '{"a":1}' } }] });
    if (count === 3)
      return Response.json({ choices: [{ message: { content: key } }] });
    return Response.json({ choices: [{ message: { content: '{"a":1}' } }] });
  });
  const c = {
    ...defaults,
    type: "compatible",
    url: "https://example.invalid/v1/chat/completions",
    key,
  };
  assert.deepEqual(await request(defaults, job, new AbortController().signal), {
    a: 1,
  });
  assert.deepEqual(await request(c, job, new AbortController().signal), {
    a: 1,
  });
  await assert.rejects(request(c, job, new AbortController().signal));
  await assert.rejects(request(c, job, AbortSignal.abort()));
  assert.equal(count, 4);
});
test("自由画布支持参数公式，拒绝脚本、无效变量及不合法范围", () => {
  const s = example();
  assert.deepEqual(expression("120+600*t", 0), [120, 600, "t", "*", "+"]);
  assert.throws(() => expression("alert(1)", 0));
  assert.throws(() => expression("a+t", 0));
  assert.throws(() => expression("u", 0));
  assert.throws(() =>
    sanitize({ ...s, controls: [{ name: "x", min: 1, max: 0, value: 0 }] }),
  );
  assert.throws(() =>
    sanitize({ ...s, layers: [{ ...rect(), x: "fetch('/data')" }] }),
  );
  assert.throws(() =>
    sanitize({ ...s, layers: [{ ...rect(), color: "url(test)" }] }),
  );
  assert.throws(() => validateBoards([{}]));
  assert.equal(sanitize(blank()).layers.length, 0);
});
test("模型输出不能注入执行内容，学生版剥离教师字段与关联", () => {
  const s = {
    ...example(),
    title: "</script><img src=x>",
    refs: ["SECRET"],
    brief: "SECRET",
    data: "SECRET",
  };
  s.layers[0].note = "SECRET";
  const html = sceneHTML(s);
  assert.doesNotMatch(html, /SECRET|<img src=x>|eval\(|new Function/);
  assert.equal(html.match(/<\/script>/g).length, 2);
  assert(
    !JSON.stringify(sceneJob("比较两组变量", "", [], sanitize(s))).includes(
      "SECRET",
    ),
  );
  if (existsSync("local-server.mjs"))
    assert(
      readFileSync("local-server.mjs", "utf8").includes(
        createHash("sha256").update(sceneScript).digest("base64"),
      ),
    );
});
