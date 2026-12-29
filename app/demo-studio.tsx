import React, { useState } from "react";
import { CanvasEditor } from "./canvas-editor";
import { blankDemo, demoHTML, Demo } from "./demo";
import { enabled } from "./practice";
import { uid, Lesson, Workspace } from "./model";
export function DemoStudio({
  l,
  w,
  edit,
  download,
}: {
  l: Lesson;
  w: Workspace;
  edit: (fn: (l: Lesson) => void) => void;
  download: (n: string, t: string) => void;
}) {
  const [free, F] = useState(false);
  const [d, set] = useState<Demo>(() => l.demos?.[0] || blankDemo("plot")),
    [msg, M] = useState("");
  const [modified, dirty] = useState(false);
  const active = l.aims?.find((a) => a.id === d.goal);
  const refs = l.passages || [];
  function update(v: Partial<Demo>) {
    set({ ...d, ...v });
    dirty(true);
    M("");
  }
  function change(x: Demo) {
    if (!modified || confirm("未保存的演示修改将丢失，继续切换？")) {
      set(x);
      dirty(false);
      M("");
    }
  }
  function field(
    k: "question" | "title" | "caption" | "x" | "y" | "credit" | "rows",
    label: string,
    multi = false,
  ) {
    return (
      <label>
        {label}
        {multi ? (
          <textarea
            rows={k === "rows" ? 5 : 2}
            value={d[k]}
            onChange={(e) => update({ [k]: e.target.value })}
          />
        ) : (
          <input
            value={d[k]}
            onChange={(e) => update({ [k]: e.target.value })}
          />
        )}
      </label>
    );
  }
  let html = "",
    err = "";
  try {
    html = demoHTML(d);
  } catch (e) {
    err = String(e);
  }
  function store() {
    const item = { ...d, id: uid(), date: new Date().toLocaleString("zh-CN") };
    edit((x) => (x.demos ??= []).unshift(item));
    changeSaved(item);
  }
  function changeSaved(item: Demo) {
    set(item);
    dirty(false);
    M("已加入本课演示列表，原稿保留。");
  }
  if (free)
    return (
      <CanvasEditor
        l={l}
        w={w}
        edit={edit}
        download={download}
        back={() => F(false)}
      />
    );
  return (
    <div className="sourceReview">
      <div className="freeEntry">
        <div>
          <h3>自由创作</h3>
          <small>描述教学需求，或手动组合图形、变量、曲线和分步提问。</small>
        </div>
        <button className="button primary" onClick={() => F(true)}>
          打开自由画布
        </button>
      </div>
      <div className="notebar">
        <h3>直观演示</h3>
        {l.demos?.length ? (
          <select
            aria-label="已存演示"
            value={d.id}
            onChange={(e) => {
              const found = l.demos?.find((x) => x.id === e.target.value);
              if (found) change(found);
            }}
          >
            <option value="" disabled>
              打开已存演示
            </option>
            {l.demos.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} · {x.date}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <div className="toolrow filters">
        {(
          [
            ["plot", "数据曲线"],
            ["diffusion", "双室扩散"],
            ["steps", "分步推演"],
          ] as const
        ).map(([k, t]) => (
          <button
            key={k}
            onClick={() => change(blankDemo(k))}
            className={k === d.type ? "chosen" : ""}
          >
            新建{t}
          </button>
        ))}
      </div>
      <details>
        <summary>教师自用 · 关联目标、选取依据与经验</summary>
        <label>
          学习目标
          <select
            value={d.goal}
            onChange={(e) => update({ goal: e.target.value })}
          >
            <option value="">暂不关联</option>
            {l.aims?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.goal}
              </option>
            ))}
          </select>
        </label>
        {active && (
          <>
            <p>{active.activity}</p>
            {active.question && (
              <button
                className="link"
                onClick={() => {
                  if (
                    confirm(
                      "用本课问题替换预测问题？请核对文字是否适合学生查看。",
                    )
                  )
                    update({ question: active.question });
                }}
              >
                采用引导问题 · {active.question}
              </button>
            )}
          </>
        )}
        {d.goal && !active && <p>原目标已移除，请重新关联。</p>}
        {refs.map((p) => (
          <article key={p.id}>
            <label>
              <input
                type="checkbox"
                checked={d.refs.includes(p.id)}
                onChange={(e) =>
                  update({
                    refs: e.target.checked
                      ? [...d.refs, p.id]
                      : d.refs.filter((id) => id !== p.id),
                  })
                }
              />
              {p.kind} · {p.name}　{p.location}
            </label>
            {d.refs.includes(p.id) && (
              <>
                <blockquote>{p.quote}</blockquote>
                {p.mode === "文件" && (
                  <button
                    className="link"
                    onClick={() =>
                      update({
                        credit: [
                          d.credit,
                          p.name + " " + p.version + " " + p.location,
                        ]
                          .filter(Boolean)
                          .join(" · "),
                      })
                    }
                  >
                    将文件名与位置加入公开署名
                  </button>
                )}
              </>
            )}
          </article>
        ))}
        {d.refs.some((id) => !refs.some((p) => p.id === id)) && (
          <p>原摘录已移除，请核对演示依据。</p>
        )}
        {!refs.length && (
          <small>可在「依据审阅」中保存教材、课标和课件摘录。</small>
        )}
        {enabled(w, l).map((r) => (
          <p key={r.id}>
            {r.channel} · {r.action}
          </p>
        ))}
      </details>
      <p>
        下方字段会写入学生端
        HTML。请核对授权、署名、单位与数据来源。演示中的追问可在播放时揭示，不能用来保密答案。
      </p>
      {field("title", "标题")}
      {field("question", "预测问题", true)}
      {d.type === "plot" && (
        <>
          <div className="toolrow">
            {field("x", "横坐标与单位")}
            {field("y", "纵坐标与单位")}
          </div>
          {field("rows", "每行一对 x, y，按横坐标递增。可粘贴两列数据", true)}
          <small>
            折线连接相邻读数，坐标范围取全部数据。请按实际数据修改示意署名。
          </small>
        </>
      )}
      {d.type === "steps" &&
        field("rows", "每行一步，格式为「名称 | 说明」", true)}
      {field("caption", "揭示后追问", true)}
      {field("credit", "公开署名或模型说明")}
      <h3>学生端预览</h3>
      {err ? (
        <p role="alert">{err}</p>
      ) : (
        <iframe sandbox="allow-scripts" title="课堂演示预览" srcDoc={html} />
      )}
      <div className="toolrow">
        <button className="button" disabled={!html} onClick={store}>
          {d.id ? "另存修改版" : "保存演示"}
        </button>
        <button
          className="button primary"
          disabled={!html}
          onClick={() =>
            download(d.title.replace(/[\\/:*?"<>|]/g, "_") + ".html", html)
          }
        >
          下载离线演示
        </button>
      </div>
      <small>
        {modified
          ? "当前调整尚未保存。请在切换页面前保存演示。"
          : msg || "可离线打开，无需账户或联网。示例可编辑。"}
      </small>
    </div>
  );
}
