import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyse,
  decide,
  report,
  stale,
  validateReview,
} from "./app/evidence.ts";
import { blankDemo, demoHTML, values, validateDemos } from "./app/demo.ts";
import { output } from "./app/practice.ts";
const a = {
  id: "aim",
  goal: "解释生长曲线",
  activity: "观察生长曲线",
  assessment: "默写",
  group: "",
  prior: "",
  standard: "",
  question: "有哪些原因？",
  criteria: "需记录",
  position: "",
  material: "",
  slide: "",
  evidence: "",
};
const passage = (kind, quote, id) => ({
  kind,
  quote,
  id,
  mode: "摘录",
  date: "今天",
  version: "模拟",
  location: "第 3 段",
  digest: "",
  name: "样本",
  ref: "",
});
const refs = [
  passage("课标", "Explain the trend.", "s"),
  passage("教材", "生长曲线通常随条件改变。", "t"),
  passage("课件", "生长曲线总是如此。", "p"),
  passage("经验", "先撤去提示。", "n"),
];
const batch = () => ({
  id: "r",
  date: "今天",
  target: structuredClone(a),
  refs: structuredClone(refs),
  items: analyse(a, refs).map((x) => ({
    ...x,
    note: "",
    after: "",
    time: "",
    status: "待决定",
  })),
});
test("未选来源不使用；跨材料提示必须有两条引文", () => {
  assert.deepEqual(analyse(a, []), []);
  assert.equal(
    analyse(a, [refs[1]]).some((x) => x.related),
    false,
  );
  const b = batch();
  const x = b.items.find((x) => x.related);
  assert.equal(x.source, "t");
  assert.equal(x.related, "p");
  assert.match(report(b), /引用 \[2\] \[3\]/);
  assert.ok(b.items.some((x) => x.source === "n" && x.field === "criteria"));
  assert.ok(b.items.every((x) => refs.some((p) => p.id === x.source)));
});
test("动作词匹配支持中英文，未匹配不评价为正确", () => {
  const result = analyse(
    { ...a, assessment: "解释趋势", activity: "独立解释" },
    [refs[0]],
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].field, "standard");
  assert.equal(analyse(a, [refs[0]])[0].field, "assessment");
});
test("拒绝无写入；采纳和撤回均保护手改；目标变更使旧建议失效", () => {
  const b = batch(),
    goal = structuredClone(a);
  assert.ok(decide(goal, b, 1, "拒绝", "不适合", "1"));
  assert.deepEqual(goal, a);
  assert.ok(!decide(goal, b, 1, "采纳", "", "2", "错误"));
  assert.ok(decide(goal, b, 0, "采纳", "", "2", "修改后的检验"));
  assert.equal(goal.assessment, "修改后的检验");
  assert.equal(stale(goal, b), false);
  assert.ok(decide(goal, b, 0, "已撤回", "", "3"));
  assert.deepEqual(goal, a);
  goal.goal = "新目标";
  assert.ok(stale(goal, b));
  assert.ok(!decide(goal, b, 2, "采纳", "", "4", "x"));
  const c = batch();
  goal.goal = a.goal;
  assert.ok(decide(goal, c, 0, "采纳", "", "5", "v2"));
  goal.assessment = "教师改稿";
  assert.ok(!decide(goal, c, 0, "已撤回", "", "6"));
  assert.equal(goal.assessment, "教师改稿");
});
test("备份缺失来源或字段越界会拒绝导入", () => {
  const b = batch();
  validateReview({ reviews: [b] });
  b.items[0].field = "goal";
  assert.throws(() => validateReview({ reviews: [b] }));
  const c = batch();
  c.refs.shift();
  assert.throws(() => validateReview({ reviews: [c] }));
});
test("未采纳建议、笔记、学情及教师记录不进入学生稿", () => {
  const l = {
    title: "课名",
    aims: [a],
    passages: refs,
    reviews: [batch()],
    frozen: [],
  };
  const w = { chapters: [], principles: [], experiences: [] };
  const s = output(w, l, true, [a.id], []);
  assert.doesNotMatch(s, /撤去提示|Explain|通常|需记录/);
});
test("演示转义文字，隐藏内部关联和无关字段，拒绝非法数据", () => {
  for (const t of ["plot", "steps", "diffusion"]) {
    const d = {
      ...blankDemo(t),
      id: "demo",
      refs: ["PRIVATE"],
      goal: "PRIVATE",
      title: "</script><img src=x>",
    };
    validateDemos({ demos: [d] });
    const html = demoHTML(d);
    assert.doesNotMatch(html, /PRIVATE|<img src=x>/);
    assert.equal((html.match(/<\/script>/g) || []).length, 2);
  }
  assert.throws(() => values({ ...blankDemo("plot"), rows: "1,0\n1,2" }));
  assert.throws(() =>
    values({ ...blankDemo("plot"), rows: "1,0\n2,Infinity" }),
  );
  assert.throws(() =>
    values({ ...blankDemo("steps"), rows: "没有分隔符\n下一步" }),
  );
});
