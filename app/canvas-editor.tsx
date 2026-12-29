import React, { useState, useRef, useEffect } from "react";
import {
  Scene,
  Shape,
  Board,
  shapes,
  sanitize,
  sceneHTML,
  example,
  blank,
  rect,
  sphereLesson,
} from "./scene";
import { AskModel } from "./model-tools";
import { sceneJob } from "./inference";
import { Lesson, Workspace, uid } from "./model";
import { enabled } from "./practice";
const shapeLabels = {
  circle: "圆",
  rect: "矩形",
  text: "文字",
  line: "线段",
  arrow: "箭头",
  curve: "曲线",
  number: "动态读数",
};
const sections = {
  title: "标题",
  credit: "来源说明",
  steps: "教学步骤",
  controls: "参数",
  layers: "图层",
};
const keys = Object.keys(sections) as (keyof Scene)[];
type Draft = {
  scene: Scene;
  author: string;
  brief: string;
  refs: string[];
  goal: string;
  parent: string;
};
const temp = new Map<string, Draft>();
function start(b?: Board): Draft {
  return {
    scene: b?.scene || blank(),
    author: b?.author || "教师",
    brief: b?.brief || "",
    refs: b?.refs || [],
    goal: b?.goal || "",
    parent: b?.id || "",
  };
}
function Preview({ scene }: { scene: Scene }) {
  try {
    return (
      <iframe
        sandbox="allow-scripts"
        title="自由画布预览"
        srcDoc={sceneHTML(scene)}
      />
    );
  } catch (e) {
    return (
      <p className="attention" role="alert">
        {String(e)}
      </p>
    );
  }
}
export function CanvasEditor({
  l,
  w,
  edit,
  download,
  back,
}: {
  l: Lesson;
  w: Workspace;
  edit: (fn: (l: Lesson) => void) => void;
  download: (n: string, t: string) => void;
  back: () => void;
}) {
  const [draft, D] = useState<Draft>(
    () => temp.get(l.id) || start(l.boards?.[0]),
  );
  const [undo, U] = useState<Draft[]>([]),
    [redo, R] = useState<Draft[]>([]),
    [msg, M] = useState(""),
    [mode, modeSet] = useState<"new" | "edit">("new");
  const [proposal, P] = useState<{
    scene: Scene;
    author: string;
    source: Draft;
  } | null>(null);
  const [skip, exclude] = useState<number[]>([]);
  const [include, I] = useState<(keyof Scene)[]>(keys),
    [idx, index] = useState(0),
    [kind, K] = useState<Shape["kind"]>("circle");
  const [dirty, mark] = useState(temp.has(l.id));
  const upload = useRef<HTMLInputElement>(null);
  const { scene: d, goal, refs, brief } = draft;
  const aim = l.aims?.find((x) => x.id === goal);
  const selected = (l.passages || []).filter((p) => refs.includes(p.id));
  const rules = enabled(w, l);
  const invalid = (goal && !aim) || selected.length !== refs.length;
  const name = d.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 70) || "课堂演示";
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function set(next: Draft, history = true) {
    if (history) {
      U([...undo.slice(-39), draft]);
      R([]);
    }
    temp.set(l.id, next);
    D(next);
    mark(true);
    M("");
  }
  function update(cb: (x: Scene) => void) {
    const x = structuredClone(d);
    cb(x);
    set({ ...draft, scene: x });
  }
  function change(text: string, next: Draft) {
    if (dirty && !confirm("当前画布有未保存的调整。确认切换？")) return;
    D(next);
    temp.delete(l.id);
    mark(false);
    P(null);
    U([]);
    R([]);
    index(0);
    M(text);
  }
  function protect(fn: () => void) {
    try {
      fn();
    } catch (e) {
      M(String(e));
    }
  }
  function valid() {
    const x = sanitize(d);
    if (!x.layers.length) throw Error("请先添加图层。");
    return x;
  }
  function save() {
    const scene = valid(),
      b: Board = {
        id: uid(),
        date: new Date().toLocaleString("zh-CN", { hour12: false }),
        goal,
        refs,
        author: draft.author,
        brief,
        scene,
      };
    edit((x) => (x.boards ??= []).unshift(b));
    D(start(b));
    temp.delete(l.id);
    mark(false);
    M("已保存独立版本，旧版保留。");
  }
  function field(
    label: string,
    value: string,
    write: (v: string) => void,
    area = false,
  ) {
    return (
      <label>
        {label}
        {area ? (
          <textarea
            rows={3}
            value={value}
            onChange={(e) => write(e.target.value)}
          />
        ) : (
          <input value={value} onChange={(e) => write(e.target.value)} />
        )}
      </label>
    );
  }
  const i = Math.min(idx, d.layers.length - 1),
    layer = d.layers[i];
  function shape(v: Partial<Shape>) {
    update((x) => Object.assign(x.layers[i], v));
  }
  const errors = invalid ? "原目标或摘录已被移除，请重新选择。" : "";
  const merged = proposal
    ? (Object.fromEntries(
        keys.map((k) => [
          k,
          include.includes(k)
            ? k === "layers"
              ? proposal.scene.layers.filter((_, i) => !skip.includes(i))
              : proposal.scene[k]
            : d[k],
        ]),
      ) as Scene)
    : null;
  const duplicate = (item: Shape, n: number) =>
    proposal?.scene.layers
      .slice(0, n)
      .findIndex(
        (y) =>
          y.kind === item.kind &&
          ["x", "y", "w", "h"].every(
            (k) => y[k as keyof Shape] === item[k as keyof Shape],
          ),
      ) ?? -1;
  return (
    <div className="sourceReview boardStudio">
      <div className="notebar">
        <h3>自由画布</h3>
        <button className="link" onClick={back}>
          返回常用演示
        </button>
      </div>
      <div className="toolrow">
        <button
          className="button"
          onClick={() => change("从空白画布开始", start())}
        >
          新建空白
        </button>
        <button
          className="button"
          onClick={() =>
            change("可编辑示意稿", { ...start(), scene: example() })
          }
        >
          打开示例
        </button>
        <button
          className="button"
          onClick={() =>
            change("细胞尺度课例", { ...start(), scene: sphereLesson() })
          }
        >
          细胞尺度课例
        </button>
        <select
          aria-label="打开画布版本"
          value={draft.parent}
          onChange={(e) =>
            change(
              "已打开保存的版本",
              start(l.boards?.find((x) => x.id === e.target.value)),
            )
          }
        >
          <option disabled value="">
            历史版本
          </option>
          {l.boards?.map((x) => (
            <option key={x.id} value={x.id}>
              {x.scene.title} · {x.date}
            </option>
          ))}
        </select>
        <input
          type="file"
          ref={upload}
          accept=".json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 160000) throw Error("画布文件过大。");
              const scene = sanitize(JSON.parse(await f.text()));
              change("导入完成，请保存到本课。", {
                ...start(),
                scene,
                author: "导入画布",
              });
            } catch (err) {
              M(String(err));
            }
          }}
        />
        <button className="link" onClick={() => upload.current?.click()}>
          导入画布 JSON
        </button>
      </div>
      <p className="fine">
        可从空白开始逐项编辑，也可请模型创建或修订。保存会新增版本。未保存的调整只在此标签页内暂留至刷新。
      </p>
      <details open={!l.boards?.length}>
        <summary>用自然语言生成或修改</summary>
        <div className="toolrow filters">
          {(["new", "edit"] as const).map((m) => (
            <button
              key={m}
              className={m === mode ? "chosen" : ""}
              onClick={() => {
                modeSet(m);
                P(null);
              }}
            >
              {m === "new" ? "根据需求生成" : "在当前画布上修改"}
            </button>
          ))}
        </div>
        <label>
          教学需求（教师自用）
          <textarea
            rows={3}
            value={brief}
            maxLength={1500}
            onChange={(e) => set({ ...draft, brief: e.target.value })}
            placeholder="想让学生发现什么？哪些量可以变？先显示什么？最后要求学生解释什么？"
          />
        </label>
        <details>
          <summary>选用课程内容 · 已选 {selected.length} 条依据</summary>
          <label>
            学习目标
            <select
              value={goal}
              onChange={(e) => set({ ...draft, goal: e.target.value })}
            >
              <option value="">不加入</option>
              {l.aims?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.goal}
                </option>
              ))}
            </select>
          </label>
          {l.passages?.map((p) => (
            <label key={p.id}>
              <input
                type="checkbox"
                checked={refs.includes(p.id)}
                onChange={(e) =>
                  set({
                    ...draft,
                    refs: e.target.checked
                      ? [...refs, p.id]
                      : refs.filter((id) => id !== p.id),
                  })
                }
              />
              {p.kind} · {p.name} · {p.location}
              <blockquote>{p.quote}</blockquote>
            </label>
          ))}
          {rules.length > 0 && <p>本课启用的做法（点击加入需求）</p>}
          {rules.map((r) => (
            <button
              className="link"
              key={r.id}
              onClick={() =>
                set({ ...draft, brief: (draft.brief + "\n" + r.action).trim() })
              }
            >
              {r.title} · {r.action}
            </button>
          ))}
          {errors && (
            <button
              className="link"
              onClick={() => set({ ...draft, goal: "", refs: [] })}
            >
              清空关联
            </button>
          )}
        </details>
        <p>
          {mode === "edit"
            ? "本次包含当前画布全文，模型会返回可比较的新稿。"
            : "本次不发送原画布。"}
          已选择的材料会进入请求。请核对来源与授权。{errors}
        </p>
        <AskModel
          disabled={!brief.trim() || !!invalid}
          button={mode === "edit" ? "确认发送并修订" : "确认发送并生成"}
          prepare={() =>
            sceneJob(
              brief,
              aim?.goal || "",
              selected,
              mode === "edit" ? sanitize(d) : undefined,
            )
          }
          accept={(result, model) => {
            const scene = sanitize(result);
            if (!scene.layers.length) throw Error("返回的画布没有图层。");
            P({ scene, author: model.model, source: draft });
            I(keys);
            exclude([]);
          }}
        />
      </details>
      {proposal && merged && (
        <div className="modelRecord">
          <h3>候选稿 · {proposal.author}</h3>
          <p>
            选择想采用的部分，预览会显示组合后的内容。图层可能依赖同一稿的参数与步骤。
          </p>
          <div className="toolrow">
            {keys.map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={include.includes(k)}
                  onChange={(e) =>
                    I(
                      e.target.checked
                        ? [...include, k]
                        : include.filter((x) => x !== k),
                    )
                  }
                />
                {sections[k]} ·{" "}
                {JSON.stringify(d[k]) === JSON.stringify(proposal.scene[k])
                  ? "相同"
                  : "有变动"}
              </label>
            ))}
          </div>
          {include.includes("layers") && (
            <details
              open={proposal.scene.layers.some((p, n) => duplicate(p, n) >= 0)}
            >
              <summary>逐层选用 · 共 {proposal.scene.layers.length} 层</summary>
              {proposal.scene.layers.map((p, n) => (
                <label key={n}>
                  <input
                    type="checkbox"
                    checked={!skip.includes(n)}
                    onChange={(e) =>
                      exclude(
                        e.target.checked
                          ? skip.filter((x) => x !== n)
                          : [...skip, n],
                      )
                    }
                  />{" "}
                  {n + 1} · {shapeLabels[p.kind]} {p.label}　从第 {p.from}{" "}
                  步出现{" "}
                  {duplicate(p, n) >= 0 && (
                    <strong>
                      与第 {duplicate(p, n) + 1}{" "}
                      层位置及尺寸相同，请核对是否有意重叠。
                    </strong>
                  )}
                </label>
              ))}
            </details>
          )}
          <Preview scene={merged} />
          <details>
            <summary>核对原稿与模型稿</summary>
            <pre>{JSON.stringify(d, null, 2)}</pre>
            <pre>{JSON.stringify(proposal.scene, null, 2)}</pre>
          </details>
          {proposal.source !== draft && (
            <p>当前稿已变化，请重新生成后再采用。</p>
          )}
          <div className="toolrow">
            <button
              className="button primary"
              disabled={
                proposal.source !== draft ||
                !include.length ||
                !merged.layers.length
              }
              onClick={() =>
                protect(() => {
                  const scene = sanitize(merged);
                  set({ ...draft, scene, author: proposal.author });
                  index(0);
                  P(null);
                  M("已采用到可编辑草稿。检查后请保存版本。");
                })
              }
            >
              采用所选部分
            </button>
            <button className="link" onClick={() => P(null)}>
              放弃候选稿
            </button>
          </div>
        </div>
      )}
      <div className="notebar">
        <h3>编辑与试放</h3>
        <button
          className="link"
          disabled={!undo.length}
          onClick={() => {
            R([draft, ...redo]);
            set(undo[undo.length - 1], false);
            U(undo.slice(0, -1));
          }}
        >
          撤销
        </button>
        <button
          className="link"
          disabled={!redo.length}
          onClick={() => {
            U([...undo, draft]);
            set(redo[0], false);
            R(redo.slice(1));
          }}
        >
          重做
        </button>
      </div>
      <div className="boardGrid">
        <div className="boardForm">
          {field("标题", d.title, (v) => update((x) => (x.title = v)))}
          {field("对学生公开的资料来源或模型假设", d.credit, (v) =>
            update((x) => (x.credit = v)),
          )}
          <details>
            <summary>可调参数 · {d.controls.length} / 4</summary>
            {d.controls.map((p, j) => (
              <article key={j}>
                {field("变量 " + "abcd"[j] + " 的名称", p.name, (v) =>
                  update((x) => (x.controls[j].name = v)),
                )}
                <div className="ranges">
                  {(["min", "max", "value"] as const).map((k, n) => (
                    <label key={k}>
                      {["最小", "最大", "初始"][n]}
                      <input
                        type="number"
                        value={p[k]}
                        onChange={(e) =>
                          update(
                            (x) => (x.controls[j][k] = Number(e.target.value)),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                {j === d.controls.length - 1 && (
                  <button
                    className="link"
                    onClick={() => update((x) => x.controls.pop())}
                  >
                    移除末项
                  </button>
                )}
              </article>
            ))}
            <button
              className="button"
              disabled={d.controls.length >= 4}
              onClick={() =>
                update((x) =>
                  x.controls.push({
                    name: "变量 " + "abcd"[x.controls.length],
                    min: 0,
                    max: 100,
                    value: 50,
                  }),
                )
              }
            >
              添加参数
            </button>
          </details>
          <details>
            <summary>分步提问 · {d.steps.length} / 12</summary>
            {d.steps.map((s, j) => (
              <article key={j}>
                {field("第 " + (j + 1) + " 步 · 先问", s.prompt, (v) =>
                  update((x) => (x.steps[j].prompt = v)),
                )}
                {field(
                  "点击后揭示",
                  s.reveal,
                  (v) => update((x) => (x.steps[j].reveal = v)),
                  true,
                )}
                {d.steps.length > 1 && (
                  <button
                    className="link"
                    onClick={() =>
                      update((x) => {
                        x.steps.splice(j, 1);
                        for (const layer of x.layers)
                          if (layer.from > j + 1 || layer.from > x.steps.length)
                            layer.from--;
                      })
                    }
                  >
                    移除此步
                  </button>
                )}
              </article>
            ))}
            <button
              className="button"
              disabled={d.steps.length >= 12}
              onClick={() =>
                update((x) =>
                  x.steps.push({ prompt: "接下来会怎样？", reveal: "" }),
                )
              }
            >
              添加步骤
            </button>
          </details>
          <details open>
            <summary>图层 · {d.layers.length} / 50</summary>
            <div className="toolrow">
              <select
                value={kind}
                onChange={(e) => K(e.target.value as Shape["kind"])}
                aria-label="图层类型"
              >
                {shapes.map((k) => (
                  <option key={k} value={k}>
                    {shapeLabels[k]}
                  </option>
                ))}
              </select>
              <button
                className="button"
                disabled={d.layers.length >= 50}
                onClick={() => {
                  index(d.layers.length);
                  update((x) =>
                    x.layers.push({
                      ...rect(kind),
                      ...(kind === "number" && !d.controls.length
                        ? { w: "100*t" }
                        : {}),
                    }),
                  );
                }}
              >
                添加图层
              </button>
            </div>
            {layer && (
              <>
                <select
                  aria-label="编辑图层"
                  value={i}
                  onChange={(e) => index(Number(e.target.value))}
                >
                  {d.layers.map((p, j) => (
                    <option value={j} key={j}>
                      {j + 1} · {shapeLabels[p.kind]} {p.label}
                    </option>
                  ))}
                </select>
                {field("标注", layer.label, (v) => shape({ label: v }))}
                <div className="ranges">
                  <label>
                    颜色
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => shape({ color: e.target.value })}
                    />
                  </label>
                  <label>
                    出现步骤
                    <select
                      value={layer.from}
                      onChange={(e) => shape({ from: Number(e.target.value) })}
                    >
                      {d.steps.map((_, j) => (
                        <option key={j}>{j + 1}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="ranges">
                  {field("横坐标", layer.x, (v) => shape({ x: v }))}
                  {field("纵坐标", layer.y, (v) => shape({ y: v }))}
                </div>
                <div className="ranges">
                  {field(
                    {
                      circle: "半径",
                      text: "字号",
                      number: "数值公式",
                      line: "终点 X",
                      arrow: "终点 X",
                      rect: "宽",
                      curve: "曲线宽度",
                    }[layer.kind],
                    layer.w,
                    (v) => shape({ w: v }),
                  )}
                  {!["text", "number", "circle"].includes(layer.kind) &&
                    field(
                      layer.kind === "rect"
                        ? "高度"
                        : layer.kind === "curve"
                          ? "纵向偏移 h(u)"
                          : "终点 Y",
                      layer.h,
                      (v) => shape({ h: v }),
                    )}
                </div>
                <small>
                  左上角为 (0,0)，向右到 960，向下到
                  500。位置、尺寸可以直接填数字。后面的图层覆盖前面的图层。
                </small>
                <details>
                  <summary>如何联动与播放</summary>
                  <p>
                    写 120+600*t 可让横坐标随播放从 120 变化到 720。t 是 0–1
                    的时间进度，s 是步骤序号。参数依序使用 a、b、c、d。曲线中 u
                    从 0 到 1，负偏移向上，如 -a*u^2。
                  </p>
                  <small>
                    支持 + - * / ^、括号、pi、sin、cos、sqrt、exp、log 和
                    abs。请检查极端取值和定义域。
                  </small>
                </details>
                <div className="toolrow">
                  {[
                    [-1, "下移"],
                    [1, "上移"],
                  ].map(([offset, label]) => (
                    <button
                      key={label}
                      className="link"
                      disabled={!d.layers[i + Number(offset)]}
                      onClick={() => {
                        update((x) => {
                          x.layers.splice(i, 1);
                          x.layers.splice(i + Number(offset), 0, layer);
                        });
                        index(i + Number(offset));
                      }}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    className="link"
                    disabled={d.layers.length >= 50}
                    onClick={() => {
                      update((x) => x.layers.push({ ...layer }));
                      index(d.layers.length);
                    }}
                  >
                    复制
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      update((x) => x.layers.splice(i, 1));
                      index(0);
                    }}
                  >
                    删除图层
                  </button>
                </div>
              </>
            )}
          </details>
        </div>
        <div className="boardShow">
          <Preview scene={d} />
          <p>
            预览中可拖动滑杆、播放和分步揭示。请检查图形、参数边界和教学结论。公开文字及隐藏说明均可被学生查看。
          </p>
          <div className="toolrow">
            <button className="button primary" onClick={() => protect(save)}>
              保存画布版本
            </button>
            <button
              className="button"
              onClick={() =>
                protect(() => download(name + ".html", sceneHTML(valid())))
              }
            >
              下载演示 HTML
            </button>
            <button
              className="link"
              onClick={() =>
                protect(() =>
                  download(name + ".json", JSON.stringify(valid(), null, 2)),
                )
              }
            >
              导出可编辑 JSON
            </button>
          </div>
          <small>
            {dirty ? "本版尚未保存 · " : ""}
            {draft.author}　{msg}
          </small>
        </div>
      </div>
    </div>
  );
}
