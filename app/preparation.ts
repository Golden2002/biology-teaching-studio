import type { Lesson, Material, Workspace, Slide } from "./model";
export type Step = {
  id: string;
  title: string;
  location: string;
  audience: string;
  timing: string;
  note: string;
  resource?: Material;
  checked: boolean;
  skip?: boolean;
};
export type Session = {
  id: string;
  name: string;
  steps: Step[];
  date: string;
  note: string;
};
export type Memo = import("./practice").JournalMeta & {
  title?: string;
  id: string;
  time: string;
  body: string;
  session?: string;
  topic?: string;
};
export type WorkExtras = import("./evidence").Dossier &
  import("./demo").DemoExtras &
  import("./practice").PlanExtras & {
    runs?: Session[];
    notes?: Memo[];
    pinned?: boolean;
    edited?: number;
  };
export type Draft = {
  entry?: import("./notebook").Intent;
  key: string;
  kind: string;
  run?: { id: string; step?: string };
  lesson: string;
  title: string;
  stamp: number;
  rev: number;
  values: Record<string, string>;
  base: string;
  slide?: Slide;
  form?: string;
  field?: string;
};
export const inbox = "__independent__";
export const sameChapter = (w: Workspace, id: string) =>
  w.chapters.find((c) => c.id === id);
export function chapterText(w: Workspace, id: string) {
  const found = sameChapter(w, id);
  if (!found) return "独立备课";
  return (
    found.title +
    (w.chapters.filter((c) => c.title === found.title).length > 1
      ? " · 目录 " + (w.chapters.indexOf(found) + 1)
      : "")
  );
}
export function insertWork(w: Workspace, l: Lesson, ch = inbox) {
  let target = sameChapter(w, ch);
  if (!target && ch === inbox) {
    target = { id: ch, title: "独立备课", lessons: [] };
    w.chapters.push(target);
  }
  if (!target) throw new Error("章节已变更");
  target.lessons.unshift(l);
}
export type Target =
  "overview" | "runs" | "tasks" | "slides" | "materials" | "lab" | "versions";
