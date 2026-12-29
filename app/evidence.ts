import type { Aim } from "./practice";
import type { Lesson } from "./model";
export const kinds = ["教材", "课标", "课件", "经验", "原则"] as const;
export type Kind = (typeof kinds)[number];
export type Passage = {
  id: string;
  kind: Kind;
  name: string;
  location: string;
  quote: string;
  digest: string;
  ref: string;
  date: string;
  version: string;
  mode: "文件" | "摘录" | "笔记本" | "课时" | "已启用";
};
export const fields = {
  standard: "课程依据",
  activity: "学习活动",
  question: "引导问题",
  assessment: "独立检验",
  criteria: "判断依据",
};
export type Field = keyof typeof fields;
export type Finding = {
  source: string;
  related?: string;
  field: Field;
  title: string;
  reason: string;
  rule: string;
  proposal: string;
  before: string;
};
export type Decision = Finding & {
  links?: import("./inference").Link[];
  caution?: string;
  status: "待决定" | "采纳" | "拒绝" | "已撤回";
  note: string;
  time: string;
  after: string;
};
export type Batch = {
  trace?: import("./inference").Trace;
  id: string;
  target: Aim;
  date: string;
  refs: Passage[];
  items: Decision[];
};
export type Dossier = { passages?: Passage[]; reviews?: Batch[] };
export const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
function tokens(text: string) {
  const words = normalize(text).match(/[\u3400-\u9fff]+|[a-z0-9]+/g) || [];
  return new Set(
    words
      .flatMap((w) =>
        /^[a-z0-9]/.test(w)
          ? w.length > 2
            ? [w]
            : []
          : Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)),
      )
      .filter(
        (w) =>
          ![
            "的",
            "学生",
            "分析",
            "能够",
            "通过",
            "理解",
            "掌握",
            "如何",
            "解释",
            "说明",
            "比较",
            "根据",
            "the",
            "and",
            "can",
            "for",
            "are",
          ].includes(w),
      ),
  );
}
export function common(q: string, p: string) {
  const a = tokens(q),
    b = tokens(p);
  return [...a].filter((k) => b.has(k));
}
const skills = [
  {
    name: "比较与区分",
    re: /比较|区别|区分|对比|异同|\b(compare|contrast|distinguish)\b/i,
    task: "选取共同维度，对两个对象分别列出证据，再说明哪些差异足以支持区分。",
  },
  {
    name: "论证与评价",
    re: /论证|评价|评估|辩护|证据支持|\b(justify|evaluate|argue|assess)\b/i,
    task: "提出判断，选用两条相关证据说明理由，再给出一项限制或可能推翻判断的反例。",
  },
  {
    name: "解释与推理",
    re: /解释|推理|推断|因果|机制|为什么|\b(explain|infer|reasoning)\b/i,
    task: "指出观察到的现象，解释中间环节，并用一条具体证据说明因果判断为何成立。",
  },
  {
    name: "预测与迁移",
    re: /预测|推测|迁移|应用|\b(predict|apply)\b/i,
    task: "只改变一个条件，独立预测结果，指出预测成立的前提，并说明如何检验。",
  },
  {
    name: "解读数据",
    re: /分析|读图|解读|数据处理|\b(analy[sz]e|interpret)\b/i,
    task: "先标出变量与单位，引用两个读数描述趋势，再区分数据支持的结论与尚未验证的解释。",
  },
  {
    name: "设计探究",
    re: /设计实验|设计探究|设计研究|\bdesign\b/i,
    task: "提出可检验的问题，说明自变量、测量方式和对照，指出怎样的结果会改变原判断。",
  },
];
const short = (s: string) => (s.length > 85 ? s.slice(0, 84) + "…" : s);
export function analyse(a: Aim, refs: Passage[]): Finding[] {
  const out: Finding[] = [];
  const focus = a.goal.replace(/[。；]+$/, "");
  const total = [a.goal, a.activity, a.question, a.assessment].join(" ");
  for (const p of refs) {
    const q = p.quote;
    const terms = common(total, q);
    const match = terms.length
      ? "两处文字共有「" + terms.slice(0, 4).join("、") + "」。"
      : "没有检出共同的关键词。请先确认这段材料适用于本目标。";
    const add = (
      field: Field,
      title: string,
      reason: string,
      rule: string,
      proposal: string,
    ) =>
      out.push({
        source: p.id,
        field,
        before: a[field],
        title,
        reason,
        rule,
        proposal,
      });
    if (p.kind === "课标") {
      const verbs = skills.filter((s) => s.re.test(q));
      const missing = verbs.filter((s) => !s.re.test(a.assessment));
      const action = missing[0] || verbs[0];
      if (missing.length) {
        const gap = missing.map((s) => s.name).join("、");
        add(
          "assessment",
          "核对检验中的能力要求",
          match +
            " 所选条目含「" +
            gap +
            "」的要求，" +
            (a.assessment
              ? "当前检验未出现对应动作词。近义表达或隐含要求需人工判断。"
              : "本目标尚无独立检验。") +
            " 活动中" +
            (action.re.test(a.activity)
              ? "已有相关动作，建议撤去帮助后再检验。"
              : "也未检出「" + action.name + "」的明确表述。"),
          "目标、活动与评价对齐 · Biggs 1996",
          "围绕「" + focus + "」，在新的情境中独立完成以下任务。" + action.task,
        );
      } else if (!a.standard.includes(q)) {
        add(
          "standard",
          "把课程要求定位到所选条目",
          match +
            (verbs.length
              ? " 检验中已找到相应动作词，仍需审查要求的深度。"
              : " 未识别出可比较的表现动词，保留条目供人工核查。"),
          "课程依据留档",
          p.name + " " + p.version + " · " + p.location + "\n" + q,
        );
      }
      if (action && !action.re.test(a.activity))
        add(
          "activity",
          "为评价要求安排先行练习",
          "课标出现「" +
            action.name +
            "」的线索，当前活动未检出相应动作词。先让学生尝试，困难时只提示第一步。",
          "目标、活动与评价对齐 · Biggs 1996",
          "围绕「" + focus + "」，先独立尝试，再与同伴核对。" + action.task,
        );
    } else if (p.kind === "教材") {
      const boundary = q.match(
        /只有|如果|条件下|前提|通常|一般|主要|可能|不一定|有时|仅在|一定范围|在.{1,10}时|\b(if|only|usually|may|under|unless)\b/i,
      )?.[0];
      const strong = total.match(
        /一定会|必然|所有|总是|都能|任何|全部|\b(always|all|never)\b/i,
      )?.[0];
      if (boundary) {
        const deck = refs.find(
          (other) =>
            other.kind === "课件" &&
            common(q, other.quote).length > 0 &&
            !normalize(other.quote).includes(normalize(boundary)),
        );
        if (deck) {
          const terms = common(q, deck.quote);
          const prompt =
            "课件与教材都涉及「" +
            terms.slice(0, 3).join("、") +
            "」。请指出原文中「" +
            boundary +
            "」的适用范围，补充一项能检验这一限制的观察。";
          out.push({
            source: p.id,
            related: deck.id,
            title: "对照课件与教材中的限定语",
            rule: "跨材料字词核对",
            reason:
              "教材中的「" +
              boundary +
              "」未在这一课件片段中逐字出现。请检查前后页、图注或同义说法，再决定是否补充。",
            field: "activity",
            before: a.activity,
            proposal: prompt,
          });
        }
        add(
          "question",
          strong ? "检查结论是否扩大了范围" : "检验条件与适用范围",
          match +
            " 教材中有「" +
            boundary +
            "」" +
            (strong
              ? "，设计中有「" +
                strong +
                "」。请确认是否指同一对象和条件，不能据此断言矛盾。"
              : "，请核对问题是否保留了这一限定。"),
          "原文限定语核对",
          "阅读指定材料，找出「" +
            boundary +
            "」所限定的条件。改变其中一个条件，关于「" +
            focus +
            "」的原判断还能否成立？请指出依据。",
        );
      } else
        add(
          "activity",
          "让学生从原文重建理由",
          match + " 请核实材料能支持哪一部分判断，区分原文陈述与课堂推论。",
          "证据与解释",
          "围绕「" +
            focus +
            "」，在指定材料中标出直接陈述和你的推论，说明两者之间还需要什么证据。",
        );
    } else if (p.kind === "课件") {
      const ask = q.search(/[?？]|为什么|如何|怎样/),
        answer = q.search(
          /答案|所以|因此|结论|正确选项|\b(answer|therefore|conclusion)\b/i,
        );
      add(
        "activity",
        answer >= 0
          ? "检查结论的揭示时机"
          : ask < 0
            ? "在展示内容前安排判断"
            : "区分课堂提问与独立检验",
        match +
          (answer >= 0
            ? " 原页出现结论词" +
              (ask >= 0 ? "和提问" : "") +
              "。文本顺序不能反映放映动画，请手动检查。"
            : ask < 0
              ? " 所选文字未检出明确问句。请核实口头提问或图片信息。"
              : " 所选文字含问题。复述原页答案不能单独证明迁移。"),
        "先作答、再反馈 · Black 与 Wiliam 2009",
        "先不显示结论。请针对「" +
          focus +
          "」写下预测和依据，再查看材料，指出哪条信息使你保留或修正判断。",
      );
    } else {
      const hint = /提示|引导|支架|帮助|示范|最近发展区|撤去|独立|同伴/.test(q);
      const compare = /比较|对比|混淆|区分/.test(q);
      const observe = /观察|判断|证据|反例|倾听|异议/.test(q);
      add(
        "criteria",
        hint
          ? "区分有帮助与独立完成"
          : compare
            ? "核对比较的依据"
            : observe
              ? "把观察与解释分开记录"
              : "核实这条做法的适用条件",
        (p.kind === "经验"
          ? "这条经验只在原情境中有观察依据。"
          : "这项原则需要在本课中落实。") +
          (a.prior
            ? " 请对照学情「" + short(a.prior) + "」。"
            : " 尚未记录本班学情。") +
          (hint
            ? "检查是否把提示后的复述当成独立表现。"
            : compare
              ? "检查学生能否选择一致的比较维度。"
              : observe
                ? "检查学生有无机会因新证据修正判断。"
                : "未识别到具体行为线索，需由教师解释其适用性。"),
        "教师选定的" + p.kind + " · 情境复核",
        hint
          ? "分别记录学生独立尝试、获得何种提示及撤去提示后的表现。换一个情境再判断。"
          : compare
            ? "要求学生指出共同维度、支持区分的事实，以及一个容易混淆的反例。"
            : observe
              ? "记录学生最初的判断、使用的证据及修正理由，允许有依据的不同解释。"
              : "在检验「" +
                focus +
                "」时，记录这项做法的适用前提、观察到的变化及不支持原判断的反例。",
      );
    }
  }
  return out.filter((x) => !x.before.includes(x.proposal));
}
export function stale(a: Aim | undefined, b: Batch) {
  if (!a || a.id !== b.target.id) return true;
  const expected = { ...b.target };
  for (const d of b.items) if (d.status === "采纳") expected[d.field] = d.after;
  return (
    (
      [
        "goal",
        "prior",
        "group",
        "material",
        "position",
        "slide",
        "evidence",
        ...Object.keys(fields),
      ] as (keyof Aim)[]
    ).some((k) => expected[k] !== a[k]) ||
    JSON.stringify(a.pageIds) !== JSON.stringify(expected.pageIds)
  );
}
export function decide(
  a: Aim | undefined,
  b: Batch,
  i: number,
  state: "采纳" | "拒绝" | "已撤回",
  reason: string,
  time: string,
  after = "",
) {
  const item = b.items[i];
  if (!item) return false;
  if (state === "已撤回") {
    if (
      !a ||
      a.id !== b.target.id ||
      item.status !== "采纳" ||
      a[item.field] !== item.after
    )
      return false;
    a[item.field] = item.before;
  } else {
    if (item.status !== "待决定") return false;
    if (state === "采纳") {
      if (
        !a ||
        stale(a, b) ||
        a[item.field] !== item.before ||
        !after.trim() ||
        after === item.before
      )
        return false;
      a[item.field] = after;
      item.after = after;
    }
  }
  item.note =
    state === "已撤回"
      ? [reason, "原采纳时间　" + item.time].filter(Boolean).join("\n")
      : reason;
  item.status = state;
  item.time = time;
  return true;
}
export function report(b: Batch) {
  return [
    "# 教学设计审阅 · 教师自用",
    b.date,
    ...(b.trace
      ? [
          "语义审阅 · " +
            b.trace.provider +
            " / " +
            b.trace.name +
            " / " +
            b.trace.version,
          "教师要求　" + (b.trace.focus || "常规审阅"),
          "发送受众与学情　" + (b.trace.context ? "是" : "否"),
          "模型概括（待教师核实）　" + b.trace.summary,
          "未通过核验　" + b.trace.discarded,
        ]
      : ["本地规则检查"]),
    "目标　" + b.target.goal,
    "受众　" + (b.target.group || "未填写"),
    "先备情况　" + (b.target.prior || "未填写"),
    ...Object.entries(fields).map(
      ([k, title]) => title + "　" + (b.target[k as Field] || "未填写"),
    ),
    ...b.items.map((x) =>
      [
        "## " + x.status + " · " + x.title,
        x.links
          ? x.links
              .map(
                (y) =>
                  "引用 [" +
                  (b.refs.findIndex((p) => p.id === y.source) + 1) +
                  "] · 原文起点 " +
                  (y.start + 1) +
                  "　" +
                  y.quote,
              )
              .join("\n\n") +
            "　" +
            x.rule
          : "引用 [" +
            (b.refs.findIndex((p) => p.id === x.source) + 1) +
            "]" +
            (x.related
              ? " [" + (b.refs.findIndex((p) => p.id === x.related) + 1) + "]"
              : "") +
            "　" +
            x.rule,
        x.reason,
        x.caution && "尚需核实　" + x.caution,
        "原稿　" + (x.before || "空"),
        "拟议补充　" + x.proposal,
        x.after && "曾采纳全文　" + x.after,
        x.note && "决定说明　" + x.note,
        x.time,
      ]
        .filter(Boolean)
        .join("\n\n"),
    ),
    "## 本次使用的来源",
    ...b.refs.map(
      (p, i) =>
        "[" +
        (i + 1) +
        "] " +
        [p.kind, p.name, p.version, p.location, p.mode, p.date, p.digest]
          .filter(Boolean)
          .join(" · ") +
        "\n\n" +
        p.quote,
    ),
  ].join("\n\n");
}
export function validateReview(l: Dossier) {
  const bad = () => {
    throw Error("审阅来源或决定记录不完整，导入已中止。");
  };
  const valid = (x: any, keys: string[]) =>
    x && keys.every((k) => typeof x[k] === "string");
  function refs(ps: Passage[]) {
    if (
      !Array.isArray(ps) ||
      new Set(ps.map((x) => x.id)).size !== ps.length ||
      ps.some(
        (p) =>
          !valid(p, [
            "id",
            "name",
            "quote",
            "location",
            "mode",
            "version",
            "digest",
            "date",
            "ref",
          ]) ||
          !p.id ||
          !p.quote.trim() ||
          !kinds.includes(p.kind) ||
          !["文件", "笔记本", "摘录", "课时", "已启用"].includes(p.mode),
      )
    )
      bad();
  }
  if (l.passages !== undefined) refs(l.passages);
  if (l.reviews === undefined) return;
  if (!Array.isArray(l.reviews)) bad();
  for (const b of l.reviews) {
    if (
      !valid(b, ["id", "date"]) ||
      !valid(b.target, [
        "goal",
        "id",
        "prior",
        "group",
        ...Object.keys(fields),
      ]) ||
      !Array.isArray(b.items)
    )
      bad();
    refs(b.refs);
    for (const i of b.items)
      if (
        !valid(i, [
          "source",
          "field",
          "title",
          "rule",
          "reason",
          "before",
          "proposal",
          "note",
          "time",
          "after",
        ]) ||
        !Object.hasOwn(fields, i.field) ||
        !b.refs.some((p) => p.id === i.source) ||
        (i.related !== undefined && !b.refs.some((p) => p.id === i.related)) ||
        !["待决定", "拒绝", "采纳", "已撤回"].includes(i.status)
      )
        bad();
  }
}
