import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  defaults,
  address,
  packet,
  request,
  reviewJob,
  resolveResult,
  obj,
} from "./inference";
import type { Connection, Job } from "./inference";
import type { Aim } from "./practice";
import type { Passage, Batch } from "./evidence";
import { uid } from "./model";
import { Settings2 } from "lucide-react";
const listeners = new Set<() => void>();
let current = defaults;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function useModel() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => defaults,
  );
}
function switchTo(c: Connection) {
  current = c;
  listeners.forEach((fn) => fn());
}
function issue(e: unknown) {
  return e instanceof Error ? e.message : "无法完成请求。";
}
export function ModelSettings({ nav = false }: { nav?: boolean }) {
  const model = useModel();
  const [draft, D] = useState(defaults),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const [origin, O] = useState("");
  const frame = useRef<HTMLDialogElement>(null),
    abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  function change(v: Partial<Connection>) {
    D({ ...draft, ...v });
    M("");
  }
  async function test() {
    let timer;
    try {
      const dest = address(draft);
      if (
        !confirm(
          "将向 " +
            dest.url +
            " 发送一条 JSON 测试。不包含教学材料。" +
            (draft.key ? "会向此地址发送所填密钥。" : ""),
        )
      )
        return;
      const ac = (abort.current = new AbortController());
      timer = setTimeout(() => ac.abort(), 90000);
      B(true);
      M("正在尝试连接…");
      const r = await request(
        draft,
        {
          kind: "test",
          data: { message: "仅回复 ok=true" },
          system: "连接测试。",
          schema: obj({ ok: { type: "boolean" } }),
        },
        ac.signal,
      );
      M(
        r?.ok === true
          ? "连接成功，模型已返回有效 JSON。"
          : "已连接，但未返回预期的 JSON。请核对模型。",
      );
    } catch (e) {
      M(issue(e));
    } finally {
      clearTimeout(timer);
      B(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={nav ? "nav-item" : "link"}
        onClick={() => {
          D(model);
          O(location.origin);
          M("");
          frame.current?.showModal();
        }}
      >
        <Settings2 size={nav ? 19 : 15} /> 模型设置
      </button>
      <dialog
        ref={frame}
        className="modelSettings"
        aria-label="模型设置"
        onClose={() => {
          abort.current?.abort();
          D(defaults);
          M("");
        }}
      >
        <div className="sourceReview">
          <div className="notebar">
            <h2>模型设置</h2>
            <button className="link" onClick={() => frame.current?.close()}>
              关闭
            </button>
          </div>
          <p>
            默认使用你的电脑。密钥仅留在当前标签页内存中，刷新后清除。工作台不会在两个服务间自动切换。
          </p>
          <fieldset disabled={busy}>
            <label>
              服务方式
              <select
                value={draft.type}
                onChange={(e) => {
                  D(
                    e.target.value === "ollama"
                      ? defaults
                      : {
                          type: "compatible",
                          url: "",
                          model: "",
                          key: "",
                          structured: false,
                        },
                  );
                  M("");
                }}
              >
                <option value="ollama">本机 Ollama</option>
                <option value="compatible">
                  自定义 API · Chat Completions 兼容
                </option>
              </select>
            </label>
            {draft.type === "ollama" ? (
              <details open>
                <summary>准备本机模型</summary>
                <p>
                  在使用浏览器的电脑上运行
                  Ollama，安装模型后测试连接。请使用已下载的本机模型。较复杂的比较建议选用设备能承载的较大模型。
                </p>
                <code>ollama pull qwen3:4b</code>
                <p>
                  如果在线站点访问本机受限，可改用本地版，或仅为当前可信站点设置
                  Ollama 的允许来源并重启服务。
                </p>
                <code>OLLAMA_ORIGINS={origin}</code>
              </details>
            ) : (
              <p>
                需支持浏览器跨域请求。填写完整的 HTTPS 接口地址，本机也可使用
                HTTP。请只使用自己信任的服务及可撤销的限额密钥。服务方可能计费并留存输入。不要在共享设备输入长期密钥。
              </p>
            )}
            <label>
              完整请求地址
              <input
                type="url"
                autoComplete="off"
                placeholder="https://服务域名/v1/chat/completions"
                value={draft.url}
                onChange={(e) =>
                  change({ url: e.target.value.trim(), key: "" })
                }
              />
            </label>
            <label>
              模型名称
              <input
                autoComplete="off"
                value={draft.model}
                onChange={(e) => change({ model: e.target.value.trim() })}
              />
            </label>
            {draft.type === "compatible" && (
              <label>
                API 密钥（本机无鉴权可留空）
                <input
                  type="password"
                  autoComplete="new-password"
                  value={draft.key}
                  onChange={(e) => change({ key: e.target.value.trim() })}
                />
              </label>
            )}
            <label>
              <input
                type="checkbox"
                checked={draft.structured}
                onChange={(e) => change({ structured: e.target.checked })}
              />{" "}
              {draft.type === "ollama"
                ? "使用 JSON Schema 约束输出"
                : "请求 JSON 对象模式（服务需支持）"}
            </label>
            <div className="toolrow">
              <button className="button" onClick={test}>
                测试连接
              </button>
              <button
                className="button primary"
                onClick={() => {
                  try {
                    address(draft);
                    switchTo({ ...draft });
                    frame.current?.close();
                  } catch (e) {
                    M(issue(e));
                  }
                }}
              >
                本次使用
              </button>
            </div>
          </fieldset>
          <p role="status">{msg}</p>
          <button
            className="link"
            onClick={() => {
              abort.current?.abort();
              switchTo({ ...defaults });
              frame.current?.close();
            }}
          >
            清除配置并恢复本机默认值
          </button>
        </div>
      </dialog>
    </>
  );
}
export function AskModel({
  prepare,
  accept,
  button,
  disabled = false,
}: {
  prepare: () => Job;
  accept: (result: any, model: Connection) => void;
  button: string;
  disabled?: boolean;
}) {
  const model = useModel();
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [preview, P] = useState<{ config: Connection; body: string } | null>(null);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => () => ac.current?.abort(), []);
  useEffect(() => {
    P(null);
    M("");
    ac.current?.abort();
  }, [model]);
  let body = "",
    err = "";
  try {
    if (!disabled) body = JSON.stringify(packet(model, prepare()), null, 2);
  } catch (e) {
    err = issue(e);
  }
  const ready =
    !!preview && preview.config === model && !!body && preview.body === body;
  const latest = useRef(body);
  latest.current = body;
  async function run() {
    if (!ready || (ac.current && !ac.current.signal.aborted)) return;
    const controller = (ac.current = new AbortController());
    const timer = setTimeout(() => controller.abort(), 240000);
    B(true);
    M("正在等待模型，较长材料可能需要几分钟。");
    try {
      const result = await request(model, prepare(), controller.signal);
      if (
        current !== model ||
        latest.current !== body ||
        controller.signal.aborted
      )
        throw Error("材料或配置已变化，已放弃旧结果。");
      accept(result, model);
      M("已收到并核对格式，请在下方审阅。");
      P(null);
    } catch (e) {
      M(issue(e));
    } finally {
      clearTimeout(timer);
      B(false);
      ac.current = null;
    }
  }
  return (
    <div className="modelPrompt">
      <div className="notebar">
        <strong>
          {model.type === "ollama" ? "本机 Ollama" : "自定义 API"} ·{" "}
          {model.model}
        </strong>
        <ModelSettings />
      </div>
      <div className="toolrow">
        <button
          disabled={disabled || busy}
          className="button"
          onClick={() => {
            M(err);
            P(body ? { config: model, body } : null);
          }}
        >
          预览将发送的内容
        </button>
        {busy && (
          <button className="link" onClick={() => ac.current?.abort()}>
            取消本次请求
          </button>
        )}
      </div>
      {ready && (
        <>
          <p>
            发送至 <b>{model.url}</b>。
            {model.type === "compatible"
              ? "材料将交给所选服务处理，请确认授权、去除隐私。"
              : "请确认服务运行在本机，使用本地权重。"}
            {model.key ? "密钥仅在请求头中发送。" : ""}
          </p>
          <details>
            <summary>完整请求 · {body.length} 字符</summary>
            <pre>{body}</pre>
          </details>
          <button disabled={busy} className="button primary" onClick={run}>
            {button}
          </button>
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              P(null);
              M("");
            }}
          >
            放弃发送
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
export function SemanticPanel({
  a,
  refs,
  disabled,
  save,
}: {
  a?: Aim;
  refs: Passage[];
  disabled: boolean;
  save: (b: Batch) => void;
}) {
  const [focus, F] = useState(""),
    [context, C] = useState(false);
  return (
    <div className="semanticPanel">
      <h3>跨材料语义审阅</h3>
      <p>
        选择 2–16
        段不同原文，最好来自不同材料。模型会看到目标、教学活动、问题、评价、课程依据和所选文字。文件名、课堂观察、其他笔记不会自动发送。
      </p>
      <label>
        希望重点核对什么（选填）
        <textarea
          rows={2}
          value={focus}
          maxLength={700}
          onChange={(e) => F(e.target.value)}
          placeholder="两处说法的差别是条件不同，还是解释相互矛盾？学生的任务能否区分这两种解释？"
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={context}
          onChange={(e) => C(e.target.checked)}
        />{" "}
        加入受众与先备情况，发送前请匿名化
      </label>
      <AskModel
        button="确认发送并分析"
        disabled={disabled || !a || refs.length < 2}
        prepare={() => reviewJob(a!, refs, focus, context)}
        accept={(r, m) =>
          save(
            resolveResult(
              r,
              a!,
              refs,
              {
                name: m.model,
                provider:
                  m.type === "ollama" ? "本机 Ollama" : address(m).origin,
                focus,
                context,
              },
              uid(),
              new Date().toLocaleString("zh-CN", { hour12: false }),
            ),
          )
        }
      />
    </div>
  );
}
