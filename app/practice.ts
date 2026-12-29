import type { Workspace, Lesson } from "./model";
export type TextVersion = {
  title: string;
  body: string;
  tags: string;
  source: string;
  time: string;
};
export type JournalMeta = {
  tags?: string;
  star?: boolean;
  trash?: boolean;
  history?: TextVersion[];
  updated?: string;
  from?: string;
};
export type Page = TextVersion &
  JournalMeta & { id: string; kind: "笔记" | "经验" | "原则"; origin?: string };
export type Aim = {
  id: string;
  goal: string;
  group: string;
  prior: string;
  standard: string;
  activity: string;
  question: string;
  assessment: string;
  criteria: string;
  material: string;
  position: string;
  slide: string;
  evidence: string;
  task?: string;
  pageIds?: string[];
};
export const channels = [
  "备课任务",
  "教师讲稿",
  "学生学习单",
  "审阅检查",
  "课堂提问",
] as const;
export type Rule = {
  id: string;
  ref: string;
  title: string;
  source: string;
  target: string;
  channel: string;
  action: string;
  when: string;
  created: string;
  disabled?: boolean;
};
export type Book = { journal?: Page[]; rules?: Rule[] };
export type PlanExtras = {
  aims?: Aim[];
  muted?: string[];
  accepted?: Record<string, string>;
  frozen?: Rule[];
  pageSources?: Record<string, string>;
};
export function pages(w: Workspace): Page[] {
  return [
    ...(w.journal || []),
    ...w.experiences.map((e) => ({
      ...e,
      id: "e:" + e.id,
      kind: "经验" as const,
      source: e.lesson,
      body: e.detail,
      tags: e.tags || "",
      time: e.updated || e.date,
    })),
    ...w.chapters.flatMap((c) =>
      c.lessons.flatMap((l) =>
        (l.notes || []).map((n) => ({
          ...n,
          kind: "笔记" as const,
          id: "n:" + l.id + ":" + n.id,
          origin: l.id,
          title: n.title || n.body.split("\n")[0].slice(0, 38),
          time: n.updated || n.time,
          source: [l.title, n.topic].filter(Boolean).join(" · "),
          tags: n.tags || "",
        })),
      ),
    ),
    ...w.principles.map((p) => ({
      id: "p:" + p.id,
      title: p.title,
      kind: "原则" as const,
      source: "通用教学原则",
      body: p.detail,
      tags: "",
      time: "",
    })),
  ];
}
export function patchPage(
  w: Workspace,
  id: string,
  patch: JournalMeta,
  text?: TextVersion,
) {
  const p = pages(w).find((x) => x.id === id);
  if (!p || p.kind === "原则") return;
  if (text)
    patch = {
      ...patch,
      tags: text.tags,
      updated: text.time,
      history: [
        {
          title: p.title,
          body: p.body,
          tags: p.tags,
          source: p.source,
          time: p.time,
        },
        ...(p.history || []),
      ],
    };
  if (p.kind === "经验") {
    const x = w.experiences.find((e) => "e:" + e.id === id)!;
    Object.assign(
      x,
      patch,
      text ? { title: text.title, detail: text.body, lesson: text.source } : {},
    );
    return;
  }
  if (p.origin) {
    const l = w.chapters
      .flatMap((c) => c.lessons)
      .find((x) => x.id === p.origin)!;
    const x = l.notes!.find((n) => "n:" + l.id + ":" + n.id === id)!;
    Object.assign(x, patch, text ? { title: text.title, body: text.body } : {});
    return;
  }
  Object.assign(
    w.journal!.find((x) => x.id === id)!,
    patch,
    text || {},
  );
}
export function applies(w: Workspace, l: Lesson) {
  const ch = w.chapters.find((c) => c.lessons.some((x) => x.id === l.id));
  return (
    l.frozen ??
    (w.rules || []).filter(
      (r) => r.target === "l:" + l.id || r.target === "c:" + ch?.id,
    )
  );
}
export function enabled(w: Workspace, l: Lesson) {
  const byId = new Map(pages(w).map((x) => [x.id, x]));
  return applies(w, l).filter(
    (r) =>
      !r.disabled &&
      !l.muted?.includes(r.id) &&
      (l.frozen || (byId.has(r.ref) && !byId.get(r.ref)?.trash)),
  );
}
export function criteria(w: Workspace, l: Lesson, a: Aim) {
  const out: { label: string; reason: string; basis: string }[] = [];
  const tip = (label: string, reason: string, basis: string) =>
    out.push({ label, reason, basis });
  const agency =
    w.principles.find((p) => p.id === "edu-agency")?.title ||
    "独立完成与撤去帮助";
  if (
    /理解|熟悉|掌握|了解/.test(a.goal) &&
    !/区分|比较|说明|解释|预测|判断|绘制|设计|评价|分析|论证|识别|推断/.test(
      a.goal,
    )
  )
    tip(
      "让目标可以被观察",
      "请补充学生将以什么表现说明理解，例如解释理由、绘图或独立判断。",
      "目标与证据",
    );
  if (
    /解释|推断|论证|评价|预测/.test(a.goal) &&
    a.assessment &&
    /背诵|默写|填空|列举|记住/.test(a.assessment) &&
    !/理由|依据|解释|为什么|论证|预测/.test(a.assessment)
  )
    tip(
      "检查检验任务的要求",
      "目标要求推理，现有检验偏向回忆。可增加一问，要求说明判断所凭的证据。",
      "目标与评价的一致性",
    );
  if (
    a.prior &&
    /易错|困难|混淆|尚未|不会|不熟/.test(a.prior) &&
    !/提示|支架|示范|撤去|帮助|同伴/.test(a.activity)
  )
    tip(
      "安排必要帮助与撤去时机",
      "根据已记下的困难，先让学生独立尝试，必要时仅提供一个提示，再撤去提示重试。",
      agency,
    );
  if (
    /伦理|干预|决策|生态保护|社会责任/.test(a.goal) &&
    !/责任|后果|影响|风险|谁/.test(a.question + a.activity)
  )
    tip(
      "留出讨论行动后果的机会",
      "请学生指出谁会受影响、哪些后果仍不确定，允许依据证据修正立场。",
      w.principles.find((p) => p.id === "edu-purpose")?.title || "教育目的",
    );
  if (!a.prior)
    tip(
      "先诊断学生能独立做到哪一步",
      "先让学生独立尝试，再决定给什么提示。",
      agency,
    );
  if (!a.standard && !l.type.includes("讲座"))
    tip("核对课程依据", "请注明版本、条目或本课自行设定的要求。", "课程要求");
  if (!a.activity)
    tip(
      "安排由学生完成的活动",
      "请写出学生要作出的判断、使用的材料或操作。",
      "学生主体性",
    );
  if (!a.question)
    tip(
      "准备由学生解释理由的首问",
      "先保留思考时间，再决定是否补充支架。",
      agency,
    );
  if (!a.assessment || !a.criteria)
    tip(
      "安排无提示检验并写下判断依据",
      "用新的情境检查独立表现，记录什么证据会改变自己的判断。",
      "形成性评价",
    );
  if (a.task && !l.tasks.some((t) => t.id === a.task))
    tip("重新建立评价任务", "原任务已删除。", "任务关联");
  if (
    (a.material && !l.materials.some((m) => m.id === a.material)) ||
    (a.slide && !l.slides.some((s) => s.id === a.slide)) ||
    a.pageIds?.some((id) => !l.slides.some((s) => s.id === id))
  )
    tip("重新定位目标所用材料", "关联的材料或页面已被移除。", "材料核对");
  if (a.material && !a.position)
    tip("补充材料位置", "写明页码、对象、段落或时间码。", "材料核对");
  if (a.evidence && !a.criteria)
    tip(
      "核对观察能否支持教学判断",
      "先区分学生自主完成与在提示下完成的表现。",
      "形成性评价",
    );
  if (a.assessment && a.question && a.assessment.trim() === a.question.trim())
    tip(
      "检查是否需要一道变式",
      "当前检验与首问完全相同，不能仅凭重复回答推断迁移。",
      "撤去支架",
    );
  return out;
}
export function sourceLocation(l: Lesson, a: Aim) {
  const m = l.materials.find((x) => x.id === a.material);
  const list = [...new Set([a.slide, ...(a.pageIds || [])].filter(Boolean))];
  return [
    m?.name || (a.material ? "材料已移除" : ""),
    a.position,
    ...list.map((id) => {
      const i = l.slides.findIndex((x) => x.id === id);
      return i < 0
        ? "页面已移除"
        : "第 " + (i + 1) + " 页 · " + l.slides[i].title;
    }),
  ]
    .filter(Boolean)
    .join(" / ");
}
export function promptFor(l: Lesson, a: Aim) {
  const g = a.goal.replace(/[。；]+$/g, "");
  if (/比较|区分|辨别|区别/.test(g))
    return (
      "围绕「" + g + "」，你会选哪些共同的比较维度？什么证据能把两者区分开？"
    );
  if (/数据|图表|曲线|实验|证据/.test(g))
    return (
      "针对「" + g + "」，哪些信息来自直接观察？从观察到结论还需要哪些条件？"
    );
  if (/解释|机制|原因|如何/.test(g))
    return (
      "关于「" +
      g +
      "」，请用自己的话解释其中的因果关系。哪一条事实最能支持你的解释？"
    );
  return (
    "围绕「" + (g || l.title) + "」，先说出你的判断。什么证据会使你修改它？"
  );
}
export function output(
  w: Workspace,
  l: Lesson,
  student: boolean,
  ids: string[],
  use: string[],
  includeQuestions = false,
) {
  const aims = (l.aims || []).filter((a) => ids.includes(a.id));
  const rules = enabled(w, l).filter((r) => use.includes(r.id));
  const list = (c: string) => rules.filter((r) => r.channel === c);
  const items: string[] = [
    "# " + l.title + (student ? " · 学习单" : " · 教师备课稿"),
  ];
  if (student) {
    items.push("姓名 ____________　日期 ____________");
    for (const [i, a] of aims.entries()) {
      const body = [a.activity, a.question, a.assessment].filter(Boolean);
      if (body.length)
        items.push(
          "## 活动 " + (i + 1),
          ...body.map(
            (x) =>
              x +
              "\n\n_________________________________________________________",
          ),
        );
    }
    for (const x of list("学生学习单"))
      items.push(
        x.action +
          "\n\n_________________________________________________________",
      );
    if (includeQuestions)
      for (const x of list("课堂提问"))
        items.push(
          x.action +
            "\n\n_________________________________________________________",
        );
  } else {
    if (l.goal) items.push("本课目标　" + l.goal);
    if (l.design) items.push("教学设计　" + l.design);
    for (const [i, a] of aims.entries()) {
      items.push("## 目标 " + (i + 1) + "　" + a.goal);
      for (const [lab, v] of [
        ["面向对象", a.group],
        ["先备与困难", a.prior],
        ["教学依据", a.standard],
        ["材料位置", sourceLocation(l, a)],
        ["学习活动", a.activity],
        ["引导问题", a.question],
        ["独立检验", a.assessment],
        ["判断依据", a.criteria],
      ])
        if (v) items.push(lab + "　" + v);
      const task = l.tasks.find((t) => t.id === a.task);
      if (task)
        items.push(
          "关联任务　" + task.name + " · " + (task.done ? "已办理" : "待办理"),
        );
      const gaps = criteria(w, l, a);
      if (gaps.length)
        items.push("备课待核　" + gaps.map((x) => x.label).join(" / "));
    }
    for (const c of channels) {
      const batch = list(c);
      if (batch.length)
        items.push(
          "## " + c,
          ...batch.map(
            (x) =>
              x.action + "\n依据　" + x.title + (x.when ? " · " + x.when : ""),
          ),
        );
    }
  }
  return items.join("\n\n");
}
export function checkExtras(w: Workspace) {
  const fail = () => {
    throw Error("笔记、应用设置或目标记录不完整，已停止导入");
  };
  const fields = (x: any, k: string[]) =>
    !!x && k.every((key) => typeof x[key] === "string");
  function arr(rows: any, keys: string[]) {
    if (rows === undefined) return;
    if (
      !Array.isArray(rows) ||
      rows.some((x) => !x?.id || !fields(x, [...keys, "id"])) ||
      new Set(rows.map((x) => x.id)).size !== rows.length
    )
      fail();
  }
  const text = ["title", "body", "tags", "source", "time"];
  function meta(x: any) {
    if (
      !x ||
      ["star", "trash"].some(
        (k) => x[k] !== undefined && typeof x[k] !== "boolean",
      )
    )
      fail();
    if (
      x.history !== undefined &&
      (!Array.isArray(x.history) ||
        !x.history.every((v: any) => fields(v, text)))
    )
      fail();
  }
  function rules(rows?: Rule[]) {
    arr(rows, [
      "target",
      "ref",
      "source",
      "action",
      "channel",
      "title",
      "when",
      "created",
    ]);
    if (
      rows?.some(
        (r) =>
          !channels.some((c) => c === r.channel) ||
          !/^(l|c):.+/.test(r.target) ||
          typeof (r.disabled ?? false) !== "boolean",
      )
    )
      fail();
  }
  arr(w.journal, text);
  w.journal?.forEach((x) => {
    if (x.kind !== "笔记" || x.origin || /^[epn]:/.test(x.id)) fail();
    meta(x);
  });
  w.experiences.forEach(meta);
  rules(w.rules);
  for (const c of w.chapters)
    for (const l of c.lessons)
      for (const row of [l, ...l.versions]) {
        arr(row.aims, [
          "goal",
          "group",
          "prior",
          "standard",
          "material",
          "position",
          "slide",
          "activity",
          "question",
          "assessment",
          "criteria",
          "evidence",
        ]);
        for (const list of [
          row.muted,
          ...(row.aims || []).map((a) => a.pageIds),
        ])
          if (
            list !== undefined &&
            (!Array.isArray(list) || !list.every((i) => typeof i === "string"))
          )
            fail();
        for (const map of [row.accepted, row.pageSources])
          if (
            map !== undefined &&
            (!map ||
              typeof map !== "object" ||
              Array.isArray(map) ||
              !Object.values(map).every((v) => typeof v === "string"))
          )
            fail();
        arr(row.notes, ["body", "time"]);
        row.notes?.forEach(meta);
        rules(row.frozen);
      }
}
export function propose(l: Lesson, a: Aim) {
  const g = a.goal,
    loc = sourceLocation(l, a);
  const lead = loc ? "阅读指定材料后，" : "先独立思考，再与同伴交流。";
  let activity =
    "用自己的话或图示表达对“" + g + "”的理解，指出仍有疑问的地方。";
  let assessment =
    "换一个未讨论过的情境，独立说明“" + g + "”如何适用，指出一个限制条件。";
  let criteria = "能独立说明判断、给出相关依据，并解释该依据的适用范围。";
  if (/比较|区分|辨别|区别/.test(g)) {
    activity =
      "围绕“" +
      g +
      "”，选定共同维度，列出支持区分的观察结果，和同伴交换并检查分类依据。";
    assessment =
      "选择一个容易混淆的新例，独立作出区分，并说明哪一条新增信息可能改变你的判断。";
    criteria = "比较维度一致，能以观察事实支持区分，并说明容易混淆之处。";
  } else if (/图表|数据|曲线|实验|证据/.test(g)) {
    activity =
      "围绕“" +
      g +
      "”，先标明变量和比较条件，分开记录直接观察和由此作出的推断。";
    assessment =
      "保留原问题，换一组数据或一个条件。独立判断原结论能否成立，并说明理由。";
    criteria =
      "能准确读取数据，说明比较条件，区分观察与解释，并指出证据不能支持的结论。";
  } else if (/解释|机制|原因|如何/.test(g)) {
    activity =
      "围绕“" +
      g +
      "”，画出因果关系，在每个箭头旁写下支持它的事实或待检验的假设。";
    assessment =
      "改变一个关键条件，独立预测结果。说明哪一步会变化，以及怎样检验预测。";
    criteria =
      "因果方向和中间环节合理，能说明条件变化如何影响结果，并提出可检验的预测。";
  }
  return {
    activity: lead + activity,
    assessment,
    criteria,
    question: promptFor(l, a),
  };
}
