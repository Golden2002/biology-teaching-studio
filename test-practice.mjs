import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pages,
  patchPage,
  enabled,
  checkExtras,
  criteria,
  output,
  propose,
  sourceLocation,
} from "./app/practice.ts";
import { word, escapeXml } from "./app/office.ts";
import { unzipSync, strFromU8 } from "fflate";
const make = () => {
  const a = {
    id: "a",
    goal: "解释原因",
    group: "班级",
    prior: "容易混淆",
    standard: "标准",
    activity: "画图",
    question: "如何判断？",
    assessment: "默写",
    criteria: "答案示例",
    material: "",
    position: "",
    slide: "",
    evidence: "匿名课堂观察",
  };
  const l = {
    id: "lesson",
    title: "测试课时",
    type: "AP Biology",
    goal: "单元目标",
    design: "教师记录",
    versions: [],
    materials: [],
    slides: [],
    tasks: [],
    aims: [a],
  };
  const p = {
    id: "j",
    title: "观察",
    kind: "笔记",
    body: "原始记录",
    time: "1",
    source: "听课",
    tags: "教学",
  };
  const r = {
    id: "r",
    target: "c:1",
    ref: p.id,
    title: p.title,
    source: p.body,
    action: "教师提示",
    channel: "教师讲稿",
    when: "视情况",
    created: "1",
  };
  const w = {
    journal: [p],
    chapters: [
      { id: "1", title: "单元", lessons: [l] },
      { id: "2", title: "单元", lessons: [] },
    ],
    principles: [],
    experiences: [],
    rules: [r],
  };
  return { w, l, a, p, r };
};
test("编辑留存历史，绑定的执行内容独立，回收站暂停，恢复后可继续使用", () => {
  const { w, l, p } = make();
  patchPage(w, p.id, {}, { ...p, body: "新内容", time: "2" });
  assert.equal(p.history[0].body, "原始记录");
  assert.equal(enabled(w, l)[0].source, "原始记录");
  patchPage(w, p.id, { trash: true });
  assert.equal(enabled(w, l).length, 0);
  patchPage(w, p.id, { trash: false });
  assert.equal(enabled(w, l).length, 1);
  patchPage(w, p.id, {}, p.history[0]);
  assert.equal(p.body, "原始记录");
  assert.equal(p.history[0].body, "新内容");
});
test("同名目录隔离、后来加入的课时继承、单课停用和归档冻结", () => {
  const { w, l, r } = make();
  const other = { ...l, id: "b" };
  w.chapters[1].lessons.push(other);
  assert.deepEqual(enabled(w, other), []);
  w.chapters[1].lessons.pop();
  w.chapters[0].lessons.push(other);
  assert.equal(enabled(w, other).length, 1);
  other.muted = ["r"];
  assert.equal(enabled(w, other).length, 0);
  l.frozen = structuredClone(enabled(w, l));
  r.disabled = true;
  assert.equal(enabled(w, l).length, 1);
  delete l.frozen;
  assert.equal(enabled(w, l).length, 0);
});
test("单课绑定不外溢，原笔记默认不进入物料", () => {
  const { w, l, r } = make();
  r.target = "l:lesson";
  assert.equal(enabled(w, { ...l, id: "other" }).length, 0);
  const copy = output(w, l, false, ["a"], ["r"]);
  assert.match(copy, /教师提示/);
  assert.doesNotMatch(copy, /原始记录|匿名课堂观察/);
});
test("学生版只导出活动和明确选用的内容，Word 同步隔离", () => {
  const { w, l, r } = make();
  w.rules.push(
    { ...r, id: "s", channel: "学生学习单", action: "选用内容" },
    { ...r, id: "q", channel: "课堂提问", action: "可选追问" },
  );
  const s = output(w, l, true, ["a"], ["s", "r", "q"]);
  assert.doesNotMatch(s, /教师|答案|观察|原始记录|可选追问|班级|标准/);
  assert.match(s, /选用内容/);
  assert.match(output(w, l, true, [], ["q"], true), /可选追问/);
  assert.doesNotMatch(output(w, l, true, [], []), /画图|选用内容/);
  const xml = strFromU8(unzipSync(word(s))["word/document.xml"]);
  assert.match(xml, /选用内容/);
  assert.doesNotMatch(xml, /教师|答案|观察/);
  assert.equal(escapeXml("甲&乙<丙"), "甲&amp;乙&lt;丙");
  assert.throws(() => escapeXml("\u0001"));
});
test("目标与检验错位、学情支架、材料重排、移除提醒", () => {
  const { w, l, a } = make();
  const tips = criteria(w, l, a)
    .map((x) => x.label)
    .join(" ");
  assert.match(tips, /检验任务/);
  assert.match(tips, /帮助/);
  const orig = structuredClone(a);
  assert.match(propose(l, a).activity, /因果/);
  assert.deepEqual(a, orig);
  a.slide = "2";
  l.slides = [{ id: "1" }, { id: "2", title: "图示" }];
  l.slides.reverse();
  assert.match(sourceLocation(l, a), /第 1 页/);
  l.slides.shift();
  assert.ok(criteria(w, l, a).some((x) => x.label.includes("定位")));
});
test("旧备份兼容，拒绝损坏的历史记录、重复标识和错误链接类型", () => {
  const { w, l, a, p } = make();
  checkExtras(w);
  checkExtras({ chapters: [], experiences: [] });
  p.history = [null];
  assert.throws(() => checkExtras(w));
  delete p.history;
  a.pageIds = "wrong";
  assert.throws(() => checkExtras(w));
  delete a.pageIds;
  l.aims.push(a);
  assert.throws(() => checkExtras(w));
});
