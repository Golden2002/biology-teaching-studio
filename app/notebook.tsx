import React, { useState } from "react";
import {
  BookOpen,
  Plus,
  Star,
  RotateCcw,
  Archive,
  Download,
  Search,
} from "lucide-react";
import { Workspace, Lesson, uid, today } from "./model";
import {
  Page,
  pages,
  patchPage,
  TextVersion,
  channels,
  Rule,
} from "./practice";
import { chapterText, inbox } from "./preparation";
import type { Ask } from "./desk";
export type Update = (fn: (w: Workspace) => void) => void;
export type Env = {
  w: Workspace;
  update: Update;
  ask: Ask;
  download: (name: string, value: string) => void;
};
export type Intent = {
  id?: string;
  kind: "经验" | "笔记";
  from?: string;
  sourceLesson?: string;
};
const time = () => new Date().toLocaleString("zh-CN", { hour12: false });
export function writeEntry(
  w: Workspace,
  update: Update,
  ask: Ask,
  intent: Intent,
  copy?: Record<string, string>,
) {
  const all = pages(w),
    p = all.find((x) => x.id === intent.id),
    from = all.find((x) => x.id === intent.from);
  const kind = intent.kind;
  const lessons = w.chapters.flatMap((c) =>
    c.lessons.map((l) => ({
      id: l.id,
      title: chapterText(w, c.id) + " / " + l.title,
    })),
  );
  const restore = copy || {};
  ask({
    title: (p ? "修订" : from ? "提炼" : "新建") + kind,
    entry: intent,
    baseText: JSON.stringify(p || null),
    description: copy
      ? "原记录已变化，恢复的文字将保存为独立副本。"
      : kind === "经验"
        ? "写出做法、依据和适用条件。保存后由你决定是否用于课程。"
        : "文字自动暂存在本浏览器。保存后可在笔记本中检索和回看历史。",
    large: true,
    inputs: [
      {
        key: "title",
        label: "标题（留空取首行）",
        value: restore.title ?? p?.title ?? from?.title,
      },
      {
        key: "body",
        label: kind === "经验" ? "观察、尝试、效果与适用边界" : "笔记内容",
        required: true,
        area: true,
        value: restore.body ?? p?.body ?? from?.body,
        placeholder: "可分段记录。涉及学生时请匿名。",
      },
      {
        key: "tags",
        label: "标签",
        placeholder: "用空格或顿号分隔",
        value: restore.tags ?? p?.tags ?? from?.tags,
      },
      ...(!p && kind === "笔记"
        ? [
            {
              key: "dest",
              label: "存放位置",
              options: ["", ...lessons.map((l) => l.id)],
              labels: ["独立笔记", ...lessons.map((l) => l.title)],
              value: intent.sourceLesson || "",
            },
          ]
        : []),
      ...(!p?.origin
        ? [
            {
              key: "source",
              label: "来源或适用情境",
              value: restore.source ?? p?.source ?? from?.source ?? "",
            },
          ]
        : []),
    ],
    submit: "保存" + kind,
    onSubmit: (v) => {
      const t = {
        title: v.title || v.body.split(/\n/)[0].slice(0, 45),
        body: v.body,
        tags: v.tags || "",
        source: v.source || p?.source || "",
        time: time(),
      };
      const id = uid();
      update((d) => {
        if (p) {
          patchPage(d, p.id, {}, t);
          return;
        }
        if (kind === "经验") {
          d.experiences.unshift({
            id,
            title: t.title,
            detail: t.body,
            tags: t.tags,
            lesson: t.source,
            date: today(),
            updated: t.time,
            from: from?.id,
          });
          return;
        }
        const dest = d.chapters
          .flatMap((c) => c.lessons)
          .find((l) => l.id === v.dest);
        if (dest) {
          (dest.notes ??= []).unshift({ id, ...t, topic: t.source });
          dest.edited = Date.now();
        } else (d.journal ??= []).unshift({ id, ...t, kind });
      });
    },
  });
}
export function targetList(w: Workspace) {
  return [
    ...w.chapters
      .filter((c) => c.id !== inbox)
      .map((c) => ({
        id: "c:" + c.id,
        label: "系列 · " + chapterText(w, c.id) + "（含后续课时）",
      })),
    ...w.chapters.flatMap((c) =>
      c.lessons.map((l, i) => ({
        id: "l:" + l.id,
        label: chapterText(w, c.id) + " / " + (i + 1) + " · " + l.title,
      })),
    ),
  ];
}
export function bind(
  w: Workspace,
  update: Update,
  ask: Ask,
  p: Page,
  forLesson?: Lesson,
  rule?: Rule,
) {
  const targets = targetList(w);
  if (!targets.length) {
    alert("请先建立一节课或一个系列目录。");
    return;
  }
  const standard =
    p.id === "p:edu-agency"
      ? "撤去第一次提示，换一个情境，让学生独立解释并说明依据。"
      : p.id === "p:edu-purpose"
        ? "检查本课是否给学生留下提出异议、修正判断和说明理由的机会。"
        : "";
  ask({
    title: rule ? "修订使用方式" : "用于备课",
    large: true,
    description:
      "来源 · " +
      p.title +
      "。规则按所选范围立即生效。只填写要实际采用的做法，学生学习单只使用你明确选择的文字。",
    inputs: [
      {
        key: "target",
        label: "作用范围",
        options: targets.map((t) => t.id),
        labels: targets.map((t) => t.label),
        value:
          rule?.target ||
          (forLesson
            ? "l:" + forLesson.id
            : p.origin
              ? "l:" + p.origin
              : targets.find((t) => t.id.startsWith("l:"))?.id),
      },
      {
        key: "channel",
        label: "用于",
        options: [...channels],
        value: rule?.channel || (p.kind === "原则" ? "审阅检查" : "教师讲稿"),
      },
      {
        key: "action",
        label: "执行内容（进入学生学习单前请去除答案和私人信息）",
        area: true,
        required: true,
        value: rule?.action || standard || p.body,
        placeholder: "为这节课写一句可执行的操作或可直接使用的问题。",
      },
      {
        key: "when",
        label: "适用条件或例外（教师提示）",
        value: rule?.when,
        placeholder: "由教师核对，不会自动推断条件是否满足",
      },
    ],
    submit: rule ? "更新并采用当前来源" : "启用这条做法",
    onSubmit: (v) => {
      const id = rule?.id || uid();
      const item: Rule = {
        id,
        source: p.body,
        ref: p.id,
        title: p.title,
        channel: v.channel,
        target: v.target,
        action: v.action,
        when: v.when,
        created: time(),
      };
      update((d) => {
        const arr = (d.rules ??= []);
        const i = arr.findIndex((x) => x.id === id);
        if (i >= 0) arr[i] = item;
        else arr.unshift(item);
      });
    },
  });
}
export function Rules({
  w,
  update,
  ask,
  refId,
}: {
  w: Workspace;
  update: Update;
  ask: Ask;
  refId?: string;
}) {
  const targets = targetList(w),
    all = pages(w);
  return (
    <>
      {w.rules
        ?.filter((x) => !refId || x.ref === refId)
        .map((x) => {
          const p = all.find((y) => y.id === x.ref);
          return (
            <article className="rule" key={x.id}>
              <small>
                {targets.find((y) => y.id === x.target)?.label || "范围已移除"}
                　·　{x.channel}
              </small>
              <h3>
                {x.title}　
                {x.disabled
                  ? "已停用"
                  : !p || p.trash
                    ? "来源已收起"
                    : "已启用"}
              </h3>
              <p>{x.action}</p>
              {x.when && <small>适用条件　{x.when}</small>}
              {p && (p.body !== x.source || p.title !== x.title) && (
                <p className="attention">
                  原文已更新。仍采用上次确认的做法，请核对后修订。
                </p>
              )}
              <div className="toolrow">
                {p && !p.trash && (
                  <button
                    className="link"
                    onClick={() => bind(w, update, ask, p, undefined, x)}
                  >
                    修订用法
                  </button>
                )}
                <button
                  className="link"
                  onClick={() =>
                    update((d) => {
                      d.rules!.find((y) => y.id === x.id)!.disabled =
                        !x.disabled;
                    })
                  }
                >
                  {x.disabled ? "启用" : "停用"}
                </button>
                <button
                  className="link"
                  onClick={() => {
                    if (
                      confirm(
                        "移除这条应用设置？原始笔记和已经采纳的任务、页面会保留。",
                      )
                    )
                      update(
                        (d) =>
                          (d.rules = d.rules?.filter((y) => y.id !== x.id)),
                      );
                  }}
                >
                  解除关联
                </button>
              </div>
            </article>
          );
        })}
    </>
  );
}
export function Notebook({
  w,
  update,
  ask,
  download,
  start,
  showExperiences,
  go,
}: {
  start?: string;
  showExperiences: boolean;
  go: (id: string) => void;
} & Env) {
  const [q, setQ] = useState(""),
    [filter, F] = useState(showExperiences ? "经验" : "全部"),
    [id, select] = useState(start || "");
  const all = pages(w),
    list = all
      .filter(
        (p) =>
          p.kind !== "原则" &&
          (filter === "回收站"
            ? p.trash
            : !p.trash &&
              (filter === "全部" ||
                p.kind === filter ||
                (filter === "星标" && p.star))) &&
          q
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .every((s) =>
              [p.title, p.source, p.tags, p.body]
                .join(" ")
                .toLowerCase()
                .includes(s),
            ),
      )
      .sort(
        (a, b) =>
          Number(!!b.star) - Number(!!a.star) ||
          (b.time || "").localeCompare(a.time || "", "zh-CN", {
            numeric: true,
          }),
      );
  const p = list.find((x) => x.id === id) || list[0];
  function make(kind: "笔记" | "经验") {
    F(kind);
    select("");
    setQ("");
    writeEntry(w, update, ask, { kind });
  }

  function restore(v: TextVersion) {
    if (confirm("将此版本恢复为当前内容？当前版本也会保留。"))
      update((d) => patchPage(d, p.id, {}, { ...v, time: time() }));
  }
  return (
    <div className="book">
      <div className="notebar">
        <h1>{showExperiences ? "教学经验库" : "教学笔记本"}</h1>
        <button className="button" onClick={() => make("经验")}>
          记录经验
        </button>
        <button className="button primary" onClick={() => make("笔记")}>
          <Plus size={17} />
          写笔记
        </button>
      </div>
      <p className="fine">
        独立笔记、课时手记与经验集中查阅。选择「用于备课」后才影响指定课程。用章节目录组织课程系列。
      </p>
      <div className="toolrow filters">
        {["全部", "笔记", "经验", "星标", "回收站", "应用管理"].map((s) => (
          <button
            key={s}
            className={s === filter ? "chosen" : ""}
            onClick={() => {
              F(s);
              select("");
              setQ("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {filter === "应用管理" ? (
        <section className="panel planner">
          <h2>课程与系列的使用设置</h2>
          <p>
            设置按目录或课时标识匹配。修改原文后先保留已确认的做法。移出目录会停止继承，已写入的内容保持不变。
          </p>
          <Rules w={w} update={update} ask={ask} />
          {!w.rules?.length && (
            <p>从笔记、经验或教学原则中选择「用于备课」即可开始。</p>
          )}
        </section>
      ) : (
        <div className="bookgrid">
          <section className="index">
            <div className="finder">
              <Search size={17} />
              <input
                aria-label="搜索笔记"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="标题、标签、全文"
              />
            </div>
            {list.map((n) => (
              <button
                className={n.id === p?.id ? "rowNote chosen" : "rowNote"}
                key={n.id}
                onClick={() => select(n.id)}
              >
                <small>
                  {n.star ? "★ " : ""}
                  {n.kind} · {n.time.split(" ")[0]}
                </small>
                <strong>{n.title}</strong>
                <small>{n.tags || n.source || n.body.slice(0, 38)}</small>
              </button>
            ))}
            {!list.length && <p>这里还没有匹配的记录。</p>}
          </section>
          {p ? (
            <article className="sheet" key={p.id}>
              <div className="toolrow">
                <small>
                  {p.time}　{p.kind}
                </small>
                {!p.trash && (
                  <button
                    className="iconbutton"
                    title={p.star ? "取消星标" : "加星标"}
                    onClick={() =>
                      update((d) => patchPage(d, p.id, { star: !p.star }))
                    }
                  >
                    <Star size={18} fill={p.star ? "#b78b36" : "none"} />
                  </button>
                )}
                <button
                  className="link"
                  onClick={() =>
                    download(
                      p.title.replace(/[\\/:*?"<>|]/g, "_") + ".md",
                      ["# " + p.title, p.time, p.source, p.tags, p.body].join(
                        "\n\n",
                      ),
                    )
                  }
                >
                  <Download size={15} /> 导出
                </button>
                <button
                  className="link"
                  onClick={() => {
                    if (
                      p.trash ||
                      confirm("移到回收站？关联做法将暂停，恢复后可继续使用。")
                    )
                      update((d) => patchPage(d, p.id, { trash: !p.trash }));
                  }}
                >
                  {p.trash ? "恢复" : "移到回收站"}
                </button>
              </div>
              <h2>{p.title}</h2>
              <small>
                {p.tags}　{p.source}
              </small>
              {p.origin && (
                <button className="link" onClick={() => go(p.origin!)}>
                  查看来源课时
                </button>
              )}
              <div className="noteText">{p.body}</div>
              {p.from && (
                <details>
                  <summary>查看提炼来源</summary>
                  <p>
                    {pages(w).find((x) => x.id === p.from && !x.trash)?.body ||
                      "原笔记已移除或在回收站中"}
                  </p>
                </details>
              )}
              {!p.trash && (
                <div className="toolrow">
                  <button
                    className="button"
                    onClick={() =>
                      writeEntry(w, update, ask, {
                        id: p.id,
                        kind: p.kind === "笔记" ? "笔记" : "经验",
                      })
                    }
                  >
                    编辑
                  </button>
                  {p.kind === "笔记" && (
                    <button
                      className="button"
                      onClick={() =>
                        writeEntry(w, update, ask, { kind: "经验", from: p.id })
                      }
                    >
                      提炼为经验
                    </button>
                  )}
                  <button
                    className="button primary"
                    onClick={() => bind(w, update, ask, p)}
                  >
                    用于备课
                  </button>
                </div>
              )}
              {p.history?.length ? (
                <details>
                  <summary>修订记录 · {p.history.length}</summary>
                  {p.history.map((v, i) => (
                    <article key={i}>
                      <small>
                        {v.time} · {v.tags}
                      </small>
                      <b>{v.title}</b>
                      <p>{v.body}</p>
                      {!p.trash && (
                        <button className="link" onClick={() => restore(v)}>
                          恢复此版
                        </button>
                      )}
                    </article>
                  ))}
                </details>
              ) : null}
              <Rules w={w} update={update} ask={ask} refId={p.id} />
            </article>
          ) : (
            <article className="sheet">
              从左侧选择记录，或开始写一条新笔记。
            </article>
          )}
        </div>
      )}
    </div>
  );
}
