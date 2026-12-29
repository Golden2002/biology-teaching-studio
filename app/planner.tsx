import React, { useState } from "react";
import {
  Download,
  Plus,
  ArrowRight,
  BookOpen,
  FileText,
  Check,
} from "lucide-react";
import { Lesson, Workspace, blankSlide, uid } from "./model";
import {
  Aim,
  Rule,
  applies,
  enabled,
  pages,
  promptFor,
  propose,
  criteria,
  output,
  sourceLocation,
} from "./practice";
import { bind, Env } from "./notebook";
import { saveBytes, word } from "./office";
import { DemoStudio } from "./demo-studio";
import type { Ask } from "./desk";
type Props = Env & {
  l: Lesson;
  edit: (fn: (l: Lesson) => void) => void;
  manage: () => void;
  go: (
    t: "tasks" | "slides" | "materials" | "overview" | "produce" | "review",
  ) => void;
  open: (id: string) => void;
};
export function aimDialog(
  l: Lesson,
  edit: Props["edit"],
  ask: Ask,
  old?: Aim,
  fill = false,
) {
  const seed = old || ({ goal: l.aims?.length ? "" : l.goal } as Aim);
  const suggested = fill ? promptFor(l, seed) : "";
  const draft = old && fill ? propose(l, old) : undefined;
  function choices(
    key: "material" | "slide",
    label: string,
    rows: { id: string; name: string }[],
  ) {
    const val = seed[key] || "",
      missing = val && !rows.some((r) => r.id === val);
    return {
      key,
      label,
      value: val,
      options: ["", ...rows.map((r) => r.id), ...(missing ? [val] : [])],
      labels: [
        "暂不关联",
        ...rows.map((r) => r.name),
        ...(missing ? ["原记录已移除，请重选"] : []),
      ],
    };
  }
  const common = l.aims?.[0];
  ask({
    title: old ? "修订目标与活动" : "设计学习目标",
    large: true,
    description: draft
      ? "按目标关键词拟定的候选内容仅填空项。请将情境、材料和评价依据具体化，保存前可自由修改。"
      : "目标会用于设计建议、逐页草稿、评价任务和物料。标为学生可见的文字供学习单选用。",
    inputs: [
      {
        key: "goal",
        label: "学生最终能独立完成什么",
        required: true,
        area: true,
        value: seed.goal,
      },
      {
        key: "group",
        label: "受众或班级",
        value: old?.group ?? common?.group,
        placeholder: "年级、课程层次或听众背景",
      },
      {
        key: "prior",
        label: "学情、先备知识与需要的帮助",
        value: old?.prior ?? common?.prior,
        area: true,
      },
      {
        key: "standard",
        label: "适用标准、版本和条目",
        value: old?.standard ?? common?.standard,
        placeholder:
          l.type === "AP Biology"
            ? "填写适用的 CED 版本与学习目标"
            : l.type === "IBDP Biology"
              ? "填写适用的指南年份、SL / HL 与条目"
              : l.type.includes("讲座")
                ? "选填活动要求或科学资料来源"
                : "课标条目、教材版本与页码",
      },
      choices(
        "material",
        "采用材料",
        l.materials.map((m) => ({
          id: m.id,
          name: m.name + " · " + m.date + " · " + m.id.slice(-5),
        })),
      ),
      {
        key: "position",
        label: "材料位置",
        value: seed.position,
        placeholder: "页码、段落或时间码",
      },
      choices(
        "slide",
        "关联已有逐页记录",
        l.slides.map((s, i) => ({ id: s.id, name: i + 1 + " · " + s.title })),
      ),
      {
        key: "activity",
        area: true,
        label: "学生可见 · 学习活动",
        value: seed.activity || draft?.activity,
        placeholder: "写出学生要做的事，保留必要条件和材料。",
      },
      {
        key: "question",
        area: true,
        label: "学生可见 · 引导问题",
        value: seed.question || suggested,
        placeholder: "先让学生作出判断，再要求给出理由。",
      },
      {
        key: "assessment",
        area: true,
        label: "学生可见 · 无提示检验",
        value: seed.assessment || draft?.assessment,
        placeholder: "换一个条件，要求学生独立解释或应用。",
      },
      {
        key: "criteria",
        area: true,
        label: "教师自用 · 达成依据或参考作答",
        value: seed.criteria || draft?.criteria,
      },
      {
        key: "evidence",
        area: true,
        label: "教师自用 · 匿名学习证据与下次调整",
        value: seed.evidence,
      },
    ],
    submit: "保存目标与关联",
    onSubmit: (v) => {
      const item = { ...old, ...v, id: old?.id || uid() } as Aim;
      edit((d) => {
        const arr = (d.aims ??= []);
        if (old) arr[arr.findIndex((x) => x.id === old.id)] = item;
        else arr.push(item);
      });
    },
  });
}
export function Planner({ l, w, edit, ask, update, go, open, manage }: Props) {
  const aims = l.aims || [],
    sources = pages(w).filter((p) => !p.trash);
  const [search, S] = useState(""),
    [pick, choose] = useState("");
  const filtered = sources.filter((p) =>
    [p.title, p.tags, p.body, p.source]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const src = filtered.find((x) => x.id === pick) || filtered[0];
  const active = enabled(w, l),
    all = applies(w, l);
  function task(title: string, text: string, aim?: Aim) {
    const id = uid();
    edit((d) => {
      d.tasks.push({
        id,
        name: title,
        type: aim ? "课堂活动" : "备课",
        detail: text,
        done: false,
      });
      if (aim) d.aims!.find((x) => x.id === aim.id)!.task = id;
    });
  }
  function draft(a: Aim) {
    const s = blankSlide("新授", a.goal.slice(0, 65));
    s.task = a.activity || a.goal;
    s.knowledge = a.goal;
    s.focus = a.prior;
    s.source = sourceLocation(l, a);
    s.exam = a.standard;
    s.interaction = [
      a.question || promptFor(l, a),
      ...active.filter((r) => r.channel === "课堂提问").map((r) => r.action),
    ].join("\n");
    s.answer = "";
    s.language = active
      .filter((r) => r.channel === "教师讲稿")
      .map((x) => x.action)
      .join("\n");
    s.notes = [
      "目标　" + a.goal,
      "授课对象　" + a.group,
      "独立检验　" + a.assessment,
      "判断依据　" + a.criteria,
      ...active
        .filter((r) => r.channel === "审阅检查")
        .map((r) => "核对　" + r.action),
    ].join("\n");
    ask({
      title: "核对新页草稿",
      description: "只追加新页，原页面保持不变。检查题与引导问题分别作答。",
      large: true,
      inputs: [
        { key: "title", label: "标题", value: s.title, required: true },
        { key: "task", label: "学习活动", area: true, value: s.task },
        {
          key: "interaction",
          label: "课堂问题",
          area: true,
          value: s.interaction,
        },
        { key: "language", label: "讲稿提示", area: true, value: s.language },
        { key: "notes", label: "教师备注", area: true, value: s.notes },
      ],
      submit: "追加新页并关联目标",
      onSubmit: (v) => {
        edit((d) => {
          d.slides.push({ ...s, ...v });
          const x = d.aims!.find((x) => x.id === a.id)!;
          (x.pageIds ??= []).push(s.id);
        });
        go("slides");
      },
    });
  }
  function accept(r: Rule) {
    const id = uid();
    edit((d) => {
      if (r.channel === "课堂提问") {
        const s = blankSlide("新授", r.title);
        s.id = id;
        s.interaction = r.action;
        s.notes = r.when;
        s.exam = "";
        d.slides.push(s);
      } else {
        d.tasks.push({
          id,
          name: r.title,
          type: "备课",
          detail: [r.action, r.when, "来源　" + r.title]
            .filter(Boolean)
            .join("\n"),
          done: false,
        });
      }
      (d.accepted ??= {})[r.id] = id;
    });
  }
  return (
    <section className="planner panel">
      <div className="notebar">
        <h2>学习目标与评价</h2>
        <button className="button" onClick={() => go("review")}>
          依据审阅
        </button>
        <button className="button" onClick={() => go("produce")}>
          <FileText size={16} />
          制作物料
        </button>
        <button
          className="button primary"
          onClick={() => aimDialog(l, edit, ask, undefined, true)}
        >
          <Plus size={16} />
          {aims.length ? "添加目标" : "从本课目标开始"}
        </button>
      </div>
      {!aims.length && (
        <div className="callout">
          <b>{l.goal || "先明确学生在课后可以独立完成什么。"}</b>
          <p>{promptFor(l, { goal: l.goal } as Aim)}</p>
          <small>
            以上是根据目标关键词提供的候选首问。确认后可补充学情、课程标准和评价依据。
          </small>
        </div>
      )}
      {aims.map((a, i) => {
        const gaps = criteria(w, l, a);
        const linked = l.tasks.find((t) => t.id === a.task);
        const stale =
          linked &&
          (linked.detail !==
            [a.assessment, a.criteria].filter(Boolean).join("\n") ||
            linked.name !== "独立检验 · " + a.goal);
        return (
          <article key={a.id} id={"row-" + a.id}>
            <div className="notebar">
              <h3>
                {i + 1}　{a.goal}
              </h3>
              <button
                className="link"
                onClick={() => aimDialog(l, edit, ask, a)}
              >
                编辑目标与证据
              </button>
            </div>
            <dl>
              {[
                ["对象与基础", [a.group, a.prior].filter(Boolean).join(" · ")],
                [
                  "标准与材料",
                  [a.standard, sourceLocation(l, a)]
                    .filter(Boolean)
                    .join(" · "),
                ],
                ["学习活动", a.activity],
                ["引导问题", a.question],
                ["独立检验", a.assessment],
                ["判断依据", a.criteria],
                ["课堂证据", a.evidence],
              ].map(([name, v]) => (
                <React.Fragment key={name}>
                  <dt>{name}</dt>
                  <dd>{v || "尚未记录"}</dd>
                </React.Fragment>
              ))}
            </dl>
            {gaps.length > 0 && (
              <details className="tips" open={i === 0}>
                <summary>{gaps.length} 项备课提示 · 展开核对依据</summary>
                {gaps.map((t) => (
                  <div key={t.label}>
                    <p>
                      <b>{t.label}</b>　{t.reason}
                    </p>
                    <small>依据　{t.basis}</small>
                    {w.principles
                      .filter((p) => p.title === t.basis)
                      .map((p) => (
                        <details key={p.id}>
                          <summary>查阅原则原文</summary>
                          <p>{p.detail}</p>
                        </details>
                      ))}
                    　
                    <button
                      className="link"
                      disabled={l.tasks.some(
                        (x) => x.name === t.label + " · " + a.goal,
                      )}
                      onClick={() => task(t.label + " · " + a.goal, t.reason)}
                    >
                      加入任务
                    </button>
                  </div>
                ))}
              </details>
            )}
            <div className="toolrow">
              <button className="button" onClick={() => draft(a)}>
                拟定新页
              </button>
              {(!a.question || !a.activity || !a.assessment || !a.criteria) && (
                <button
                  className="link"
                  onClick={() => aimDialog(l, edit, ask, a, true)}
                >
                  为未填项拟稿
                </button>
              )}
              {a.assessment && (!linked || stale) && (
                <button
                  className="button"
                  onClick={() =>
                    task(
                      "独立检验 · " + a.goal,
                      [a.assessment, a.criteria].filter(Boolean).join("\n"),
                      a,
                    )
                  }
                >
                  {stale ? "保留旧任务，另建评价" : "创建评价任务"}
                </button>
              )}
              {linked && (
                <button className="link" onClick={() => go("tasks")}>
                  {stale
                    ? "任务内容有差异，查看原稿"
                    : linked.done
                      ? "任务已办理 · 查看"
                      : "查看评价任务"}
                </button>
              )}
              {[...new Set([a.slide, ...(a.pageIds || [])])]
                .filter((id) => l.slides.some((s) => s.id === id))
                .map((id) => (
                  <button key={id} className="link" onClick={() => open(id)}>
                    打开第 {l.slides.findIndex((s) => s.id === id) + 1} 页
                  </button>
                ))}
              <button
                className="link"
                onClick={() => {
                  if (confirm("移除这个目标及其关联？保留已生成的任务和页面。"))
                    edit((d) => {
                      d.aims = d.aims?.filter((x) => x.id !== a.id);
                    });
                }}
              >
                移除目标
              </button>
            </div>
          </article>
        );
      })}
      <div className="notebar">
        <h2>本课采用的经验与原则</h2>
        <button className="link" onClick={manage}>
          笔记与应用管理 →
        </button>
      </div>
      <p className="fine">
        选择一条做法，决定用于哪堂课或整个目录。采纳操作只会新增内容。已有页面和任务需单独修订。
      </p>
      {l.frozen ? (
        <p>
          此副本沿用归档时的做法。
          <button
            className="link"
            onClick={() => {
              if (
                confirm(
                  "放弃这份副本的冻结设置，改用当前课程规则？原快照保留。",
                )
              )
                edit((d) => {
                  delete d.frozen;
                });
            }}
          >
            切换到当前设置
          </button>
        </p>
      ) : (
        <>
          <div className="toolrow">
            <input
              placeholder="查找经验、笔记或原则"
              aria-label="查找可用做法"
              value={search}
              onChange={(e) => S(e.target.value)}
            />
            <select
              aria-label="选择教学依据"
              value={src?.id || ""}
              onChange={(e) => choose(e.target.value)}
            >
              {filtered.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.kind} · {p.title.slice(0, 44)}
                </option>
              ))}
            </select>
            <button
              className="button"
              disabled={!src}
              onClick={() => bind(w, update, ask, src, l)}
            >
              选择用法与范围
            </button>
          </div>
          {src && (
            <details>
              <summary>查看依据 · {src.title}</summary>
              <p>{src.body}</p>
            </details>
          )}
        </>
      )}
      {all.map((r) => {
        const on = active.some((x) => x.id === r.id),
          used = l.accepted?.[r.id],
          exists = used && [...l.tasks, ...l.slides].some((x) => x.id === used);
        const source = sources.find((x) => x.id === r.ref);
        return (
          <article key={r.id}>
            <small>
              {r.target.startsWith("c:") ? "系列继承" : "本课"} · {r.channel}　
              {on ? "已启用" : "已暂停"}
            </small>
            <h3>{r.title}</h3>
            <p>{r.action}</p>
            {r.when && <p>适用条件　{r.when}</p>}
            {!l.frozen && source?.body !== r.source && (
              <small>来源已变动，保留已确认的内容。请在应用管理中核对。</small>
            )}
            <div className="toolrow">
              {on &&
                ["备课任务", "审阅检查", "课堂提问"].includes(r.channel) && (
                  <button
                    className="button"
                    disabled={!!exists}
                    onClick={() => accept(r)}
                  >
                    {exists
                      ? "已采纳，保留原稿"
                      : r.channel === "课堂提问"
                        ? "新增提问页"
                        : "加入任务"}
                  </button>
                )}
              {on && (
                <button className="link" onClick={() => go("produce")}>
                  查看物料
                </button>
              )}
              {!r.disabled && (l.frozen || source) && (
                <button
                  className="link"
                  onClick={() =>
                    edit((d) => {
                      d.muted = on
                        ? [...(d.muted || []), r.id]
                        : d.muted?.filter((x) => x !== r.id);
                    })
                  }
                >
                  {on ? "仅本课停用" : "本课恢复"}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
export function Production({ l, w, download, go, edit }: Props) {
  const [demo, D] = useState(false);
  const [student, T] = useState(false),
    [exclude, X] = useState<string[]>([]),
    [include, I] = useState<string[]>([]),
    [qs, Q] = useState(false);
  const rules = enabled(w, l),
    aims = l.aims || [];
  const list = rules.filter(
    (r) =>
      !student ||
      r.channel === "学生学习单" ||
      (qs && r.channel === "课堂提问"),
  );
  const selected = list
    .filter((r) => (student ? include.includes(r.id) : !exclude.includes(r.id)))
    .map((x) => x.id);
  const ids = aims.filter((a) => !exclude.includes(a.id)).map((a) => a.id);
  const text = output(w, l, student, ids, selected, qs);
  const empty =
    student &&
    !aims.some(
      (a) => ids.includes(a.id) && (a.question || a.activity || a.assessment),
    ) &&
    !selected.length;
  const name = l.title + (student ? "_学生学习单" : "_教师备课稿");
  return (
    <section className="planner panel">
      <div className="notebar">
        <h2>制作教学物料</h2>
        <button className="link" onClick={() => go("overview")}>
          回到学习目标
        </button>
      </div>
      <div className="toolrow filters">
        {["教师备课稿", "学生学习单"].map((n, i) => (
          <button
            key={n}
            className={!demo && student === !!i ? "chosen" : ""}
            onClick={() => {
              D(false);
              T(!!i);
            }}
          >
            {n}
          </button>
        ))}
        <button className={demo ? "chosen" : ""} onClick={() => D(true)}>
          直观演示
        </button>
      </div>
      {demo ? (
        <DemoStudio l={l} w={w} download={download} edit={edit} />
      ) : (
        <>
          <p className="fine">
            {student
              ? "只使用选中目标的活动、引导问题与检验。建议首问可能引用初填目标，请删去其中的班级与个人信息。经验文字另行勾选。请核对题干中是否含答案、私人信息或不宜分发的链接。"
              : "教师版含教学设计、课程要求、评价依据、所选做法及备课缺项。课堂观察原文不会自动写入。"}
          </p>
          <div className="choicegrid">
            <div>
              <h3>选用目标</h3>
              {aims.map((a) => (
                <label key={a.id}>
                  <input
                    type="checkbox"
                    checked={ids.includes(a.id)}
                    onChange={(e) =>
                      X(
                        e.target.checked
                          ? exclude.filter((x) => x !== a.id)
                          : [...exclude, a.id],
                      )
                    }
                  />
                  {a.goal}
                </label>
              ))}
              {!aims.length && (
                <button className="link" onClick={() => go("overview")}>
                  先为本课设计目标与活动
                </button>
              )}
            </div>
            <div>
              <h3>选用经验与原则</h3>
              {student && (
                <label>
                  <input
                    type="checkbox"
                    checked={qs}
                    onChange={(e) => Q(e.target.checked)}
                  />
                  允许另选课堂提问
                </label>
              )}
              {list.map((r) => (
                <label key={r.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(r.id)}
                    onChange={(e) => {
                      const state = student ? include : exclude,
                        set = student ? I : X;
                      set(
                        state.includes(r.id)
                          ? state.filter((x) => x !== r.id)
                          : [...state, r.id],
                      );
                    }}
                  />
                  {student ? r.action : r.title + " · " + r.channel}
                </label>
              ))}
              {!list.length && <small>本课没有适用于该版本的做法。</small>}
            </div>
          </div>
          <h3>导出预览</h3>
          <pre className="proof">
            {empty ? "请先添加学生可见的学习活动、问题或检验。" : text}
          </pre>
          <div className="toolrow">
            <button
              className="button primary"
              disabled={empty}
              onClick={() => {
                try {
                  saveBytes(name + ".docx", word(text));
                } catch (e) {
                  alert(String(e));
                }
              }}
            >
              <Download size={16} />
              导出 Word
            </button>
            <button
              className="button"
              disabled={empty}
              onClick={() => download(name + ".md", text)}
            >
              导出 Markdown
            </button>
          </div>
        </>
      )}
    </section>
  );
}
