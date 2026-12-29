import React, { useState, useRef } from "react";
import { Lesson, Material, uid, blankSlide } from "./model";
import { parseDeck, revise, saveBytes, Deck, Patches } from "./office";
import type { Env } from "./notebook";
import { enabled } from "./practice";
import { FileSearch, Download } from "lucide-react";
import { readAttachment } from "./read-attachment";
type Props = Env & {
  l: Lesson;
  edit: (fn: (l: Lesson) => void) => void;
  root: string;
};
export function SlideTools({ l, edit, download, root, w }: Props) {
  const [deck, set] = useState<Deck>(),
    [no, N] = useState(1),
    [q, Q] = useState(""),
    [patches, P] = useState<Patches>({}),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [unsafe, U] = useState(false),
    [aid, A] = useState(""),
    [ref, R] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const scope = root + "pptx:" + l.id + ":";
  const key = (d: Deck) => scope + d.digest;
  React.useEffect(() => {
    function guard(e: BeforeUnloadEvent) {
      if (unsafe) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [unsafe]);
  async function load(get: () => Promise<Blob>, name: string, material = "") {
    if (unsafe && !confirm("本页尚有未能暂存的修订。确定放弃并重新读取吗？"))
      return;
    B(true);
    M("");
    try {
      const blob = await get();
      if (blob.size > 50 * 1024 * 1024)
        throw Error("只支持 50 MB 以内的课件。");
      const d = await parseDeck(new Uint8Array(await blob.arrayBuffer()), name);
      let pending: Patches = {},
        note = "本机按文件内容识别底稿。";
      try {
        const s = localStorage.getItem(key(d));
        if (s) {
          const saved = JSON.parse(s).patches;
          if (
            !saved ||
            Array.isArray(saved) ||
            typeof saved !== "object" ||
            Object.values(saved).some(
              (x: any) =>
                typeof x?.base !== "string" || typeof x?.next !== "string",
            )
          )
            throw Error("暂存格式异常");
          pending = saved;
          note = "已按原文件指纹恢复待修订内容。";
        } else if (
          Object.keys(localStorage).some(
            (k) =>
              k.startsWith(scope) &&
              JSON.parse(localStorage.getItem(k)!).name === name,
          )
        )
          note = "同名文件已变化。旧稿修订仍保留，不会套用到这一版。";
      } catch {
        note = "无法读取暂存，请及时导出。";
      }
      set(d);
      P(pending);
      N(1);
      A("");
      R(material);
      Q("");
      M(note);
      U(false);
    } catch (e) {
      M("读取失败，当前底稿保持不变。" + String(e));
    } finally {
      B(false);
    }
  }
  function change(next: Patches) {
    if (!deck) return;
    P(next);
    try {
      if (Object.keys(next).length)
        localStorage.setItem(
          key(deck),
          JSON.stringify({ name: deck.name, patches: next }),
        );
      else localStorage.removeItem(key(deck));
      U(false);
      M(
        Object.keys(next).length
          ? "改动已在本机暂存。重新打开同一份原件可继续。"
          : "当前没有待修订项。",
      );
    } catch {
      U(true);
      M("暂存失败，请先导出修订副本。");
    }
  }
  const page = deck?.pages[no - 1];
  const chosen =
    deck?.pages.flatMap((p) =>
      p.runs.filter((r) => patches[r.id]).map((r) => ({ p, r })),
    ) || [];
  const query = q.trim().toLowerCase();
  const rows =
    deck?.pages.filter(
      (p) =>
        !query ||
        String(p.no) === query ||
        p.runs
          .map((r) => r.value)
          .join("")
          .toLowerCase()
          .includes(query) ||
        p.runs.some((r) => r.obj.toLowerCase().includes(query)),
    ) || [];
  const linked = deck && page ? deck.digest + "#" + page.path : "";
  const existing =
    linked && l.slides.find((x) => l.pageSources?.[x.id] === linked);
  const rules = enabled(w, l).filter(
    (r) => r.channel === "审阅检查" || r.channel === "课堂提问",
  );
  return (
    <section className="panel planner">
      <div className="notebar">
        <h2>
          <FileSearch size={19} /> 课件核对与局部修订
        </h2>
        <button
          className="button primary"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          从本机读取 PPTX
        </button>
        <input
          type="file"
          ref={file}
          hidden
          accept=".pptx"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(async () => f, f.name);
            e.target.value = "";
          }}
        />
      </div>
      <p className="fine">
        在浏览器中读取页面顺序和文本。只改选定文字，原文件不动。修订暂存于此浏览器，同一底稿可恢复。
      </p>
      <div className="toolrow">
        {l.materials
          .filter((m) => m.fileId && /\.pptx$/i.test(m.name))
          .map((m) => (
            <button
              key={m.id}
              className="button"
              disabled={busy}
              onClick={() =>
                load(() => readAttachment(m.fileId!), m.name, m.id)
              }
            >
              读取 {m.name} · {m.fileId!.slice(-6)}
            </button>
          ))}
      </div>
      {busy && <p>正在解析演示文稿…</p>}
      {msg && (
        <p className="attention" role="status">
          {msg}
        </p>
      )}
      {deck && page && (
        <>
          <h3>
            {deck.name} · {deck.pages.length} 页　
            <small>底稿 {deck.digest.slice(0, 12)}</small>
          </h3>
          <div className="toolrow">
            <input
              aria-label="检索课件"
              value={q}
              onChange={(e) => Q(e.target.value)}
              placeholder="页码、文本或对象名"
            />
            <select
              aria-label="匹配页面"
              value={rows.some((p) => p.no === no) ? no : ""}
              onChange={(e) => N(Number(e.target.value))}
            >
              <option value="" disabled>
                {rows.length} 页匹配，选择定位
              </option>
              {rows.map((p) => (
                <option key={p.no} value={p.no}>
                  第 {p.no} 页 ·{" "}
                  {p.runs[0]?.value.slice(0, 35) || "无可编辑文字"}
                </option>
              ))}
            </select>
            <button
              className="link"
              disabled={no <= 1}
              onClick={() => N(no - 1)}
            >
              上一页
            </button>
            <button
              className="link"
              disabled={no >= deck.pages.length}
              onClick={() => N(no + 1)}
            >
              下一页
            </button>
          </div>
          <div className="reading">
            <strong>
              第 {no} 页　{page.hidden ? "隐藏页 · " : ""}
              {page.images} 个图片对象 · {page.runs.length} 段可编辑文字
              {page.notes ? " · 含备注页，未读取内容" : ""}
            </strong>
            <p className="fine">
              标注为同一对象的不同文本段可能使用不同格式。
              {page.runs.some((x) => /[?？]/.test(x.value))
                ? "检测到问句，请检查答案是否过早出现。"
                : ""}
              {page.runs.some((x) => x.value.length > 85)
                ? "有较长的文字，请核对投影可读性。"
                : ""}
            </p>
            {rules.map((r) => (
              <p key={r.id}>
                {r.title} · {r.action}
                {r.when ? "（" + r.when + "）" : ""}
              </p>
            ))}
            {page.runs.map((r) => (
              <article
                className={patches[r.id] ? "patch changed" : "patch"}
                key={r.id}
              >
                <label>
                  <small>{r.obj}</small>
                  <input
                    aria-label={r.obj}
                    value={patches[r.id]?.next ?? r.value}
                    onChange={(e) => {
                      const next = { ...patches };
                      if (e.target.value === r.value) delete next[r.id];
                      else next[r.id] = { base: r.value, next: e.target.value };
                      change(next);
                    }}
                  />
                </label>
                {patches[r.id] && (
                  <div>
                    原文　{r.value}　
                    <button
                      className="link"
                      onClick={() => {
                        const next = { ...patches };
                        delete next[r.id];
                        change(next);
                      }}
                    >
                      撤回此处
                    </button>
                  </div>
                )}
              </article>
            ))}
            {!page.runs.length && (
              <p>
                没有可安全定位的普通文本，图片、公式和图表请在原软件中处理。
              </p>
            )}
          </div>
          <div className="toolrow">
            <select
              aria-label="关联教学目标"
              value={aid}
              onChange={(e) => A(e.target.value)}
            >
              <option value="">不关联目标</option>
              {l.aims?.map((a, i) => (
                <option value={a.id} key={a.id}>
                  目标 {i + 1} · {a.goal.slice(0, 24)}
                </option>
              ))}
            </select>
            <button
              className="button"
              disabled={!page.runs.length || (!!existing && !aid)}
              onClick={() => {
                const a = l.aims?.find((x) => x.id === aid);
                const values = page.runs.map((r) => r.value);
                const s = blankSlide(
                  "新授",
                  values[0]?.slice(0, 80) || "课件页 " + no,
                );
                s.knowledge = values.join("\n");
                s.source =
                  deck.name +
                  " · 第 " +
                  no +
                  " 页 · " +
                  deck.digest.slice(0, 12);
                s.exam = a?.standard || "";
                s.task = a?.activity || "";
                s.interaction = a?.question || "";
                edit((d) => {
                  const id = existing ? existing.id : s.id;
                  if (!existing) {
                    d.slides.push(s);
                    (d.pageSources ??= {})[id] = linked;
                  }
                  const aim = d.aims?.find((x) => x.id === aid);
                  if (aim) {
                    aim.pageIds = [...new Set([...(aim.pageIds || []), id])];
                    if (ref && !aim.material && !aim.position) {
                      aim.material = ref;
                      aim.position = "第 " + no + " 页";
                    }
                  }
                });
                M("已关联原页，手改内容未覆盖。可在逐页审阅中继续。");
              }}
            >
              {existing ? "已导入 · 关联目标" : "将原页加入逐页审阅"}
            </button>
          </div>
          <h3>待修订 {chosen.length} 处</h3>
          {chosen.length > 0 && (
            <>
              <details open>
                <summary>修改对照</summary>
                {chosen.map(({ p, r }) => (
                  <p key={r.id}>
                    <button className="link" onClick={() => N(p.no)}>
                      第 {p.no} 页 · {r.obj}
                    </button>
                    　<del>{r.value}</del> → <ins>{patches[r.id].next}</ins>
                  </p>
                ))}
              </details>
              <div className="toolrow">
                <button
                  className="button primary"
                  onClick={() => {
                    try {
                      saveBytes(
                        deck.name.replace(/\.pptx$/i, "") + "_修订副本.pptx",
                        revise(deck, patches),
                      );
                      M(
                        "已生成副本。请在 PowerPoint 中核对字体、换行、动画与讲者备注。",
                      );
                    } catch (e) {
                      M(String(e));
                    }
                  }}
                >
                  导出修订副本
                </button>
                <button
                  className="button"
                  onClick={() =>
                    download(
                      deck.name + "_差异.md",
                      [
                        deck.name,
                        deck.digest,
                        ...chosen.map(
                          ({ p, r }) =>
                            "第 " +
                            p.no +
                            " 页 · " +
                            r.obj +
                            "\n原文　" +
                            r.value +
                            "\n改为　" +
                            patches[r.id].next,
                        ),
                      ].join("\n\n"),
                    )
                  }
                >
                  下载差异单
                </button>
                <button
                  className="link"
                  onClick={() => {
                    if (confirm("清除这份底稿的所有待修订项？")) change({});
                  }}
                >
                  全部撤回
                </button>
              </div>
            </>
          )}
          <p className="fine">
            仅支持未加密、无宏、无签名的标准 PPTX
            普通文字段。副本会保留原备注及隐藏内容，发给学生前另行核查。修改不回写原件或已导入的页面记录。
          </p>
        </>
      )}
    </section>
  );
}
