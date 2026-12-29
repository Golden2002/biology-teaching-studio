import type { Plan } from "./analysis";
export const phases = [
  "导入",
  "新授",
  "小结",
  "作业 / 巩固",
  "复习 / 拓展",
] as const;
export const statuses = ["待审阅", "需重写", "修改中", "已完成"] as const;
export type Status = (typeof statuses)[number];
export type Slide = {
  id: string;
  title: string;
  phase: string;
  status: Status;
  task: string;
  knowledge: string;
  focus: string;
  source: string;
  exam: string;
  interaction: string;
  answer: string;
  language: string;
  notes: string;
};
export const fields: { key: keyof Slide; label: string; hint: string }[] = [
  {
    key: "task",
    label: "本页教学任务",
    hint: "本页学生需要理解、解释或完成什么？",
  },
  {
    key: "knowledge",
    label: "核心知识点",
    hint: "逐条列出知识与必要的推理链。",
  },
  { key: "focus", label: "重点与难点", hint: "区分重点、理解障碍及处理策略。" },
  {
    key: "source",
    label: "教材与课标依据",
    hint: "沪科版教材版本、页码、原文；课标条目与出处。待核对时明确标注。",
  },
  {
    key: "exam",
    label: "上海等级考考点",
    hint: "适用考查要求、题型、依据和年份；不确定则标注待核对。",
  },
  {
    key: "interaction",
    label: "课堂互动与启发问题",
    hint: "问题、提问时机、讨论或实验活动。",
  },
  {
    key: "answer",
    label: "预期作答与引导",
    hint: "规范答案、常见误区、追问路径。",
  },
  {
    key: "language",
    label: "规范教学语言 / 替换文本",
    hint: "主谓宾完整、动宾搭配准确，保持术语与逻辑一致。",
  },
  {
    key: "notes",
    label: "修改记录与后设补充",
    hint: "修改原因、待办、科学史或前沿知识的择机补充。",
  },
];
export type Material = {
  id: string;
  name: string;
  kind: string;
  url?: string;
  fileId?: string;
  size?: number;
  note: string;
  date: string;
};
export type Task = {
  id: string;
  name: string;
  type: string;
  done: boolean;
  detail: string;
};
export type Version = import("./preparation").WorkExtras & {
  goal?: string;
  design?: string;
  tasks?: Task[];
  title?: string;
  type?: string;
  plan?: Plan;
  id: string;
  name: string;
  date: string;
  note: string;
  slides: Slide[];
  materials: Material[];
};
export type Lesson = import("./preparation").WorkExtras & {
  plan?: Plan;
  id: string;
  title: string;
  type: string;
  goal: string;
  design: string;
  slides: Slide[];
  materials: Material[];
  tasks: Task[];
  versions: Version[];
};
export type Chapter = { id: string; title: string; lessons: Lesson[] };
export type Principle = { id: string; title: string; detail: string };
export type Experience = import("./practice").JournalMeta & {
  id: string;
  title: string;
  detail: string;
  lesson: string;
  date: string;
};
export type Workspace = import("./practice").Book & {
  chapters: Chapter[];
  principles: Principle[];
  experiences: Experience[];
};
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
export const blankSlide = (
  phase: string = "新授",
  title = "未命名页面",
): Slide => ({
  id: uid(),
  title,
  phase,
  status: "待审阅",
  task: "",
  knowledge: "",
  focus: "",
  source: "待核对：教材版本、页码与课标原文。",
  exam: "待核对：本课适用的考查或活动要求。",
  interaction: "",
  answer: "",
  language: "",
  notes: "",
});
const priorFoundations: Principle[] = [
  {
    id: "edu-purpose",
    title: "教育目的",
    detail:
      "生物学教育应使学生在掌握学科知识的过程中，逐渐成为能够专注地观察生命、独立求证、倾听他人并对自身判断和行动负责的人。即使日后忘了某个术语，面对陌生的生命现象，他仍愿意停下来细看，知道怎样追问，也能在证据面前改变自己的看法。\n\n每课在落实基础目标的同时，选定一项值得学生带走的能力或习惯，说明学生将在哪一次具体判断中练习它。涉及生命干预时，追问谁会受到影响、后果能否挽回、还有什么尚不清楚。教师也应以同样的专注倾听学生，允许有依据的异议。评价立足于学生如何观察、说明和修正，不凭一次回答给品格打分。",
  },
  {
    id: "edu-agency",
    title: "教育生成与学生主体性",
    detail:
      "教师要为学生准备足以迈出下一步的条件，把形成判断的关键一步留给学生。让学生从已有经验出发，在比较、解释和尝试中发现原有认识的限度，感到需要一个新概念、一种新方法，或一种重新组织知识的方式。理解可以在“不自知”中逐渐形成，直至学生用自己的话脱口而出。\n\n教师负责铺垫、澄清和引导。先听学生如何理解，再按困难补充材料、示范或直讲，随后撤去提示。允许学生先用日常语言、图示或书面表达，再共同核对证据，由教师规范命名、说明边界。最后让学生回看认识如何改变，独立处理新情境。说得快、猜中术语或齐声作答，都不足以证明理解。",
  },
];
export const foundations: Principle[] = [
  {
    id: "edu-purpose",
    title: "教育目的",
    detail:
      "我从事教育，是希望学生逐渐能够以自己的眼睛看见世界，以自己的理性和良知判断怎样生活，并在与他人共同生活的过程中，愿意为自己所见的真实、所爱的生命以及自己能够影响的未来承担责任。我也愿意他们保有惊异、求知和欣赏美的自由，即使这些经验一时没有用处，也没有人给它们评分。\n\n我希望学生有勇气说出自己的判断，也有能力暂时放下自己的判断，让一个与预想不符的事实、一个尚未被听懂的人，改变他原来的理解。他能够为自己选择值得投入一生的事，也能察觉自己的选择给别人留下了什么可能，关闭了什么可能。\n\n我教生物学，因为认识生命有一种特别的处境。提出问题的人自己也活着，依赖食物、环境和他人的照料，会受伤、会衰老，也会照料别的生命。学生可以学习从外部测量生命，同时逐渐理解，作为一个活着的人，从内部经历需要、限制、自由与脆弱意味着什么。我希望严密的科学训练使他更能接近具体的生命，更有能力辨认自己的无知，更慎重地运用所获得的力量。\n\n学生现在就有自己的生活。即使他将来不再学习生物学，即使他暂时未能达到我的期望，他此刻的困惑、兴趣、尊严和痛苦也同样值得认真对待。教师应当尽力把值得传承的知识交给学生，也应当接受学生日后有充分理由修正教师的判断、选择教师从未设想的生活。这是我行使教育权力时对自己的约束。",
  },
  {
    id: "edu-agency",
    title: "教育生成、最近发展区与学生主体性",
    detail:
      "所谓教育生成，是教师有意准备条件，使学生逐步形成原先尚不能独立完成的理解与行动。教师可以预见学科上值得抵达的地方，却不能替学生经历从疑惑到理解的过程，也不能预定学生必须沿着某一句台词抵达。学生对问题的改写、意外的反例和有根据的不同解法，都可能使课堂朝更好的方向发展。\n\n先了解学生能够独立完成什么，再观察他在教师指导或同伴合作下能继续做到什么，据此探查最近发展区。教师负责铺垫、澄清、引导与必要的直接讲授。让学生在“不自知”中逐渐理解，甚至主动脱口而出，随后能自觉重建理由。撤去帮助后，用新情境和延迟任务检验独立判断。自然说出、画出或稍后主动运用都值得关注，抢答速度不能代表理解。",
  },
];
export function inheritFoundations(w: Workspace): Workspace {
  const rest = [...w.principles];
  const top = foundations.map((f, i) => {
    const old = priorFoundations[i];
    let at = rest.findIndex((p) => p.id === f.id);
    if (at < 0)
      at = rest.findIndex((p) =>
        [f.title, old.title].includes(p.title?.trim()),
      );
    if (at < 0) return { ...f };
    const [p] = rest.splice(at, 1);
    const title = p.title === old.title ? f.title : p.title;
    const detail = p.detail === old.detail ? f.detail : p.detail;
    return title === p.title && detail === p.detail
      ? p
      : { ...p, title, detail };
  });
  const principles = [...top, ...rest];
  return principles.length === w.principles.length &&
    principles.every((p, i) => p === w.principles[i])
    ? w
    : { ...w, principles };
}
export const defaultPrinciples: Principle[] = [
  ...foundations,
  {
    id: "p1",
    title: "教材、课标与考查依据",
    detail:
      "以沪科版教材原文为基础，核对适用课程标准与上海等级考要求。明确版本、页码与出处；未核实的依据始终标注“待核对”。",
  },
  {
    id: "p2",
    title: "规范、准确的教学语言",
    detail:
      "主谓宾完整，动宾搭配准确，修饰关系、指代、专业术语与因果连接清晰。区分教材概念、教师解释与学生作答。",
  },
  {
    id: "p3",
    title: "基础教学任务优先",
    detail:
      "按学生已有知识与概念依赖关系组织内容，明确重点难点，保证课标内知识、必要推理、规范答案及巩固练习完整落实。",
  },
  {
    id: "p4",
    title: "互动、推理与证据",
    detail:
      "逐页设计互动问题，提供预期回答、常见误解与追问。优先用实验现象、图示或数据支持关键推理，避免只背诵结论。",
  },
  {
    id: "p5",
    title: "科学史与科学哲学背景",
    detail:
      "在合适的环节交代知识产生的实验方法、研究问题、历史背景及证据边界，帮助学生理解知识为何成立；不挤占基本教学时间。",
  },
  {
    id: "p6",
    title: "前沿知识的后设补充",
    detail:
      "教师可充分掌握前沿进展，但以不干扰主线、不增加额外记忆负担为原则，在复习或后继课时适时补充、兑现伏笔。",
  },
  {
    id: "p7",
    title: "完整的课时组织",
    detail:
      "每个课时遵循导入—新授—小结—作业/巩固—复习/拓展的结构；导入提出问题、小结回扣问题，复习促进迁移。",
  },
  {
    id: "p8",
    title: "持续迭代与经验迁移",
    detail:
      "逐页记录修改状态、修改原因与依据。将经过反思可迁移的经验归入通用原则，保留本课特有设计及适用边界。",
  },
];
function example(
  id: string,
  title: string,
  phase: string,
  task: string,
  knowledge: string,
  focus: string,
  interaction: string,
  answer: string,
  language: string,
  notes: string,
): Slide {
  return {
    ...blankSlide(phase, title),
    id,
    task,
    knowledge,
    focus,
    interaction,
    answer,
    language,
    notes,
  };
}
const sampleSlides: Slide[] = [
  example(
    "s1",
    "生命活动如何获得能量？",
    "导入",
    "从运动与日常生命活动引出细胞能量来源问题。",
    "能量需求；有机物的分解与能量转化。",
    "区分能量来源和直接供能物质。",
    "运动时呼吸频率为什么增加？吸入的氧气与能量需求有什么联系？",
    "运动时肌肉细胞的能量需求增加；氧参与有氧呼吸。不要将呼吸动作等同于细胞呼吸。",
    "细胞通过分解有机物释放能量，其中一部分能量用于合成ATP。",
    "示例导入，待与真实教材及原课件核对。",
  ),
  example(
    "s2",
    "细胞呼吸的概念",
    "新授",
    "通过反应物和产物说明细胞呼吸的基本含义。",
    "有机物分解、能量释放及转化；细胞呼吸。",
    "厘清细胞呼吸与气体交换之间的联系及区别。",
    "为什么呼吸作用并不等于呼吸动作？",
    "呼吸动作实现气体交换，细胞呼吸是发生在细胞内的能量代谢过程。",
    "细胞呼吸是细胞内有机物分解并释放能量的过程。",
    "核对教材定义，避免把所有释放的能量表述为ATP。",
  ),
  example(
    "s3",
    "有氧呼吸的过程",
    "新授",
    "按照阶段和发生场所构建有氧呼吸的关系图。",
    "糖酵解、丙酮酸进一步氧化、电子传递与ATP合成。",
    "建立阶段、场所、反应物和产物的对应关系；以教材表述为准。",
    "葡萄糖能否直接在一次反应中完全氧化？氧最终在哪一阶段发挥作用？",
    "有氧呼吸由多步反应组成；氧在电子传递链末端接受电子并参与形成水。",
    "有氧呼吸通过一系列受酶催化的反应，将有机物逐步氧化，并将部分能量转化为ATP中的化学能。",
    "详细分子机制仅作为教师备课背景；学生要求按教材核定。",
  ),
  example(
    "s4",
    "无氧条件下的能量获得",
    "新授",
    "比较有氧呼吸与发酵的条件、产物及能量转化。",
    "糖酵解；乳酸发酵和酒精发酵。",
    "区分发酵与更广义的无氧呼吸概念；以教材术语为准。",
    "酵母菌在不同供氧条件下产生哪些物质？如何设计实验检验？",
    "结合供氧条件设计对照，检测产物并说明检测方法的局限。",
    "在特定无氧条件下，某些细胞通过发酵再生NAD⁺，使糖酵解能够持续进行。",
    "注意教材术语及要求，不把NAD⁺机制作为额外记忆任务。",
  ),
  example(
    "s5",
    "有氧与无氧条件下的比较",
    "小结",
    "在同一框架中比较关键条件、场所、产物及能量转化。",
    "呼吸途径的共性与差异。",
    "从条件与过程推导产物和ATP生成差异。",
    "用一句话解释为什么完全氧化通常能获得更多ATP。",
    "有氧呼吸能使葡萄糖较彻底氧化，通过电子传递等过程合成较多ATP。",
    "比较两类过程时，应在相同的比较维度下分别描述其条件、主要产物和能量转化特点。",
    "回扣导入中的运动与供能。",
  ),
  example(
    "s6",
    "实验设计与巩固",
    "作业 / 巩固",
    "通过证据推断与现象解释巩固本课主线。",
    "变量控制；产物检测；规范表达。",
    "从实验结果出发推断，而非直接复述结论。",
    "如何区分供氧量变化与温度变化的影响？",
    "控制温度等变量，只改变供氧条件；设对照并重复实验。",
    "实验设计应明确自变量、因变量和无关变量，并使用适当的对照。",
    "待加入经核实的教材练习及等级考真题。",
  ),
  example(
    "s7",
    "从细胞呼吸到代谢网络",
    "复习 / 拓展",
    "在后继复习中回扣细胞呼吸的核心问题，拓展理解范围。",
    "ATP供能；代谢的联系；研究方法。",
    "基础复习与后设拓展分层。",
    "为什么研究细胞代谢需要结合多种实验方法？",
    "不同实验方法分别揭示反应物、产物、场所和中间过程，需要多种证据相互支持。",
    "研究者可以通过对照实验、示踪等方法，逐步认识细胞代谢过程。",
    "科学史或前沿机制只在基础主线达成后补充。",
  ),
];
export const seed: Workspace = {
  principles: defaultPrinciples,
  experiences: [
    {
      id: "e1",
      title: "从问题导入，避免孤立陈述",
      detail:
        "将导入中的真实现象转化为本课可回答的科学问题；最后以小结回扣，使知识点服从完整的教学任务。适用于新授课。",
      lesson: "细胞呼吸（经验提炼）",
      date: "2026-12-28",
    },
    {
      id: "e2",
      title: "用同一维度组织比较",
      detail:
        "在两类过程比较时，为条件、场所、反应物、产物和能量转化建立统一框架，并引导学生先推理后归纳。",
      lesson: "细胞呼吸（经验提炼）",
      date: "2026-12-28",
    },
    {
      id: "e3",
      title: "将前沿知识后置",
      detail:
        "教师备课可以深入分子机制与科学史；以基础目标为边界，选择后继课时或复习课兑现伏笔，不增加无关术语负担。",
      lesson: "细胞呼吸（经验提炼）",
      date: "2026-12-28",
    },
  ],
  chapters: [
    {
      id: "c1",
      title: "细胞的代谢（示例章节）",
      lessons: [
        {
          id: "l1",
          title: "细胞通过分解有机分子获取能量",
          type: "新授课",
          goal: "理解细胞呼吸的基本概念，比较有氧与无氧条件下细胞获得能量的过程；根据实验现象进行规范的解释。",
          design:
            "示例草案：由运动与能量需求的现象导入，以反应条件、场所、产物及能量转化为主线；在课堂小结回扣导入，后继复习课补充科学史与分子机制。以上为根据既有教学经验设计的演示内容，尚未导入实际PPT或核验教材及考纲。",
          slides: sampleSlides,
          materials: [],
          tasks: [
            {
              id: "t1",
              name: "核对沪科版教材原文和课标",
              type: "备课",
              done: false,
              detail: "标明教材版本、页码、课标原文以及等级考要求。",
            },
            {
              id: "t2",
              name: "完善逐页互动及规范答案",
              type: "备课",
              done: false,
              detail: "逐页记录问题、预期作答与后续追问。",
            },
            {
              id: "t3",
              name: "绘制呼吸过程比较表",
              type: "作业",
              done: false,
              detail: "比较条件、场所、主要产物和能量转化。",
            },
            {
              id: "t4",
              name: "回顾导入问题并完成迁移练习",
              type: "复习",
              done: false,
              detail: "联系运动、酵母实验等情境，说明证据与结论。",
            },
          ],
          versions: [],
        },
      ],
    },
  ],
};
