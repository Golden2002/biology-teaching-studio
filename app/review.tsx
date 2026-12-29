import React, { useState, useMemo, useRef } from "react";
import type { Lesson } from "./model";
import { SemanticPanel } from "./model-tools";
import { uid } from "./model";
import { pages, enabled } from "./practice";
import {
  common,
  normalize,
  analyse,
  fields,
  stale,
  decide,
  report,
} from "./evidence";
import type { Batch, Passage, Kind, Decision } from "./evidence";
import { readEvidence, Parsed } from "./read-evidence";
import { readAttachment } from "./read-attachment";
import type { Env } from "./notebook";
type Props = Env & {
  l: Lesson;
  edit: (fn: (l: Lesson) => void) => void;
  go: (t: "overview" | "produce") => void;
};
const now = () => new Date().toLocaleString("zh-CN", { hour12: false });
const sources = ["文件或附件", "笔记与经验", "本课页面", "手动摘录"];
function Cite({ p }: { p: Passage }) {
  return (
    <details className="citation">
      <summary>
        {p.kind} · {p.name}　{p.location}
      </summary>
      <blockquote>{p.quote}</blockquote>
      <small>
        {p.mode} · {p.version} · {p.date}
        {p.digest && " · SHA-256 " + p.digest}
      </small>
    </details>
  );
}
export function Review({ l, w, edit, download, go }: Props) {
  const [aid, target] = useState(""),
    [tab, mode] = useState(0),
    [kind, setKind] = useState<Kind>("教材");
  const [version, V] = useState(""),
    [name, N] = useState(""),
    [location, L] = useState(""),
    [quote, Q] = useState("");
  const [query, search] = useState(""),
    [doc, loaded] = useState<Parsed>(),
    [attach, R] = useState(""),
    [busy, B] = useState(false),
    [msg, M] = useState("");
  const [selected, S] = useState<string[]>([]),
    [bid, view] = useState(""),
    [limit, more] = useState(12);
  const picker = useRef<HTMLInputElement>(null);
  const aims = l.aims || [],
    a = aims.find((x) => x.id === aid) || aims[0],
    list = l.passages || [],
    history = l.reviews || [],
    batch = history.find((x) => x.id === bid) || history[0];
  const selectedRefs = list.filter((p) => selected.includes(p.id));
  const candidates = useMemo(() => {
    const items: Passage[] = [];
    const base = { date: "", version: "", digest: "", id: "" };
    for (const p of pages(w))
      if (!p.trash)
        items.push({
          ...base,
          mode: "笔记本",
          kind: p.kind === "原则" ? "原则" : "经验",
          name: p.title,
          location: p.source || p.kind,
          version: p.time,
          quote: p.body,
          ref: p.id,
        });
    for (const r of enabled(w, l))
      items.unshift({
        ...base,
        mode: "已启用",
        kind: r.ref.startsWith("p:") ? "原则" : "经验",
        name: r.title,
        location: r.channel,
        version: r.created,
        quote: [r.action, r.when].filter(Boolean).join("\n"),
        ref: r.id,
      });
    l.slides.forEach((s, i) => {
      for (const [title, text] of [
        ["知识", s.knowledge],
        ["问题", s.interaction],
        ["学习任务", s.task],
        ["讲稿", s.language],
      ])
        if (text.trim())
          items.push({
            ...base,
            mode: "课时",
            kind: "课件",
            name: s.title,
            location: "第 " + (i + 1) + " 页 · " + title,
            quote: text,
            ref: s.id + "#" + title,
          });
    });
    return items;
  }, [w, l]);
  function status(p: Passage) {
    if (p.mode === "文件") {
      if (
        p.ref &&
        !l.materials.some((m) => m.fileId === p.ref) &&
        doc?.digest !== p.digest
      )
        return "原附件已移除";
      if (doc?.name === p.name && doc.digest !== p.digest)
        return "同名文件已变化";
      if (doc?.digest === p.digest) {
        if (
          !doc.pieces.some(
            (x) => x.location === p.location && x.quote === p.quote,
          )
        )
          return "原文或位置未匹配";
      }
      return "";
    }
    if (p.mode === "摘录") return "";
    const cur = candidates.find((c) => c.mode === p.mode && c.ref === p.ref);
    return !cur
      ? "来源已移除或已停用"
      : cur.quote !== p.quote ||
          cur.name !== p.name ||
          cur.location !== p.location
        ? "来源已修改"
        : "";
  }
  async function load(get: () => Promise<Blob>, name: string, ref = "") {
    B(true);
    M("");
    loaded(undefined);
    try {
      const parsed = await readEvidence(await get(), name);
      loaded(parsed);
      R(ref);
      search("");
      more(12);
      V("");
      setKind(/\.pptx$/i.test(name) ? "课件" : "教材");
    } catch (e) {
      M("无法提取文字。请核对格式或改用手动摘录。" + String(e));
    } finally {
      B(false);
    }
  }
  const choices = useMemo(() => {
    const src: Passage[] =
      tab === 0
        ? (doc?.pieces || []).map((x) => ({
            ...x,
            kind,
            mode: "文件",
            id: "",
            ref: attach,
            version,
            digest: doc!.digest,
            name: doc!.name,
            date: "",
          }))
        : candidates.filter((p) =>
            tab === 1 ? p.mode !== "课时" : p.mode === "课时",
          );
    const words = normalize(query).split(/\s+/);
    return src
      .filter((p) =>
        words.every((k) =>
          normalize([p.name, p.quote, p.location].join(" ")).includes(k),
        ),
      )
      .map((p) => ({ p, t: common(a?.goal || "", p.quote) }))
      .sort((x, y) => y.t.length - x.t.length);
  }, [tab, kind, query, version, doc, attach, candidates, a]);
  function add(p: Passage) {
    if (!p.quote.trim() || !p.location.trim() || !p.name.trim())
      return M("请补全来源、原文和位置。");
    const old = list.find(
      (x) =>
        x.quote === p.quote &&
        x.kind === p.kind &&
        x.version === p.version &&
        x.name === p.name &&
        x.location === p.location &&
        x.digest === p.digest &&
        x.ref === p.ref &&
        p.mode === x.mode,
    );
    if (!old && p.quote.length > 12000)
      return M("请先在来源中截取较短的段落。");
    const item = old || { ...p, id: uid(), date: now() };
    if (!old) edit((d) => (d.passages ??= []).unshift(item));
    S((prev) => [...new Set([...prev, item.id])]);
    M(old ? "已选中原有摘录。" : "已保存到本课并勾选，可继续选取其他来源。");
  }
  function run() {
    if (!a || !selectedRefs.length || selectedRefs.some(status)) return;
    if (selectedRefs.length > 16)
      return M("请每次选用不超过 16 条依据，分批审阅。");
    const b: Batch = {
      id: uid(),
      target: structuredClone(a),
      refs: structuredClone(selectedRefs),
      date: now(),
      items: analyse(a, selectedRefs).map((x) => ({
        ...x,
        status: "待决定",
        time: "",
        note: "",
        after: "",
      })),
    };
    commitBatch(b);
  }
  function commitBatch(b: Batch) {
    if (JSON.stringify(b).length > 110000)
      return M("该批次文字过多，请分批审阅。");
    edit((d) => (d.reviews ??= []).unshift(b));
    view(b.id);
    requestAnimationFrame(() =>
      document
        .getElementById("reviewResults")
        ?.scrollIntoView({ block: "start" }),
    );
    M("已生成 " + b.items.length + " 条候选建议。请在下方逐条核对。");
  }
  const current = aims.find((x) => x.id === batch?.target.id);
  function apply(
    i: number,
    state: "采纳" | "拒绝" | "已撤回",
    reason: string,
    after: string,
  ) {
    const time = now();
    edit((d) => {
      const record = d.reviews?.find((x) => x.id === batch.id);
      if (record)
        decide(
          d.aims?.find((x) => x.id === record.target.id),
          record,
          i,
          state,
          reason,
          time,
          after,
        );
    });
  }
  const invalid = selectedRefs.some(status);
  return (
    <section className="planner panel sourceReview">
      <div className="notebar">
        <h2>依据审阅</h2>
        <button className="link" onClick={() => go("overview")}>
          返回备课设计
        </button>
      </div>
      <p>
        先选一项目标，再选择原文。仅核对所选片段和该项目标的设计。可用本地规则检查，也可由模型进行跨材料语义审阅。
      </p>
      {a ? (
        <>
          <label>
            本次审阅目标
            <select
              value={a.id}
              onChange={(e) => {
                target(e.target.value);
                S([]);
              }}
            >
              {aims.map((x, i) => (
                <option key={x.id} value={x.id}>
                  {i + 1} · {x.goal}
                </option>
              ))}
            </select>
          </label>
          <details>
            <summary>核对当前教学设计</summary>
            {Object.entries(fields).map(([k, n]) => (
              <p key={k}>
                {n}　{a[k as keyof typeof fields] || "未填写"}
              </p>
            ))}
          </details>
        </>
      ) : (
        <button className="button" onClick={() => go("overview")}>
          先在备课设计中保存一项目标
        </button>
      )}
      <h3>选取原始依据</h3>
      <div className="toolrow filters">
        {sources.map((t, i) => (
          <button
            key={t}
            className={tab === i ? "chosen" : ""}
            onClick={() => {
              mode(i);
              search("");
              more(12);
              M("");
              V("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <input
            type="file"
            ref={picker}
            accept=".pdf,.pptx,.docx,.txt,.md"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void load(async () => f, f.name);
              e.target.value = "";
            }}
          />
          <div className="toolrow">
            <button
              className="button"
              disabled={busy}
              onClick={() => picker.current?.click()}
            >
              读取本机文件
            </button>
            {l.materials
              .filter(
                (m) => m.fileId && /\.(pdf|docx|pptx|txt|md)$/i.test(m.name),
              )
              .map((m) => (
                <button
                  key={m.id}
                  className="link"
                  disabled={busy}
                  onClick={() =>
                    load(() => readAttachment(m.fileId!), m.name, m.fileId)
                  }
                >
                  读取附件 · {m.name}
                </button>
              ))}
          </div>
          <small>
            PDF
            文字层、PPTX、DOCX、TXT、MD。读取在浏览器完成。只有确认摘录的文字和出处会随工作台记录保存，请注意版权与隐私。
          </small>
          {busy && <p>正在读取正文…</p>}
          {doc && (
            <p>
              {doc.name} · {doc.digest.slice(0, 12)}　{doc.note}
            </p>
          )}
        </>
      )}
      {((tab === 0 && doc) || tab === 3) && (
        <div className="toolrow">
          <label>
            材料角色
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              {["教材", "课标", "课件"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            版本或条目
            <input
              value={version}
              placeholder="年份、版次或课程代码"
              onChange={(e) => V(e.target.value)}
            />
          </label>
        </div>
      )}
      {tab === 3 ? (
        <>
          <label>
            来源名称
            <input value={name} onChange={(e) => N(e.target.value)} />
          </label>
          <label>
            原文位置
            <input
              value={location}
              onChange={(e) => L(e.target.value)}
              placeholder="页码、章节或条款"
            />
          </label>
          <label>
            原文摘录
            <textarea
              rows={4}
              maxLength={1800}
              value={quote}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <button
            className="button"
            onClick={() =>
              add({
                mode: "摘录",
                name,
                kind,
                quote,
                location,
                version,
                ref: "",
                digest: "",
                date: "",
                id: "",
              })
            }
          >
            保存手动摘录
          </button>
          <small>　由教师核实，未与文件比对。</small>
        </>
      ) : (
        (tab !== 0 || doc) && (
          <>
            <input
              aria-label="检索原始依据"
              placeholder="搜索正文、页码或对象名称"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                more(12);
              }}
            />
            <small>
              共 {choices.length}{" "}
              条。按与目标共有的字词排序，排序不表示相关性已确认。
            </small>
            <div className="reviewList">
              {choices.slice(0, limit).map(({ p, t }, i) => (
                <article key={i}>
                  <small>
                    {p.mode} · {p.name}　{p.location}　
                    {t.slice(0, 4).join(" / ")}
                  </small>
                  <p>{p.quote}</p>
                  <button className="link" onClick={() => add(p)}>
                    选用此段
                  </button>
                </article>
              ))}
              {choices.length > limit && (
                <button className="link" onClick={() => more(limit + 24)}>
                  继续显示
                </button>
              )}
            </div>
          </>
        )
      )}
      <h3>本课依据 · 本次选中 {selectedRefs.length} 条</h3>
      {!list.length && <p>从上方添加依据。未勾选的记录不参与本次审阅。</p>}
      {list.map((p) => (
        <div key={p.id} className="refLine">
          <input
            type="checkbox"
            aria-label={"选用 " + p.name + " " + p.location}
            checked={selected.includes(p.id)}
            onChange={(e) =>
              S(
                e.target.checked
                  ? [...selected, p.id]
                  : selected.filter((k) => k !== p.id),
              )
            }
          />
          <div>
            <Cite p={p} />
            {status(p) ? (
              <b>{status(p)}，请重新选取。</b>
            ) : (
              doc?.digest === p.digest && <small>文件指纹及原文已复核</small>
            )}
          </div>
          <button
            className="link"
            onClick={() => {
              if (confirm("从本课移除此摘录？既有审阅记录仍会保留引用。")) {
                edit((d) => {
                  d.passages = d.passages?.filter((x) => x.id !== p.id);
                });
                S(selected.filter((k) => k !== p.id));
              }
            }}
          >
            移除
          </button>
        </div>
      ))}
      <div className="toolrow">
        <button
          className="button primary"
          disabled={!a || invalid || !selectedRefs.length || busy}
          onClick={run}
        >
          仅用本地规则检查
        </button>
        <button className="link" onClick={() => S([])}>
          取消全选
        </button>
      </div>
      <SemanticPanel
        key={a?.id}
        a={a}
        refs={selectedRefs}
        disabled={invalid || busy}
        save={(b) => {
          if (JSON.stringify(b).length > 110000)
            throw Error("记录过长，请精简材料后再试。");
          commitBatch(b);
        }}
      />
      <p role="status">{msg}</p>
      <small>
        文件摘录保存的是选取时的版本。重新读取原件可核对指纹和文字。再次运行会生成新记录，旧决定仍可查阅。教师审阅记录包含原文和学情，请勿直接分发。
      </small>
      {batch && (
        <>
          <div className="notebar">
            <h2 id="reviewResults">审阅记录</h2>
            <button
              className="button"
              onClick={() =>
                download(
                  "教师审阅_" + batch.id.slice(0, 8) + ".md",
                  report(batch),
                )
              }
            >
              导出教师审阅记录
            </button>
          </div>
          <select
            aria-label="审阅历史"
            value={batch.id}
            onChange={(e) => view(e.target.value)}
          >
            {history.map((b) => (
              <option key={b.id} value={b.id}>
                {b.trace ? "模型" : "规则"} · {b.date} · {b.target.goal} ·{" "}
                {b.id.slice(0, 5)}
              </option>
            ))}
          </select>
          <p>
            <strong>{batch.target.goal}</strong>　共 {batch.items.length}{" "}
            项，待决定 {batch.items.filter((i) => i.status === "待决定").length}{" "}
            项
          </p>
          {batch.trace && (
            <div className="modelRecord">
              <strong>
                {batch.trace.provider} · {batch.trace.name} ·{" "}
                {batch.trace.version}
              </strong>
              <p>
                教师要求　{batch.trace.focus || "常规审阅"}　·　
                {batch.trace.context ? "包含受众与学情" : "未发送受众与学情"}
              </p>
              <p>模型概括（待核实）　{batch.trace.summary}</p>
              <small>
                逐字核对仅证明引文存在，不保证推论成立。剔除未通过核验的建议{" "}
                {batch.trace.discarded} 条。
              </small>
            </div>
          )}
          {stale(current, batch) && (
            <p className="attention">
              目标已移除或设计经过修改。为保护现稿，请按当前内容重新审阅。
            </p>
          )}
          {!batch.items.length && (
            <p>未触发新增建议，不代表设计正确或已达标。</p>
          )}
          {batch.items.map((item, i) => {
            const p = batch.refs.find((x) => x.id === item.source)!;
            const related = batch.refs.find((x) => x.id === item.related);
            const changed =
              (item.links?.some(
                (y) =>
                  !list.some((z) => z.id === y.source) ||
                  status(batch.refs.find((z) => z.id === y.source)!),
              )
                ? "引文来源变化，请重审"
                : "") ||
              (related &&
                (status(related) ||
                  (!list.some((x) => x.id === related.id)
                    ? "对照摘录已移除"
                    : ""))) ||
              status(p) ||
              (!list.some((x) => x.id === p.id) ? "摘录已移除" : "");
            return (
              <DecisionRow
                key={batch.id + "-" + i + "-" + item.status}
                item={item}
                refs={batch.refs}
                p={p}
                related={related}
                problem={
                  changed ||
                  (stale(current, batch) ||
                  current?.[item.field] !== item.before
                    ? "设计已变动"
                    : "")
                }
                canUndo={!!current && current[item.field] === item.after}
                apply={(s, n, t) => apply(i, s, n, t)}
              />
            );
          })}
          <button className="link" onClick={() => go("produce")}>
            在制作物料中核对采纳后的内容 →
          </button>
        </>
      )}
    </section>
  );
}
function DecisionRow({
  item: x,
  refs,
  p,
  related,
  problem,
  canUndo,
  apply,
}: {
  item: Decision;
  refs: Passage[];
  p: Passage;
  related?: Passage;
  problem: string;
  canUndo: boolean;
  apply: (s: "采纳" | "拒绝" | "已撤回", n: string, t: string) => void;
}) {
  const [text, T] = useState([x.before, x.proposal].filter(Boolean).join("\n")),
    [why, Y] = useState("");
  return (
    <article>
      <small>
        {x.rule}　·　{x.status}　{x.time}
      </small>
      <h3>{x.title}</h3>
      <p>{x.reason}</p>
      {x.links ? (
        <>
          {x.links.map((y) => {
            const source = refs.find((r) => r.id === y.source)!;
            return (
              <div key={y.source}>
                <blockquote>「{y.quote}」</blockquote>
                <Cite p={source} />
              </div>
            );
          })}
          <p>
            <strong>尚需核实</strong>　{x.caution}
          </p>
        </>
      ) : (
        <>
          <Cite p={p} />
          {related && <Cite p={related} />}
        </>
      )}
      <p>
        原稿 · {fields[x.field]}　{x.before || "空"}
      </p>
      {x.status === "待决定" ? (
        <>
          <label>
            采纳后全文 · {fields[x.field]}
            <textarea
              rows={4}
              value={text}
              onChange={(e) => T(e.target.value)}
            />
          </label>
          {["activity", "question", "assessment"].includes(x.field) && (
            <small>该字段会进入所选学生学习单，请核对可见内容。</small>
          )}
          <input
            aria-label="决定说明"
            placeholder="决定说明（选填）"
            value={why}
            onChange={(e) => Y(e.target.value)}
          />
          {problem && (
            <p className="attention">{problem}，请重新选取或审阅。</p>
          )}
          <div className="toolrow">
            <button
              className="button"
              disabled={!!problem || !text.trim() || text === x.before}
              onClick={() => {
                if (
                  confirm(
                    "确认写入「" +
                      fields[x.field] +
                      "」？不自动修改旧页面、任务或附件。",
                  )
                )
                  apply("采纳", why, text);
              }}
            >
              确认采纳
            </button>
            <button className="link" onClick={() => apply("拒绝", why, "")}>
              拒绝此条
            </button>
          </div>
        </>
      ) : (
        <>
          <p>建议补充　{x.proposal}</p>
          {x.after && <p>曾采纳全文　{x.after}</p>}
          {x.note && <p>决定说明　{x.note}</p>}
          {x.status === "采纳" &&
            (canUndo ? (
              <button
                className="link"
                onClick={() => {
                  if (confirm("恢复采纳之前的字段内容？"))
                    apply("已撤回", x.note, "");
                }}
              >
                撤回采纳
              </button>
            ) : (
              <small>现稿已变化，保留手工修改，不再直接撤回。</small>
            ))}
        </>
      )}
    </article>
  );
}
