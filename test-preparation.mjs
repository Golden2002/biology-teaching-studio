import assert from "node:assert/strict";
import test from "node:test";
import { seed, inheritFoundations } from "./app/model.ts";
import { init, analyze, plannedAnswer } from "./app/analysis.ts";
import {
  chapterText,
  insertWork,
  findWork,
  sheet,
  checkBackup,
} from "./app/preparation.ts";
const base = structuredClone(seed.chapters[0].lessons[0]);
const create = () => ({
  id: "talk",
  title: "城市河流",
  type: "公益讲座",
  goal: "观察",
  design: "",
  slides: [],
  tasks: [],
  versions: [],
  materials: [],
});
test("同名章节按标识归档", () => {
  const w = structuredClone(seed);
  w.chapters.push({ id: "second", title: w.chapters[0].title, lessons: [] });
  insertWork(w, create(), "second");
  assert.notEqual(chapterText(w, "second"), chapterText(w, w.chapters[0].id));
  assert.equal(w.chapters[1].lessons[0].id, "talk");
  assert.throws(() => insertWork(w, create(), "missing"));
});
test("旧版记录回读、保留人工修改、拒绝重复标识", () => {
  const w = structuredClone(seed);
  w.principles[0].detail = "手工修订";
  const v = inheritFoundations(JSON.parse(JSON.stringify(w)));
  checkBackup(v);
  assert(v.principles.some((p) => p.detail === "手工修订"));
  assert.deepEqual(v.chapters, w.chapters);
  v.chapters.push(v.chapters[0]);
  assert.throws(() => checkBackup(v));
});
test("零页讲座与可追溯的手记和历史版本", () => {
  const w = structuredClone(seed),
    l = create();
  insertWork(w, l);
  assert.equal(l.slides.length, 0);
  l.notes = [{ id: "n", body: "匿名观察记录" }];
  l.versions = [
    { id: "v", name: "底稿", materials: [], slides: [], goal: "旧目标" },
  ];
  assert.equal(findWork(w, "匿名观察记录")[0].target, "n");
  assert.equal(findWork(w, "旧目标")[0].target, "v");
  checkBackup(JSON.parse(JSON.stringify(w)));
});
test("检查题不会沿用原页答案，修改题干后旧答案失效", () => {
  const p = init(base),
    s = base.slides[1];
  assert.ok(s.answer);
  assert.equal(plannedAnswer(p, s), "");
  p.solutions = { [s.id]: { question: p.checks[s.id], answer: "配套参考" } };
  assert.equal(plannedAnswer(p, s), "配套参考");
  p.checks[s.id] = "修订题干";
  assert.equal(plannedAnswer(p, s), "");
  delete p.checks[s.id];
  assert.equal(plannedAnswer(p, s), s.answer);
});
test("已出现的先备概念仍需学情依据，新班级不预设阈值", () => {
  const p = init(base),
    g = p.groups[0];
  assert.ok(analyze(base, p, g)[2].missing.includes("ATP"));
  g.levels.ATP = "能解释";
  assert(!analyze(base, p, g)[2].missing.includes("ATP"));
  assert.equal(init(create()).groups[0].limit, -1);
});
test("固定材料信息、略过环节、标示可见性和揭示时机", () => {
  const m = { id: "book", name: "原讲义", date: "第一版" };
  const step = {
    id: "s",
    title: "提交猜想",
    resource: structuredClone(m),
    location: "第2段",
    audience: "纸面分发",
    timing: "提交后",
    checked: false,
  };
  m.name = "修订讲义";
  const r = {
    name: "公开场",
    steps: [step, { ...step, title: "课后", skip: true, note: "不导出本段" }],
  };
  const md = sheet(create(), r);
  for (const key of [
    "待核对",
    "原讲义",
    "第2段",
    "纸面分发",
    "提交后",
    "本次略过",
  ])
    assert(md.includes(key));
  assert(!md.includes("不导出本段") && !md.includes("修订讲义"));
});

test("空白新课四字段可定位，类型和目标不触发生成或学情推断", () => {
  const w = structuredClone(seed);
  const l = { ...create(), type: "AP Biology", goal: "独立判断限制因素" };
  insertWork(w, l);
  for (const term of [l.title, "独立备课", "ap biology", "独立判断限制因素"]) {
    assert.ok(
      findWork(w, term).some((h) => h.l.id === l.id && h.tab === "overview"),
    );
  }
  assert.equal(l.slides.length, 0);
  assert.equal(l.tasks.length, 0);
  assert.equal(init(l).groups[0].limit, -1);
  assert.equal(analyze(l, init(l), init(l).groups[0]).length, 0);
});
