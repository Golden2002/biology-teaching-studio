import type { Lesson, Slide } from "./model";
export type Level = "能解释" | "仅听过" | "未接触" | "待诊断";
export type Group = {
  name: string;
  limit: number;
  levels: Record<string, Level>;
  basis: string;
};
export type Pair = {
  a: string;
  b: string;
  verb: string;
  kind: string;
  question: string;
  answer: string;
};
export type Log = {
  question?: string;
  expected?: string;
  originalGroup?: string;
  page: string;
  group: string;
  time: string;
  signal: string;
  quote: string;
  action: string;
  result: string;
  plan: string;
  names: string[];
};
export type Plan = {
  history?: Record<string, { question: string; answer: string }[]>;
  solutions?: Record<string, { question: string; answer: string }>;
  groups: Group[];
  pages: Record<string, string[]>;
  pairs: Pair[];
  logs: Log[];
  focus: string;
  checks: Record<string, string>;
};
export const unique = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
export const split = (s: string) =>
  unique(s.split(/[、，,；;\n]/).map((x) => x.trim()));
export const init = (l: Lesson): Plan => {
  const demo =
    l.id === "l1" &&
    l.slides.some((s) => s.id === "s3" && s.title === "有氧呼吸的过程");
  const pages = demo
    ? {
        s1: ["呼吸动作", "ATP"],
        s2: ["呼吸动作", "细胞呼吸", "ATP"],
        s3: ["葡萄糖", "糖酵解", "丙酮酸", "电子传递链", "有氧呼吸", "ATP"],
        s4: ["糖酵解", "乳酸发酵", "酒精发酵"],
        s5: ["细胞呼吸", "有氧呼吸", "乳酸发酵", "ATP"],
        s6: ["对照实验", "酒精发酵"],
        s7: ["细胞呼吸", "ATP", "示踪法"],
      }
    : {};
  const groups: Group[] = demo
    ? [
        {
          name: "示例班 A",
          limit: 2,
          basis: "演示假设，需用课前诊断核实。",
          levels: {
            呼吸动作: "能解释",
            葡萄糖: "能解释",
            对照实验: "能解释",
            ATP: "仅听过",
            细胞呼吸: "未接触",
            糖酵解: "未接触",
            丙酮酸: "未接触",
            电子传递链: "未接触",
            有氧呼吸: "仅听过",
            乳酸发酵: "未接触",
            酒精发酵: "未接触",
          },
        },
        {
          name: "示例班 B",
          limit: 2,
          basis: "演示假设，已学过糖酵解。",
          levels: {
            呼吸动作: "能解释",
            葡萄糖: "能解释",
            对照实验: "能解释",
            ATP: "能解释",
            糖酵解: "能解释",
            丙酮酸: "能解释",
            细胞呼吸: "能解释",
            电子传递链: "未接触",
            有氧呼吸: "仅听过",
            乳酸发酵: "未接触",
            酒精发酵: "未接触",
          },
        },
      ]
    : [{ name: "待诊断班级", limit: -1, basis: "", levels: {} }];
  return {
    groups,
    pages: pages as Record<string, string[]>,
    logs: [],
    checks: demo
      ? {
          s2: "酵母菌没有肺，为什么仍能进行细胞呼吸？",
          s5: "没有检测到二氧化碳，能否据此排除发酵？",
        }
      : {},
    focus: demo ? "呼吸动作与细胞获得能量有什么联系？" : "",
    pairs: demo
      ? [
          {
            a: "呼吸动作",
            verb: "不等同于",
            b: "细胞呼吸",
            kind: "辨析",
            question: "酵母菌没有肺，为什么仍能进行细胞呼吸？",
            answer:
              "呼吸动作使气体进出肺。细胞呼吸发生在细胞内，二者所处的层次不同。",
          },
          {
            a: "糖酵解",
            verb: "生成",
            b: "丙酮酸",
            kind: "过程",
            question: "如果缺少氧气，葡萄糖还能转变为丙酮酸吗？",
            answer: "糖酵解本身不直接消耗氧气。持续进行还需要再生 NAD⁺。",
          },
          {
            a: "ATP",
            verb: "的供能作用有助于理解",
            b: "有氧呼吸",
            kind: "先备",
            question: "有机物释放的能量是否全部储存在 ATP 中？",
            answer: "一部分能量用于合成 ATP，另一部分以热等形式散失。",
          },
          {
            a: "乳酸发酵",
            verb: "区别于",
            b: "酒精发酵",
            kind: "辨析",
            question: "没有检测到二氧化碳，能否排除发酵？",
            answer: "不能。乳酸发酵不释放二氧化碳，需要结合产物检测等证据。",
          },
        ]
      : [],
  };
};
export function analyze(l: Lesson, p: Plan, g: Group) {
  const seen = new Set<string>();
  return l.slides.map((s, i) => {
    const names = unique(p.pages[s.id] || []),
      known = names.filter((n) => g.levels[n] === "能解释"),
      fresh = names.filter(
        (n) => !seen.has(n) && ["仅听过", "未接触"].includes(g.levels[n]),
      ),
      unknown = names.filter(
        (n) => !seen.has(n) && (!g.levels[n] || g.levels[n] === "待诊断"),
      ),
      repeat = names.filter((n) => seen.has(n) && !known.includes(n));
    const missing = unique(
      p.pairs
        .filter(
          (r) =>
            r.kind === "先备" &&
            names.includes(r.b) &&
            g.levels[r.a] !== "能解释",
        )
        .map((r) => r.a),
    );
    const pairs = p.pairs.filter(
      (r) => names.includes(r.b) || names.includes(r.a),
    );
    names.forEach((n) => seen.add(n));
    return {
      s,
      i,
      names,
      known,
      fresh,
      unknown,
      repeat,
      missing,
      pairs,
      over: g.limit >= 0 && fresh.length > g.limit,
    };
  });
}
export function intervals(rows: ReturnType<typeof analyze>, p: Plan) {
  const chunks: {
    start: number;
    end: number;
    count: number;
    unknown: number;
    check: string;
  }[] = [];
  let start = 0,
    count = 0,
    unknown = 0;
  rows.forEach((x, i) => {
    count += x.fresh.length;
    unknown += x.unknown.length;
    const check = p.checks[x.s.id]?.trim();
    if (check || i === rows.length - 1) {
      chunks.push({ start, end: i, count, unknown, check });
      start = i + 1;
      count = 0;
      unknown = 0;
    }
  });
  return chunks;
}

export function plannedAnswer(p: Plan, s: Slide) {
  const question = p.checks[s.id]?.trim();
  if (!question) return s.answer;
  const q = p.solutions?.[s.id];
  return q?.question === question ? q.answer : "";
}
