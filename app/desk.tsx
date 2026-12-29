import { downloadFile } from "./storage";
import React, { useState, useRef } from "react";
import {
  FilePlus2,
  FolderOpen,
  Pin,
  Search,
  ChevronRight,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  Check,
  Download,
  Copy,
  NotebookPen,
  History,
  BookOpen,
  Upload,
  PinOff,
  CornerDownLeft,
  ClipboardList,
  FileText,
} from "lucide-react";
import { Lesson, Workspace, uid, today, Material } from "./model";
import {
  findWork,
  chapterText,
  Hit,
  Session,
  Step,
  sheet,
  Draft,
  Target,
} from "./preparation";
import Fern from "./fern";
export type Ask = (x: {
  resumeRun?: { id: string; step?: string };
  title: string;
  inputs: {
    key: string;
    label: string;
    value?: string;
    options?: string[];
    labels?: string[];
    required?: boolean;
    area?: boolean;
    placeholder?: string;
  }[];
  submit: string;
  onSubmit: (v: Record<string, string>) => void;
  large?: boolean;
  description?: string;
}) => void;
type Editor = (cb: (l: Lesson) => void) => void;
export function Desk({
  w,
  query,
  search,
  open,
  ask,
  pin,
  create,
  files,
  quick,
  recent,
  drafts,
  resume,
  drop,
  library,
  template,
  ready,
}: {
  w: Workspace;
  query: string;
  search: (q: string) => void;
  open: (h: Hit) => void;
  ask: Ask;
  pin: (id: string) => void;
  create: () => void;
  files: (list: FileList) => void;
  quick: (note: string) => void;
  recent: string[];
  drafts: Draft[];
  resume: (d: Draft) => void;
  drop: (d: Draft) => void;
  library: () => void;
  template: () => void;
  ready: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const all = w.chapters.flatMap((c) =>
    c.lessons.map((l) => ({ l, path: chapterText(w, c.id) })),
  );
  const ordered = [...all].sort(
    (a, b) => (b.l.edited || 0) - (a.l.edited || 0),
  );
  const hits = findWork(w, query);
  const pinned = ordered.filter((x) => x.l.pinned);
  const recentRows = recent
    .map((id) => all.find((a) => a.l.id === id))
    .filter((x) => !!x)
    .filter((x) => !x.l.pinned);
  function list(title: string, rows: typeof all) {
    if (!rows.length) return null;
    return (
      <section className="desklist">
        <h2>
          {title}
          <small>{rows.length}</small>
        </h2>
        {rows.map(({ l, path }) => {
          const todoPages = l.slides.filter((x) => x.status === "需重写");
          const run = l.runs?.[0],
            todo = run?.steps.filter((s) => !s.skip && !s.checked).length;
          return (
            <div key={l.id} className="deskline">
              <button
                className="deskmain"
                onClick={() =>
                  open({ l, path, tab: "overview", kind: "", text: "" })
                }
              >
                <span className="seal">
                  <BookOpen size={20} />
                </span>
                <span>
                  <b>{l.title}</b>
                  <small>
                    {path}　/　{l.type}
                    {l.edited
                      ? "　·　" +
                        new Date(l.edited).toLocaleDateString("zh-CN", {
                          month: "numeric",
                          day: "numeric",
                        })
                      : ""}
                  </small>
                </span>
              </button>
              {run ? (
                <button
                  className="deskstatus"
                  onClick={() =>
                    open({
                      l,
                      path,
                      tab: "runs",
                      kind: "",
                      text: "",
                      target: run.id,
                    })
                  }
                >
                  {run.name} · {todo ? todo + " 项待核" : "查看清单"}
                </button>
              ) : todoPages.length ? (
                <button
                  className="deskstatus"
                  onClick={() =>
                    open({
                      l,
                      path,
                      tab: "slides",
                      target: todoPages[0].id,
                      kind: "",
                      text: "",
                    })
                  }
                >
                  {todoPages.length} 页需重写 →
                </button>
              ) : (
                <small className="deskstatus">
                  {l.materials.length} 份资料　{l.slides.length} 页记录
                </small>
              )}
              <button
                className="iconbutton"
                title={l.pinned ? "取消置顶" : "置顶"}
                onClick={() => pin(l.id)}
              >
                {l.pinned ? <PinOff size={17} /> : <Pin size={17} />}
              </button>
            </div>
          );
        })}
      </section>
    );
  }
  return (
    <div className="desk">
      <div className="deskhead">
        <div>
          <div className="eyebrow">个人备课空间</div>
          <h1>继续工作</h1>
        </div>
        <button className="button" onClick={library}>
          <FolderOpen size={16} />
          课程与资料
        </button>
      </div>
      <div className="finder">
        <Search size={21} />
        <input
          aria-label="搜索全部工作"
          placeholder="查找旧问题、手记、材料或归档版本"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {query && <button onClick={() => search("")}>清除</button>}
      </div>
      {query.trim() ? (
        <section className="desklist">
          <h2>
            搜索结果 <small>{hits.length} 条</small>
          </h2>
          <p className="fine">检索已录入的文字和附件名称，未读取附件正文。</p>
          {hits.map((h, i) => (
            <button className="hit" key={i} onClick={() => open(h)}>
              <b>
                {h.l.title} · {h.kind}
              </b>
              <small>
                {h.path} / {h.tab === "versions" ? "历史版本" : "当前稿"}
              </small>
              <span>{h.text}</span>
            </button>
          ))}
          {!hits.length && <p>未找到匹配内容，请试试更短的关键词。</p>}
        </section>
      ) : (
        <>
          <div className="deskgrid">
            <div>
              {drafts.length > 0 && (
                <section className="desklist">
                  <h2>
                    未提交草稿 <small>仅此浏览器</small>
                  </h2>
                  {drafts.map((d) => (
                    <div className="deskline" key={d.key}>
                      <button className="deskmain" onClick={() => resume(d)}>
                        <History size={18} />
                        <span>
                          <b>{d.title}</b>
                          <small>
                            {new Date(d.stamp).toLocaleString("zh-CN")} ·
                            继续编辑
                          </small>
                        </span>
                      </button>
                      <button className="link" onClick={() => drop(d)}>
                        放弃
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {pinned.length > 0 && list("置顶", pinned)}
              {recentRows.length > 0 && list("最近查看", recentRows)}
              {list(
                recentRows.length || pinned.length ? "其他备课" : "我的备课",
                ordered.filter(
                  (x) =>
                    !x.l.pinned && !recentRows.some((y) => y.l.id === x.l.id),
                ),
              )}
              {!all.length && <p>可先记下一个问题，也可直接添加已有材料。</p>}
            </div>
            <aside className="start">
              <Fern />
              <h2>开始备课</h2>
              <button disabled={!ready} onClick={create}>
                <FilePlus2 />
                空白备课
                <ChevronRight />
              </button>
              <button disabled={!ready} onClick={() => input.current?.click()}>
                <Upload />
                从已有文件开始
                <ChevronRight />
              </button>
              <input
                ref={input}
                hidden
                type="file"
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) files(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                disabled={!ready}
                onClick={() =>
                  ask({
                    title: "记下一句话",
                    inputs: [
                      {
                        key: "note",
                        label: "问题、想法或匿名课堂观察",
                        area: true,
                        required: true,
                      },
                    ],
                    submit: "保存为独立手记",
                    onSubmit: (v) => quick(v.note),
                  })
                }
              >
                <NotebookPen />
                随手记
                <ChevronRight />
              </button>
              <button onClick={template}>
                <ClipboardList />
                选用课时模板
                <ChevronRight />
              </button>
              <p>
                可以只准备一场讲座或一份资料。需要时再添加章节、页面和授课安排。
              </p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
export function Notes({
  l,
  edit,
  ask,
  go,
}: {
  l: Lesson;
  edit: Editor;
  ask: Ask;
  go: (tab: Target) => void;
}) {
  function jot() {
    ask({
      title: "添加手记",
      inputs: [
        {
          key: "body",
          label: "待处理的问题、材料位置或匿名观察",
          area: true,
          required: true,
        },
        {
          key: "session",
          label: "关联授课（可选）",
          options: ["", ...(l.runs?.map((r) => r.id) || [])],
          labels: ["独立记录", ...(l.runs?.map((r) => r.name) || [])],
        },
      ],
      submit: "记下",
      onSubmit: (v) =>
        edit((d) =>
          (d.notes ??= []).unshift({
            id: uid(),
            time: new Date().toLocaleString("zh-CN"),
            body: v.body,
            session: v.session,
            topic: l.runs?.find((r) => r.id === v.session)?.name,
          }),
        ),
    });
  }
  return (
    <section className="worknotes panel">
      <div className="notebar">
        <h2>备课手记</h2>
        <button className="button" onClick={jot}>
          <Plus size={16} />
          记一条
        </button>
        <button className="link" onClick={() => go("materials")}>
          添加资料
        </button>
        <button className="link" onClick={() => go("runs")}>
          授课清单 →
        </button>
      </div>
      {!l.notes?.length && (
        <p className="fine">记录备课想法或匿名课堂反馈，无需关联课件。</p>
      )}
      {l.notes?.map((n) => (
        <article key={n.id} id={"row-" + n.id}>
          <small>
            {n.time}　{n.topic}
          </small>
          <p>{n.body}</p>
          <button
            className="link"
            onClick={() =>
              ask({
                title: "修订手记",
                inputs: [
                  {
                    key: "body",
                    label: "内容",
                    area: true,
                    value: n.body,
                    required: true,
                  },
                ],
                submit: "保存手记",
                onSubmit: (v) =>
                  edit((d) => {
                    d.notes!.find((x) => x.id === n.id)!.body = v.body;
                  }),
              })
            }
          >
            编辑
          </button>
        </article>
      ))}
    </section>
  );
}
export function Runs({
  l,
  edit,
  ask,
  download,
  start,
  recover,
}: {
  recover?: Draft;
  l: Lesson;
  edit: Editor;
  ask: Ask;
  download: (name: string, text: string) => void;
  start?: string;
}) {
  const [id, select] = useState(start || "");
  const runs = l.runs || [],
    r = runs.find((x) => x.id === id) || runs[0];
  function change(fn: (r: Session) => void) {
    edit((d) => fn(d.runs!.find((x) => x.id === r.id)!));
  }
  function make(copy = false, modify = false) {
    ask({
      resumeRun: { id: r?.id || "" },
      title: modify ? "修改授课安排" : copy ? "另存一次授课" : "新建授课清单",
      description: copy
        ? "沿用材料与位置。所有环节将恢复使用并重新核对，不复制观察。"
        : "可用于课堂、讲座或无课件活动。",
      inputs: [
        {
          key: "name",
          label: "班级、受众或场次名称",
          required: true,
          value: modify ? r.name : "",
        },
        {
          key: "date",
          label: "日期或时间安排",
          value: modify ? r.date : today(),
        },
        {
          key: "note",
          area: true,
          label: "场地、目标或备用方案",
          value: modify ? r.note : "",
        },
      ],
      submit: modify ? "保存安排" : "创建清单",
      onSubmit: (v) => {
        if (modify) return change((x) => Object.assign(x, v));
        const next: Session = {
          id: uid(),
          name: v.name,
          note: v.note,
          date: v.date,
          steps: copy
            ? r.steps.map((s) => ({
                ...s,
                id: uid(),
                checked: false,
                skip: false,
              }))
            : [],
        };
        edit((d) => (d.runs ??= []).unshift(next));
        select(next.id);
      },
    });
  }
  function step(s?: Step) {
    const opts = [
      ...(s?.resource ? [s.resource] : []),
      ...l.materials,
      ...l.versions.flatMap((v) => v.materials),
    ];
    const refs = [...new Map(opts.map((x) => [JSON.stringify(x), x])).values()];
    ask({
      resumeRun: { id: r.id, step: s?.id },
      title: s ? "修改授课环节" : "添加授课环节",
      description: "保存所选材料的当前引用。改动后需重新核对位置和揭示顺序。",
      inputs: [
        { key: "title", label: "活动或问题", required: true, value: s?.title },
        {
          key: "resource",
          label: "固定材料版本",
          options: ["", ...refs.map((_, i) => String(i))],
          labels: [
            "不用附件",
            ...refs.map(
              (x) =>
                x.name +
                " · " +
                (x.url ? x.url.slice(0, 60) + " · " : "") +
                x.date +
                " · " +
                (x.fileId || x.id).slice(-6) +
                (x === s?.resource ? "（原选）" : ""),
            ),
          ],
          value: s?.resource ? "0" : "",
        },
        {
          key: "location",
          label: "位置与讲授顺序",
          placeholder: "页码及对象、讲稿段落或视频时间码",
          value: s?.location,
        },
        {
          key: "audience",
          label: "可见范围",
          options: ["教师自用", "学生投影", "纸面分发", "公众展示"],
          value: s?.audience,
        },
        {
          key: "timing",
          label: "揭示时机",
          placeholder: "先预测，再显示结论",
          value: s?.timing,
        },
        {
          key: "note",
          label: "核对依据 / 未决问题",
          area: true,
          value: s?.note,
        },
      ],
      submit: "保存环节",
      onSubmit: (v) =>
        change((x) => {
          const a: Step = {
            id: s?.id || uid(),
            title: v.title,
            resource:
              v.resource === ""
                ? undefined
                : structuredClone(refs[Number(v.resource)]),
            location: v.location,
            audience: v.audience,
            timing: v.timing || "未指定",
            note: v.note,
            checked: false,
            skip: s?.skip,
          };
          if (s) x.steps[x.steps.findIndex((y) => y.id === s.id)] = a;
          else x.steps.push(a);
        }),
    });
  }
  const mounted = useRef(false);
  React.useEffect(() => {
    if (mounted.current || !recover?.run) return;
    mounted.current = true;
    if (["修改授课环节", "添加授课环节"].includes(recover.kind))
      step(r.steps.find((x) => x.id === recover.run?.step));
    else make(recover.kind === "另存一次授课", recover.kind === "修改授课安排");
  }, []);
  const active = r?.steps.filter((s) => !s.skip) || [];
  return (
    <section className="panel worknotes">
      <div className="notebar">
        <h2>本次授课</h2>
        <button className="button primary" onClick={() => make()}>
          <Plus size={16} />
          新建清单
        </button>
        {r && (
          <button className="button" onClick={() => make(true)}>
            <Copy size={16} />
            另存一场
          </button>
        )}
      </div>
      {!r ? (
        <p>
          按实际授课顺序选用材料、指定位置和揭示时机。清单可独立于幻灯片使用。
        </p>
      ) : (
        <>
          <div className="notebar">
            <select
              aria-label="选择授课场次"
              value={r.id}
              onChange={(e) => select(e.target.value)}
            >
              {runs.map((a, i) => (
                <option value={a.id} key={a.id}>
                  {i + 1} · {a.name}　{a.date}
                </option>
              ))}
            </select>
            <button className="link" onClick={() => make(false, true)}>
              修改安排
            </button>
            <button
              className="button"
              onClick={() =>
                download(l.title + "_" + r.name + "_教师清单.md", sheet(l, r))
              }
            >
              <Download size={16} />
              导出教师清单
            </button>
          </div>
          <p>{r.note}</p>
          <p className="fine">
            本次使用 {active.length} 项 ·{" "}
            {active.filter((x) => !x.checked).length} 项待核对 · 略过{" "}
            {r.steps.length - active.length}{" "}
            项。导出不含附件，链接内容仍可能变化。
          </p>
          {r.steps.map((s, i) => (
            <article className={s.skip ? "skipped" : ""} key={s.id}>
              <div className="notebar">
                <b>
                  {i + 1}　{s.title}
                </b>
                <button className="link" onClick={() => step(s)}>
                  编辑
                </button>
                {[-1, 1].map((a) => (
                  <button
                    className="iconbutton"
                    key={a}
                    title={a < 0 ? "上移" : "下移"}
                    disabled={!r.steps[i + a]}
                    onClick={() =>
                      change((x) => {
                        const other = x.steps[i + a];
                        x.steps[i + a] = x.steps[i];
                        x.steps[i] = other;
                        x.steps[i].checked = false;
                        x.steps[i + a].checked = false;
                      })
                    }
                  >
                    {a < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                  </button>
                ))}
                <button
                  className="link"
                  onClick={() =>
                    change((x) => {
                      x.steps[i].skip = !s.skip;
                      x.steps.forEach((t) => (t.checked = false));
                    })
                  }
                >
                  {s.skip ? "恢复使用" : "本次略过"}
                </button>
                <button
                  className="iconbutton"
                  title="移除环节"
                  onClick={() => {
                    if (confirm("从本场清单移除此项？材料原件不会删除。"))
                      change((x) => {
                        x.steps.splice(i, 1);
                        x.steps.forEach((t) => (t.checked = false));
                      });
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <p>
                {s.resource?.fileId ? (
                  <button
                    className="link"
                    onClick={() =>
                      void downloadFile(
                        s.resource!.fileId!,
                        s.resource!.name,
                      ).catch((e) => alert(String(e)))
                    }
                  >
                    {s.resource.name} · {s.resource.date} ·{" "}
                    {s.resource.fileId.slice(-6)}
                  </button>
                ) : s.resource ? (
                  <a
                    href={
                      /^https?:\/\//i.test(s.resource.url || "")
                        ? s.resource.url
                        : undefined
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.resource.name} · {s.resource.date} ·{" "}
                    {s.resource.id.slice(-6)}
                  </a>
                ) : (
                  "无指定文件"
                )}
                　{s.location}
              </p>
              <p>
                {s.audience}　/　{s.timing}
              </p>
              <small>{s.note}</small>
              {!s.skip && (
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={s.checked}
                    onChange={() =>
                      change((x) => (x.steps[i].checked = !s.checked))
                    }
                  />
                  已核对材料、顺序和可见范围
                </label>
              )}
            </article>
          ))}
          <button className="button" onClick={() => step()}>
            <Plus size={16} />
            添加环节
          </button>
        </>
      )}
    </section>
  );
}
