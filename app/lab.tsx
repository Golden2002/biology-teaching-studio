import React, { useState } from "react";
import {
  Settings2,
  Plus,
  Download,
  BookOpen,
  Network,
  ChartColumn,
  NotebookPen,
  Check,
  Split,
  Info,
  ClipboardCheck,
  PencilLine,
  Layers,
  Trash2,
  MessagesSquare,
} from "lucide-react";
import { Lesson, Slide, blankSlide, today } from "./model";
import {
  plannedAnswer,
  Plan,
  Group,
  Level,
  Pair,
  init,
  analyze,
  intervals,
  unique,
  split,
} from "./analysis";
import "./lab.css";
const tabs = ["引入节奏", "概念关系", "课堂观察", "方法与依据"];
const icons = [ChartColumn, Network, NotebookPen, BookOpen];
const levels: Level[] = ["能解释", "仅听过", "未接触", "待诊断"];
const blank: Pair = {
  a: "",
  b: "",
  kind: "辨析",
  verb: "",
  question: "",
  answer: "",
};
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export default function Lab({
  l,
  save,
  edit,
  experience,
  ready,
  start,
  focusGroup,
  drafts,
  putDraft,
  removeDraft,
  draftRoot,
}: {
  draftRoot: string;
  drafts: import("./preparation").Draft[];
  putDraft: (d: import("./preparation").Draft) => boolean;
  removeDraft: (d: import("./preparation").Draft) => void;
  start?: string;
  focusGroup?: string;
  l: Lesson;
  save: (fn: (lesson: Lesson) => void) => void;
  edit: (s: Slide) => void;
  experience: (title: string, detail: string) => void;
  ready: boolean;
}) {
  const changed = React.useRef(false);
  const p = l.plan || init(l);
  const [gi, G] = useState(
      Math.max(
        0,
        p.groups.findIndex((g) => g.name === focusGroup),
      ),
    ),
    [tab, T] = useState(start === "pairs" ? 1 : focusGroup ? 2 : 0),
    [page, P] = useState(start || ""),
    [modal, M] = useState(""),
    [pairIndex, I] = useState(-1),
    [moves, V] = useState<string[]>([]),
    [dest, D] = useState("new"),
    [msg, N] = useState("");
  const g = p.groups[gi] || p.groups[0],
    rows = analyze(l, p, g),
    peak = rows.reduce(
      (a, b) => (b.fresh.length > a.fresh.length ? b : a),
      rows[0],
    ),
    r = rows.find((x) => x.s.id === page) || peak;
  const names = unique([
    ...rows.flatMap((x) => x.names),
    ...p.pairs.flatMap((x) => [x.a, x.b]),
    ...Object.keys(g.levels),
  ]);
  const logs = p.logs.filter((x) => x.group === g.name);
  const logKey =
    draftRoot + "draft:observation:" + JSON.stringify([l.id, g.name, r?.s.id]);
  const record = drafts.find((d) => d.key === logKey);
  const question = r ? p.checks[r.s.id] || r.s.interaction || "" : "";
  const expected = r ? plannedAnswer(p, r.s) : "";
  const [resetLog, clearLog] = useState(0);
  const [notSaved, warn] = useState(false);
  React.useEffect(() => {
    function guard(e: BeforeUnloadEvent) {
      if (changed.current || notSaved) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [notSaved]);
  const change = (fn: (plan: Plan) => void) => {
    if (!ready) return;
    save((x) => {
      x.plan ??= init(x);
      fn(x.plan);
    });
    changed.current = false;
    M("");
    N("");
  };
  const open = (name: string) => {
    changed.current = false;
    N("");
    M(name);
  };
  const pair = p.pairs[pairIndex] || blank;
  const selected = (id: string) => {
    P(id);
    V([]);
    D("new");
  };
  const total = sum(rows.map((x) => x.fresh.length)),
    pending = sum(rows.map((x) => x.unknown.length)),
    marked = rows.filter((x) => x.names.length).length;
  const max = Math.max(3, ...rows.map((x) => x.names.length));
  const comparison = analyze(l, p, p.groups[(gi + 1) % p.groups.length]);
  const simulate = (x: Lesson) => {
    x.plan ??= init(x);
    let d = dest;
    if (d === "new") {
      const s = blankSlide(r.s.phase, moves.join("、") + "的理解与应用");
      s.interaction =
        "请用自己的话解释" + moves.join("、") + "，并说明它与上页内容的联系。";
      s.task = "结合实例解释" + moves.join("、") + "。";
      x.slides.splice(r.i + 1, 0, s);
      d = s.id;
    }
    x.plan.pages[r.s.id] = r.names.filter((n) => !moves.includes(n));
    x.plan.pages[d] = unique([...(x.plan.pages[d] || []), ...moves]);
    x.slides
      .filter((s) => [r.s.id, d].includes(s.id))
      .forEach((s) => (s.status = "需重写"));
  };
  const trial = modal === "调整节奏" && moves.length ? structuredClone(l) : l;
  if (trial !== l) simulate(trial);
  const after = analyze(trial, trial.plan || p, g);
  const report = () => {
    const text = [
      "# " + l.title + " · " + g.name,
      p.focus,
      "学情依据：" + g.basis,
      "每页提醒值：" +
        (g.limit < 0 ? "未设置" : g.limit) +
        "。仅用于备课，未诊断概念另列。",
      ...rows.map((x) =>
        [
          "## 第 " + (x.i + 1) + " 页 " + x.s.title,
          "首次标注：" + x.fresh.join("、"),
          "待诊断：" + x.unknown.join("、"),
          "复用：" + [...x.known, ...x.repeat].join("、"),
          "先备待确认：" + x.missing.join("、"),
          "课堂提问：" + x.s.interaction,
          "理解检查：" + (p.checks[x.s.id] || ""),
          "原互动预期作答：" + x.s.answer,
          "检查题参考作答：" +
            (p.checks[x.s.id]
              ? plannedAnswer(p, x.s) || "尚无配套答案"
              : "未设置检查"),
        ].join("\n\n"),
      ),
      "## 概念关系",
      ...p.pairs.map((q) =>
        [q.a, q.verb, q.b, q.question, q.answer].join(" ｜ "),
      ),
      "## 课堂观察",
      ...logs.map((z) =>
        [
          z.time,
          z.names.join("、"),
          z.signal,
          z.quote,
          z.action,
          z.result,
          z.plan,
        ].join(" ｜ "),
      ),
    ].join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    a.download = l.title + "_" + g.name + "_概念备课.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const choose = (
    <select
      aria-label="选择页面"
      value={r?.s.id || ""}
      onChange={(e) => selected(e.target.value)}
    >
      {rows.map((x) => (
        <option key={x.s.id} value={x.s.id}>
          第 {x.i + 1} 页 · {x.s.title}
        </option>
      ))}
    </select>
  );
  const addPair = (i = -1) => {
    I(i);
    open("概念关系");
  };
  if (!r)
    return (
      <section className="panel prose">
        概念分布按已录入的页面计算。没有课件时，可在「备课设计」中记录问题或课堂反馈，也可直接编排授课清单。
      </section>
    );
  const spans = intervals(rows, p),
    peakSpan = Math.max(...spans.map((x) => x.count)),
    trialSpan = Math.max(
      ...intervals(after, trial.plan || p).map((x) => x.count),
    );
  const ref = rows.filter((x) => x.over || x.missing.length);
  return (
    <div className="lab">
      <div className="labtop">
        <div className="labtabs">
          {tabs.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                key={t}
                className={i === tab ? "on" : ""}
                onClick={() => T(i)}
              >
                <Icon size={17} />
                {t}
              </button>
            );
          })}
        </div>
        <div className="labactions">
          <select
            aria-label="切换班级"
            value={gi}
            onChange={(e) => {
              G(+e.target.value);
              P("");
            }}
          >
            {p.groups.map((x, i) => (
              <option key={i} value={i}>
                {x.name}
              </option>
            ))}
          </select>
          <button className="button" onClick={() => open("班级学情")}>
            <Settings2 size={16} />
            学情
          </button>
          <button className="button" title="导出概念备课单" onClick={report}>
            <Download size={17} />
            导出
          </button>
        </div>
      </div>
      {tab === 0 && (
        <>
          <div className="labgrid">
            <section className="paper plot">
              <div className="labtitle">
                <h2>概念引入分布</h2>
                <small>计划标注不代表实际掌握</small>
                <button className="link" onClick={() => open("班级学情")}>
                  {g.limit < 0
                    ? "个人提醒未设"
                    : "个人提醒 " + g.limit + " 个/页"}{" "}
                  <Settings2 size={15} />
                </button>
              </div>
              <div className="numbers">
                {[
                  [total, "首次标注"],
                  [pending, "待诊断"],
                  [ref.length, "需复核页数"],
                  [marked + "/" + rows.length, "已标注页数"],
                ].map(([v, t]) => (
                  <div key={t}>
                    <strong>{v}</strong>
                    <small>{t}</small>
                  </div>
                ))}
              </div>
              <div className="legend">
                {["新概念", "待诊断", "已有与复用", "超过提醒值"].map(
                  (a, i) => (
                    <span key={a}>
                      <i className={"tone" + i} />
                      {a}
                    </span>
                  ),
                )}
              </div>
              <div className="scrollplot">
                <div
                  className="bars"
                  style={{ minWidth: rows.length * 54 + 30 }}
                >
                  {rows.map((x) => (
                    <button
                      key={x.s.id}
                      aria-label={
                        "第" + (x.i + 1) + "页，新增" + x.fresh.length + "个"
                      }
                      title={x.s.title + " · " + x.names.join("、")}
                      className={r === x ? "sel" : ""}
                      onClick={() => selected(x.s.id)}
                    >
                      <div className="stacked">
                        <b>{x.names.length ? x.fresh.length : "–"}</b>
                        {[
                          x.known.length + x.repeat.length,
                          x.unknown.length,
                          x.fresh.length,
                        ].map((n, j) => (
                          <div
                            key={j}
                            className={"tone" + (j === 2 && x.over ? 3 : 2 - j)}
                            style={{ height: (n * 148) / max }}
                          />
                        ))}
                      </div>
                      <strong>{x.i + 1}</strong>
                      <small>{x.s.phase.split(" ")[0]}</small>
                    </button>
                  ))}
                </div>
              </div>
              <p className="note">
                柱顶数字表示该页首次标注的新概念数，柱高表示本页涉及的概念总数。未标注的页面以短横线表示。
              </p>
              {p.groups.length > 1 && (
                <div className="cross">
                  <Layers size={17} />
                  同一页在{
                    p.groups[(gi + 1) % p.groups.length].name
                  }预计新增 {comparison[r.i].fresh.length} 个概念，另有{" "}
                  {comparison[r.i].unknown.length} 个待诊断。
                </div>
              )}
            </section>
            <section className="paper inspector">
              <div className="labtitle">
                <span className="pagepin">
                  第 {r.i + 1} 页 · {r.s.phase}
                </span>
                <button className="link" onClick={() => edit(r.s)}>
                  逐页设计 <PencilLine size={15} />
                </button>
              </div>
              <h2>{r.s.title}</h2>
              <p className="note">
                这里只统计计划标注。术语出现、正式引入和独立运用需分别判断，请在课堂观察中记录依据。
              </p>
              {[r.fresh, r.unknown, r.known, r.repeat, r.missing].map(
                (list, i) =>
                  list.length > 0 && (
                    <div className={"chips c" + i} key={i}>
                      <small>
                        {
                          [
                            "首次标注",
                            "待诊断",
                            "已有基础",
                            "课内复用",
                            "先备理解未核实",
                          ][i]
                        }
                      </small>
                      <div>
                        {list.map((n) => (
                          <span key={n}>{n}</span>
                        ))}
                      </div>
                    </div>
                  ),
              )}
              {!r.names.length && (
                <p>
                  请标注本页要求学生理解的概念。可从讲解中选取已有概念，或手动添加。
                </p>
              )}
              <div className={"advice " + (r.over ? "warm" : "")}>
                <strong>
                  {r.over
                    ? "超过个人提醒值，请结合任务复核"
                    : r.missing.length
                      ? "建议先检查基础"
                      : r.unknown.length
                        ? "建议先做口头诊断"
                        : "理解检查"}
                </strong>
                <p>
                  {p.checks[r.s.id] ||
                    r.pairs.find((q) => q.question)?.question ||
                    r.s.interaction ||
                    "学生能否用自己的话解释本页概念，并给出一个实例？"}
                </p>
              </div>
              <div className="labactions">
                <button
                  className="button primary"
                  onClick={() => open("标注本页")}
                >
                  <PencilLine size={16} />
                  标注概念
                </button>
                <button
                  className="button"
                  disabled={!r.names.length}
                  onClick={() => {
                    selected(r.s.id);
                    open("调整节奏");
                  }}
                >
                  <Split size={16} />
                  调整节奏
                </button>
              </div>
            </section>
          </div>
          <section className="paper spans">
            <div className="labtitle">
              <h2>连续讲授期间引入了多少新概念？</h2>
              <button className="link" onClick={() => open("标注本页")}>
                设置第 {r.i + 1} 页的理解检查
              </button>
            </div>
            <p className="note">
              按计划停下来核实学生理解的页面分段。只拆页、不增加检查时，本段的新增概念总数不会减少。
            </p>
            <div className="segments">
              {spans.map((s) => (
                <button
                  key={s.start}
                  onClick={() => {
                    selected(rows[s.end].s.id);
                    open("标注本页");
                  }}
                >
                  <small>
                    第 {s.start + 1}
                    {s.end !== s.start ? "–" + (s.end + 1) : ""} 页
                  </small>
                  <strong>
                    {s.count} 个新概念
                    {s.unknown ? " · " + s.unknown + " 个待诊断" : ""}
                  </strong>
                  <div className="track">
                    <i
                      style={{
                        width: (s.count / Math.max(1, peakSpan)) * 100 + "%",
                      }}
                    />
                  </div>
                  <span>{s.check || "本段结束时尚未安排理解检查"}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="paper">
            <div className="labtitle">
              <h2>逐页备课清单</h2>
              <button className="link" onClick={() => open("核心问题")}>
                {p.focus || "设置本课核心问题"} <PencilLine size={14} />
              </button>
            </div>
            {rows.map((x) => (
              <div
                className={"planrow " + (r === x ? "current" : "")}
                key={x.s.id}
              >
                <button
                  onClick={() => {
                    selected(x.s.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <b>{String(x.i + 1).padStart(2, "0")}</b>
                  {x.s.title}
                </button>
                <span>
                  {x.names.length
                    ? x.fresh.join("、") || "无已确认的新概念"
                    : "尚未标注"}
                </span>
                <small>
                  {x.missing.length
                    ? "检查先备"
                    : x.over
                      ? "建议复核"
                      : x.unknown.length
                        ? "待诊断 " + x.unknown.length
                        : x.names.length
                          ? "新增 " + x.fresh.length
                          : "—"}
                </small>
                <button
                  className="link"
                  onClick={() => {
                    selected(x.s.id);
                    open("标注本页");
                  }}
                >
                  标注
                </button>
              </div>
            ))}
          </section>
        </>
      )}
      {tab === 1 && (
        <section className="paper">
          <div className="labtitle">
            <h2>概念对子与命题</h2>
            <button className="button primary" onClick={() => addPair()}>
              <Plus size={16} />
              新增关系
            </button>
          </div>
          <button className="question" onClick={() => open("核心问题")}>
            {p.focus || "设置本课核心问题"} <PencilLine size={16} />
          </button>
          <p className="note">
            将概念连成可以判断正误的命题。选择“先备”时，左侧概念应先于右侧概念得到理解。教师可以依据学生作答调整顺序。
          </p>
          {p.pairs.map((q, i) => (
            <article className="relation" key={i}>
              <div className="chain">
                <small>{q.kind}</small>
                <b>{q.a}</b>
                <span>{q.verb}</span>
                <b>{q.b}</b>
                <button
                  className="iconbutton"
                  title="修改关系"
                  onClick={() => addPair(i)}
                >
                  <PencilLine size={17} />
                </button>
              </div>
              <p>{q.question}</p>
              <details>
                <summary>查看判断依据与预期回答</summary>
                {q.answer || "待补充"}
              </details>
              <div className="labactions">
                {rows
                  .filter((x) => x.pairs.includes(q))
                  .map((x) => (
                    <button
                      className="link"
                      key={x.s.id}
                      onClick={() => {
                        selected(x.s.id);
                        T(0);
                      }}
                    >
                      第 {x.i + 1} 页
                    </button>
                  ))}
              </div>
            </article>
          ))}
          {!p.pairs.length && (
            <p>可从学生容易混淆的两个概念开始，写出二者的区别或联系。</p>
          )}
        </section>
      )}
      {tab === 2 && (
        <div className="labgrid">
          <section className="paper">
            <div className="labtitle">
              <h2>课堂观察 · 实际表现</h2>
              {choose}
            </div>
            <div className="question">
              {p.checks[r.s.id] ||
                r.s.interaction ||
                "请先设定一个理解检查问题。"}
            </div>
            <details>
              <summary>预期回答与追问</summary>
              <p>{plannedAnswer(p, r.s) || "尚无配套答案"}</p>
              {p.checks[r.s.id] && (
                <details>
                  <summary>查看原页互动及答案</summary>
                  <p>{r.s.interaction}</p>
                  <p>{r.s.answer || "原题未填写答案"}</p>
                </details>
              )}
              {p.history?.[r.s.id]?.length ? (
                <details>
                  <summary>以往的检查题与答案</summary>
                  {p.history[r.s.id].map((a, i) => (
                    <p key={i}>
                      {a.question}
                      <br />
                      {a.answer || "未记录答案"}
                    </p>
                  ))}
                </details>
              ) : null}
              {r.pairs.length > 0 && <strong>其他相关问题</strong>}
              {r.pairs.map((q, i) => (
                <p key={i}>
                  {q.question} {q.answer}
                </p>
              ))}
            </details>
            <form
              className="labform"
              onChange={(e) => {
                const v = Object.fromEntries(
                  new FormData(e.currentTarget),
                ) as Record<string, string>;
                warn(
                  !putDraft({
                    key: logKey,
                    kind: "lab",
                    lesson: l.id,
                    title: "课堂观察 · " + g.name + " · " + r.s.title,
                    stamp: Date.now(),
                    rev: 0,
                    values: { ...v, __page: r.s.id, __group: g.name },
                    base:
                      record?.base || JSON.stringify({ question, expected }),
                    form: Object.values(v).join("\n"),
                  }),
                );
              }}
              key={logKey + resetLog}
              onSubmit={(e) => {
                e.preventDefault();
                if (!ready) return;
                const f = e.currentTarget;
                const v = Object.fromEntries(new FormData(f)) as Record<
                  string,
                  string
                >;
                const snapshot = record
                  ? JSON.parse(record.base)
                  : { question, expected };
                change((z) =>
                  z.logs.unshift({
                    page: r.s.id,
                    question: snapshot.question,
                    expected: snapshot.expected,
                    originalGroup: g.name,
                    group: g.name,
                    names: r.names,
                    time: new Date().toLocaleString("zh-CN"),
                    signal: v.signal,
                    quote: v.quote,
                    action: v.action,
                    result: v.result,
                    plan: v.plan,
                  }),
                );
                if (record) removeDraft(record);
                warn(false);
                f.reset();
                clearLog((n) => n + 1);
              }}
            >
              {record && (
                <small>
                  {notSaved
                    ? "未提交 · 暂存失败，请立即保存"
                    : "未提交 · 本浏览器可恢复"}
                  {record.base !== JSON.stringify({ question, expected }) && (
                    <p>
                      题目或答案已更改，观察仍归于原题　
                      {JSON.parse(record.base).question}
                    </p>
                  )}
                </small>
              )}
              <label>
                观察到的情况
                <select name="signal" defaultValue={record?.values.signal}>
                  {[
                    "回答出现分歧",
                    "注意力分散",
                    "在提示下完成",
                    "能够独立解释",
                    "独立应用",
                    "迁移到新情境",
                    "学生提出新问题",
                    "回答停滞",
                    "其他",
                  ].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              {[
                "匿名记录学生原话或可观察的行为",
                "临场处理与追问",
                "再次提问后的表现",
                "下次调整与其他可能解释",
              ].map((a, i) => (
                <label key={a}>
                  {a}
                  <textarea
                    name={["quote", "action", "result", "plan"][i]}
                    defaultValue={
                      record?.values[["quote", "action", "result", "plan"][i]]
                    }
                    required={i === 0}
                    rows={2}
                  />
                </label>
              ))}
              <button className="button primary" disabled={!ready}>
                保存本次观察
              </button>
            </form>
          </section>
          <section className="paper">
            <h2>
              {g.name} · 观察记录 {logs.length}
            </h2>
            {!logs.length && (
              <p>
                尚无课堂记录。建议保留一次原始作答，在改变提问或讲解方式后再记录一次。
              </p>
            )}
            {logs.map((z, i) => (
              <article className="relation" key={i}>
                <small>
                  {z.time} ·{" "}
                  {rows.find((x) => x.s.id === z.page)?.s.title || "原页已移除"}
                </small>
                <h3>{z.signal}</h3>
                <p>
                  {z.originalGroup || z.group} ·{" "}
                  {z.question || "当时未记录题目"}
                </p>
                {z.expected && <small>当时的参考答案　{z.expected}</small>}
                <small>{z.names.join("、")}</small>
                <blockquote>{z.quote}</blockquote>
                <p>处理方式　{z.action || "未记录"}</p>
                <p>复查结果　{z.result || "未记录"}</p>
                <p>后续调整　{z.plan || "未记录"}</p>
                <div className="labactions">
                  <button
                    className="link"
                    onClick={() =>
                      experience(
                        z.signal,
                        [
                          g.name,
                          z.time,
                          z.names.join("、"),
                          z.quote,
                          z.action,
                          z.result,
                          z.plan,
                        ].join("\n"),
                      )
                    }
                  >
                    写入经验库
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      if (confirm("移除此条观察记录？"))
                        change((a) => a.logs.splice(p.logs.indexOf(z), 1));
                    }}
                  >
                    移除
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}
      {tab === 3 && (
        <section className="paper method">
          <h2>如何判断一节课引入的概念是否过于集中？</h2>
          <h3>确定分析单位</h3>
          <p>
            以学生需要解释、区分或应用的概念为单位。同义名称统一标注，教师背景知识和无须掌握的术语不计入。若旧术语承担了新的含义，请注明新的含义。
          </p>
          <h3>先诊断，再估计</h3>
          <p>
            先让学生举例、辨析反例或解释现象。只有能在目标情境中独立解释的概念才归入已有基础。每个“仅听过”或“未接触”的概念在本课首次出现时计一次。后续复用并不意味着已经掌握。未诊断项单列，学情差异较大时可以另建小组。
          </p>
          <h3>检验你的课堂假设</h3>
          <p>
            新班级不预设数量上限，已有班级保留原提醒。提醒只供个人备课参考。它没有普适的研究阈值。页数也不能代表时间。即使只引入一个新概念，学生也可能需要同时协调多条关系。检查关键先备概念、关系和连续讲解的时长，再决定是否拆页。
          </p>
          <p>
            选取一个容易混淆的概念对子，用同一问题在调整前后收集原话和理由。记录当时的任务、讲解时长、材料难度及其他可能影响注意力的因素。课堂表现可以修正下一次备课假设，单次观察无法确立因果关系。
          </p>
          <h3>参考资料与设计依据</h3>
          <p>
            <a
              href="https://kolibri.readthedocs.io/en/latest/coach/lessons.html"
              target="_blank"
              rel="noreferrer"
            >
              Kolibri · Lessons
            </a>
            　借鉴班级、分组及课时报告的组织方式。
          </p>
          <p>
            <a
              href="https://docs.moodle.org/503/en/Restrict_access_settings"
              target="_blank"
              rel="noreferrer"
            >
              Moodle · Restrict access settings
            </a>
            　将条件判断转化为教师可复核的先备提示。
          </p>
          <p>
            <a
              href="https://cmap.ihmc.us/Publications/ResearchPapers/TheoryUnderlyingConceptMaps"
              target="_blank"
              rel="noreferrer"
            >
              Novak 与 Cañas · 概念图
            </a>
            　用焦点问题、概念和连接词组织命题。
          </p>
          <p>
            <a
              href="https://doi.org/10.1007/s10648-010-9128-5"
              target="_blank"
              rel="noreferrer"
            >
              Sweller（2010）· 元素交互性
            </a>
            　分析任务中需要共同处理的关系。本站仅提供备课计数，不能据此测量认知负荷或注意力。
          </p>
        </section>
      )}
      {modal && (
        <div className="modal-mask">
          <div className="modal large" role="dialog" aria-label={modal}>
            <div className="modal-header">
              <h2>{modal}</h2>
              <button
                onClick={() => {
                  if (!changed.current || confirm("放弃本次未提交的更改？")) {
                    changed.current = false;
                    M("");
                  }
                }}
                aria-label="关闭"
              >
                关闭
              </button>
            </div>
            <form
              onChange={() => (changed.current = true)}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget),
                  get = (k: string) => String(data.get(k) || "").trim();
                if (modal === "班级学情" || modal === "新增班级") {
                  const name = get("group");
                  if (
                    !name ||
                    p.groups.some(
                      (x, j) =>
                        x.name === name && (j !== gi || modal === "新增班级"),
                    )
                  )
                    return N("请使用不重复的班级名称。");
                  const next: Group = {
                    name,
                    limit: get("limit") === "" ? -1 : +get("limit"),
                    basis: get("basis"),
                    levels: Object.fromEntries(
                      names.map((n, i) => [n, get("n" + i) as Level]),
                    ),
                  };
                  if (modal === "新增班级") {
                    change((z) => z.groups.push(next));
                    G(p.groups.length);
                  } else
                    change((z) => {
                      z.groups[gi] = next;
                      z.logs.forEach((x) => {
                        if (x.group === g.name) {
                          x.originalGroup ??= x.group;
                          x.group = name;
                        }
                      });
                    });
                } else if (modal === "标注本页") {
                  if (get("solution") && !get("check"))
                    return N("请先填写检查题，或清空检查题答案。");
                  if (
                    get("check") !== p.checks[r.s.id] &&
                    get("solution") &&
                    plannedAnswer(p, r.s) === get("solution") &&
                    !confirm("检查题已修改，确定原参考答案仍适用？")
                  )
                    return;
                  change((z) => {
                    z.pages[r.s.id] = split(get("concepts"));
                    if (
                      z.checks[r.s.id] &&
                      (get("check") !== z.checks[r.s.id] ||
                        get("solution") !== plannedAnswer(p, r.s))
                    ) {
                      ((z.history ??= {})[r.s.id] ??= []).unshift({
                        question: z.checks[r.s.id],
                        answer: plannedAnswer(p, r.s),
                      });
                    }
                    z.checks[r.s.id] = get("check");
                    const key = r.s.id;
                    if (get("check"))
                      (z.solutions ??= {})[key] = {
                        question: get("check"),
                        answer: get("solution"),
                      };
                    else if (z.solutions) delete z.solutions[key];
                  });
                } else if (modal === "核心问题")
                  change((z) => (z.focus = get("focus")));
                else if (modal === "概念关系") {
                  const q = {
                    a: get("a"),
                    b: get("b"),
                    kind: get("kind"),
                    verb: get("verb"),
                    answer: get("answer"),
                    question: get("question"),
                  };
                  if (!q.a || !q.b || q.a === q.b)
                    return N("请填写两个不同的概念。");
                  change((z) => {
                    if (pairIndex < 0) z.pairs.push(q);
                    else z.pairs[pairIndex] = q;
                  });
                } else if (modal === "调整节奏" && moves.length) {
                  save(simulate);
                  changed.current = false;
                  M("");
                  V([]);
                }
              }}
            >
              <div className="modal-body labform" key={modal}>
                {(modal === "班级学情" || modal === "新增班级") && (
                  <>
                    {modal === "班级学情" && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => open("新增班级")}
                      >
                        <Plus size={17} />
                        为本课新增班级或小组
                      </button>
                    )}
                    <div className="form-grid">
                      <label>
                        班级或小组名称
                        <input
                          name="group"
                          required
                          defaultValue={modal === "新增班级" ? "" : g.name}
                        />
                      </label>
                      <label>
                        每页个人提醒值（留空关闭）
                        <input
                          name="limit"
                          type="number"
                          min={0}
                          max={100}
                          defaultValue={
                            modal === "新增班级" || g.limit < 0 ? "" : g.limit
                          }
                        />
                      </label>
                    </div>
                    <label>
                      诊断依据与日期
                      <textarea
                        name="basis"
                        defaultValue={modal === "新增班级" ? "" : g.basis}
                        placeholder="例如，课前请学生比较两个实例，记录回答及判断依据。"
                      />
                    </label>
                    <p className="note">
                      按本课开始前的理解程度填写。只听过名称仍计作新概念。提醒值由教师设定，无法直接测量认知负荷。
                    </p>
                    {names.map((n, i) => (
                      <label className="level" key={n}>
                        {n}
                        <select
                          name={"n" + i}
                          defaultValue={
                            modal === "新增班级"
                              ? "待诊断"
                              : g.levels[n] || "待诊断"
                          }
                        >
                          {levels.map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </>
                )}
                {modal === "核心问题" && (
                  <label>
                    学生在本课结束时应能解释什么？
                    <textarea name="focus" defaultValue={p.focus} />
                  </label>
                )}
                {modal === "标注本页" && (
                  <>
                    <h3>
                      第 {r.i + 1} 页 · {r.s.title}
                    </h3>
                    <p>{r.s.knowledge || r.s.task}</p>
                    <label>
                      需要学生理解的概念，用顿号或换行分隔
                      <textarea
                        id="terms"
                        name="concepts"
                        rows={4}
                        defaultValue={r.names.join("、")}
                      />
                    </label>
                    <div className="labactions">
                      {names
                        .filter((n) => !r.names.includes(n))
                        .map((n) => (
                          <button
                            key={n}
                            type="button"
                            className="link"
                            onClick={() => {
                              const t = document.getElementById(
                                "terms",
                              ) as HTMLTextAreaElement;
                              t.value = unique([...split(t.value), n]).join(
                                "、",
                              );
                              changed.current = true;
                            }}
                          >
                            ＋{n}
                          </button>
                        ))}
                    </div>
                    <label>
                      本页结束时的理解检查（留空表示继续讲授）
                      <textarea
                        name="check"
                        defaultValue={p.checks[r.s.id]}
                        placeholder="填写计划停下来请学生作答的问题"
                      />
                    </label>
                    <label>
                      检查题参考作答（与原页互动分开）
                      <textarea
                        name="solution"
                        defaultValue={
                          p.checks[r.s.id] ? plannedAnswer(p, r.s) : ""
                        }
                        placeholder="未填写时显示尚无配套答案"
                      />
                    </label>
                    <p className="note">
                      概念标注供本课各班共用。新增条目默认待诊断，可在“学情”中分别确认。
                    </p>
                  </>
                )}
                {modal === "概念关系" && (
                  <>
                    <datalist id="termsList">
                      {names.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </datalist>
                    <label>
                      关系类型
                      <select name="kind" defaultValue={pair.kind}>
                        {[
                          "辨析",
                          "先备",
                          "因果",
                          "组成",
                          "过程",
                          "对照",
                          "其他",
                        ].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    {(["a", "verb", "b", "question", "answer"] as const).map(
                      (k, i) => (
                        <label key={k}>
                          {
                            [
                              "概念甲（先备项）",
                              "连接语",
                              "概念乙（目标项）",
                              "辨析或迁移问题",
                              "预期回答及依据",
                            ][i]
                          }
                          {i < 3 ? (
                            <input
                              name={k}
                              list={i === 1 ? undefined : "termsList"}
                              defaultValue={pair[k]}
                              required
                            />
                          ) : (
                            <textarea
                              name={k}
                              rows={3}
                              defaultValue={pair[k]}
                            />
                          )}
                        </label>
                      ),
                    )}
                    {pairIndex >= 0 && (
                      <button
                        type="button"
                        className="button danger"
                        disabled={!ready}
                        onClick={() => {
                          if (confirm("删除这条概念关系？"))
                            change((z) => z.pairs.splice(pairIndex, 1));
                        }}
                      >
                        删除关系
                      </button>
                    )}
                  </>
                )}
                {modal === "调整节奏" && (
                  <>
                    <h3>
                      第 {r.i + 1} 页 · {r.s.title}
                    </h3>
                    <p>
                      选择稍后讲解的概念。所有班级共用新的页面顺序。原页和目标页都将标为需重写，原始
                      PPT 文件保持不变。
                    </p>
                    {r.names.map((n) => (
                      <label className="level" key={n}>
                        {n}
                        <input
                          type="checkbox"
                          checked={moves.includes(n)}
                          onChange={(e) =>
                            V(
                              e.target.checked
                                ? [...moves, n]
                                : moves.filter((a) => a !== n),
                            )
                          }
                        />
                      </label>
                    ))}
                    <label>
                      移至
                      <select value={dest} onChange={(e) => D(e.target.value)}>
                        <option value="new">在本页之后插入新页</option>
                        {rows.slice(r.i + 1).map((x) => (
                          <option key={x.s.id} value={x.s.id}>
                            第 {x.i + 1} 页 · {x.s.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {moves.length > 0 && (
                      <div className="advice">
                        <strong>{g.name} · 试算结果</strong>
                        <p>
                          当前页新增量从 {r.fresh.length} 变为{" "}
                          {after[r.i].fresh.length}，全课单页峰值从{" "}
                          {peak.fresh.length} 变为{" "}
                          {Math.max(...after.map((x) => x.fresh.length))}
                          。两次检查之间的新增量峰值从 {peakSpan} 变为{" "}
                          {trialSpan}。
                        </p>
                        {after
                          .filter((x) => x.over || x.missing.length)
                          .map((x) => (
                            <p key={x.s.id}>
                              第 {x.i + 1} 页　新增 {x.fresh.length} 个{" "}
                              {x.missing.length
                                ? "需先检查 " + x.missing.join("、")
                                : ""}
                            </p>
                          ))}
                      </div>
                    )}
                  </>
                )}
                {msg && <p role="alert">{msg}</p>}
                {!ready && <p>本地数据库就绪后可以保存修改。</p>}
              </div>
              <div className="modal-footer">
                <button
                  className="button"
                  type="button"
                  onClick={() => {
                    if (!changed.current || confirm("放弃本次未提交的更改？")) {
                      changed.current = false;
                      M("");
                    }
                  }}
                >
                  取消
                </button>
                <button
                  className="button primary"
                  disabled={!ready || (modal === "调整节奏" && !moves.length)}
                >
                  {modal === "调整节奏" ? "应用调整" : "保存"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