export type Hit = {
  l: Lesson;
  path: string;
  kind: string;
  text: string;
  tab: Target;
  target?: string;
};
export function findWork(w: Workspace, raw: string) {
  const q = raw.trim().toLocaleLowerCase();
  const hits: Hit[] = [];
  if (!q) return hits;
  for (const c of w.chapters)
    for (const l of c.lessons) {
      const add = (
        kind: string,
        tab: Target,
        values: unknown[],
        target?: string,
      ) => {
        const text = values
          .filter((x) => typeof x === "string")
          .join(" · ")
          .replace(/\s+/g, " ");
        const n = text.toLocaleLowerCase().indexOf(q);
        if (n < 0) return;
        hits.push({
          l,
          path: chapterText(w, c.id),
          kind,
          tab,
          target,
          text:
            (n > 22 ? "…" : "") +
            text.slice(Math.max(n - 22, 0), n + 65) +
            (n + 65 < text.length ? "…" : ""),
        });
      };
      add("备课", "overview", [c.title, l.title, l.type, l.goal, l.design]);
      l.slides.forEach((s, i) =>
        add(
          "第 " + (i + 1) + " 页",
          "slides",
          [
            s.title,
            s.knowledge,
            s.focus,
            s.task,
            s.interaction,
            s.answer,
            s.language,
            s.source,
            s.exam,
            s.notes,
            l.plan?.checks[s.id],
            l.plan?.solutions?.[s.id]?.answer,
            ...(l.plan?.pages[s.id] || []),
          ],
          s.id,
        ),
      );
      l.tasks.forEach((t) => add("任务", "tasks", [t.name, t.detail], t.id));
      l.materials.forEach((m) =>
        add("资料", "materials", [m.name, m.note, m.url], m.id),
      );
      l.notes
        ?.filter((n) => !n.trash)
        .forEach((n) =>
          add("手记", "overview", [n.title, n.tags, n.body, n.topic], n.id),
        );
      l.aims?.forEach((a) =>
        add(
          "教学目标",
          "overview",
          [
            a.goal,
            a.group,
            a.prior,
            a.standard,
            a.activity,
            a.question,
            a.assessment,
            a.criteria,
            a.evidence,
          ],
          a.id,
        ),
      );
      l.runs?.forEach((r) =>
        add(
          "授课清单",
          "runs",
          [
            r.name,
            r.note,
            ...r.steps.flatMap((x) => [
              x.title,
              x.resource?.name,
              x.location,
              x.note,
            ]),
          ],
          r.id,
        ),
      );
      l.plan?.logs.forEach((i) =>
        add(
          "课堂观察 · " + i.group,
          "lab",
          [i.question, i.quote, i.action, i.result, i.plan],
          i.page,
        ),
      );
      l.plan?.pairs.forEach((i) =>
        add(
          "概念关系",
          "lab",
          [i.a, i.verb, i.b, i.question, i.answer],
          "pairs",
        ),
      );
      l.versions.forEach((v) =>
        add(
          "归档 · " + v.name,
          "versions",
          [
            v.name,
            v.note,
            v.design,
            v.goal,
            ...v.slides.flatMap((s) => [
              s.title,
              s.interaction,
              s.knowledge,
              s.answer,
              s.notes,
            ]),
            ...v.materials.flatMap((m) => [m.name, m.note]),
            ...(v.tasks || []).flatMap((t) => [t.name, t.detail]),
            ...(v.notes || []).map((x) => x.body),
            ...Object.values(v.plan?.checks || {}),
          ],
          v.id,
        ),
      );
    }
  return hits;
}
export function sheet(l: Lesson, r: Session) {
  return [
    "# " + l.title,
    "教师用 · " + r.name + " · " + r.date,
    r.note,
    ...r.steps
      .filter((x) => !x.skip)
      .map((x, i) =>
        [
          "## " +
            (i + 1) +
            ". " +
            x.title +
            "　" +
            (x.checked ? "已核对" : "待核对"),
          x.resource
            ? "材料　" +
              x.resource.name +
              " · " +
              x.resource.date +
              " · " +
              (x.resource.fileId || x.resource.url || x.resource.id)
            : "无指定文件",
          "位置　" + (x.location || "未指定"),
          "受众　" + x.audience + "　｜　揭示　" + x.timing,
          x.note,
        ]
          .filter(Boolean)
          .join("\n\n"),
      ),
    "本次略过　" +
      (r.steps
        .filter((x) => x.skip)
        .map((x) => x.title)
        .join("、") || "无"),
    "清单不含附件原件。上课前请在授课设备上检查文件、投影和视频。",
  ].join("\n\n");
}
export function checkBackup(x: Workspace) {
  if (
    !Array.isArray(x?.chapters) ||
    !Array.isArray(x?.principles) ||
    !Array.isArray(x?.experiences)
  )
    throw Error("缺少工作台记录");
  function verify(rows: { id: string }[]) {
    if (
      !Array.isArray(rows) ||
      rows.some((item) => typeof item?.id !== "string" || !item.id) ||
      new Set(rows.map((r) => r.id)).size !== rows.length
    )
      throw Error("记录缺少标识或有重复标识，已停止导入");
  }
  verify(x.chapters);
  verify(x.chapters.flatMap((c) => c.lessons));
  verify(x.principles);
  verify(x.experiences);
  for (const c of x.chapters)
    for (const l of c.lessons) {
      for (const list of [
        l.slides,
        l.materials,
        l.tasks,
        l.versions,
        l.runs || [],
        l.notes || [],
      ])
        verify(list);
      l.runs?.forEach((r) => verify(r.steps));
      l.versions.forEach((v) => {
        verify(v.slides);
        verify(v.materials);
      });
      if (
        l.plan &&
        (!l.plan.groups?.length ||
          !l.plan.pages ||
          !l.plan.checks ||
          ![l.plan.pairs, l.plan.logs].every(Array.isArray))
      )
        throw Error("概念记录不完整");
    }
}
