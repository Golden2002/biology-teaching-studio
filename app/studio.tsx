import {
  loadWorkspace,
  saveWorkspace,
  storeFile,
  downloadFile,
} from "./storage";
import { TeachingNotes, prompts } from "./teaching-notes";
import Fern from "./fern";
import Lab from "./lab";
import { Notebook, writeEntry, bind } from "./notebook";
import { pages, enabled, checkExtras } from "./practice";
import { Planner, Production } from "./planner";
import { Review } from "./review";
import { validateReview } from "./evidence";
import { ModelSettings } from "./model-tools";
import { verifyTrace } from "./inference";
import { validateBoards } from "./scene";
import { validateDemos } from "./demo";
import { SlideTools } from "./material-tools";
import "./workbook.css";
import { Desk, Notes, Runs } from "./desk";
import {
  Draft,
  Hit,
  insertWork,
  chapterText,
  inbox,
  checkBackup,
} from "./preparation";
import { init, plannedAnswer } from "./analysis";
import React, { useState, useEffect, useRef } from "react";
import {
  Leaf,
  BookOpen,
  ChartColumn,
  LayoutDashboard,
  LibraryBig,
  Layers,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderOpen,
  History,
  ClipboardList,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Download,
  Upload,
  MoreHorizontal,
  X,
  Menu,
  Save,
  PanelTop,
  Lightbulb,
  Sparkles,
  ArrowLeft,
  Edit3,
  Trash2,
  Link2,
  RefreshCw,
  Check,
  Clock3,
  GraduationCap,
} from "lucide-react";
import {
  inheritFoundations,
  Workspace,
  Chapter,
  Lesson,
  Slide,
  Material,
  Task,
  Version,
  Status,
  seed,
  fields,
  phases,
  statuses,
  uid,
  today,
  blankSlide,
} from "./model";

type View =
  | "notebook"
  | "desk"
  | "home"
  | "lesson"
  | "principles"
  | "experience"
  | "templates";
type Tab =
  | "review"
  | "produce"
  | "runs"
  | "lab"
  | "overview"
  | "slides"
  | "materials"
  | "versions"
  | "tasks";
type DialogInput = {
  key: string;
  label: string;
  value?: string;
  options?: string[];
  labels?: string[];
  area?: boolean;
  required?: boolean;
  placeholder?: string;
};
type Dialog = {
  entry?: import("./notebook").Intent;
  baseText?: string;
  title: string;
  description?: string;
  inputs: DialogInput[];
  submit: string;
  onSubmit: (v: Record<string, string>) => void;
  large?: boolean;
  resumeRun?: { id: string; step?: string };
};
const types = ["新授课", "复习课", "实验课", "习题课"];
const matTypes = [
  "PPT",
  "替换用 Markdown",
  "素材",
  "教师讲稿",
  "学生讲义",
  "视频",
  "课程标准",
  "参考文献",
  "逐页讲解",
  "课堂互动问题",
  "作业",
  "复习资料",
  "其他",
];
const statusClass = (s: string) =>
  ({ 待审阅: "pending", 需重写: "rewrite", 修改中: "working", 已完成: "done" })[
    s
  ] || "pending";
const stamp = () =>
  new Date().toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour12: false,
  });
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const safeUrl = (s: string) => /^https?:\/\//i.test(s);
function download(
  name: string,
  content: string,
  format = "text/plain;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type: format }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Badge({ value }: { value: string }) {
  return (
    <span className={"badge " + statusClass(value)}>
      <i />
      {value}
    </span>
  );
}
function Empty({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <FolderOpen size={27} />
      <h3>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}
function Button({
  children,
  onClick,
  kind = "",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  kind?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"button " + kind}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default function Studio() {
  const [data, setData] = useState<Workspace>(() => clone(seed));
  const [view, setView] = useState<View>("desk");
  const [tab, setTab] = useState<Tab>("overview");
  const [lessonId, setLessonId] = useState("l1");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [mobile, setMobile] = useState(false);
  const [bookId, book] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("全部状态");
  const [dialog, showDialog] = useState<Dialog | null>(null);
  const [slideDraft, setSlideDraft] = useState<Slide | null>(null);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState("正在读取本地工作台…");
  const [uploading, setUploading] = useState(false);
  const [materialKind, setMaterialKind] = useState("全部");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("current");
  const [templateType, setTemplateType] = useState("新授课");
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateGoal, setTemplateGoal] = useState("");
  const [templateChapter, setTemplateChapter] = useState("c1");
  const [templateExperience, setTemplateExperience] = useState<string[]>([]);
  const [searchTerm, search] = useState(""),
    [target, setTarget] = useState(""),
    [focusGroup, focus] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]),
    [recent, setRecent] = useState<string[]>([]);
  const scope = useRef(""),
    activeDraft = useRef<Draft | null>(null),
    recovering = useRef<Draft | null>(null);
  const [attachments, links] = useState<
    { key: string; lessonId: string; title: string; material: Material }[]
  >([]);
  const [pending, setPending] = useState<string[]>([]),
    localKey = useRef(""),
    unsafe = useRef(false);
  function local(k: string, val?: unknown) {
    try {
      if (val === undefined) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(val));
      return true;
    } catch {
      setToast("浏览器存储不可用或空间不足，请在离开前保存并导出。");
      return false;
    }
  }
  function keep(d: Draft) {
    activeDraft.current = d;
    unsafe.current = !local(d.key, d);
    setDrafts((all) => [d, ...all.filter((x) => x.key !== d.key)]);
  }
  function drop(d: Draft) {
    local(d.key);
    setDrafts((a) => a.filter((x) => x.key !== d.key));
  }
  function finish(discard = false) {
    const d = activeDraft.current;
    if (d?.stamp) {
      if (discard) drop(d);
      else if (unsafe.current && !confirm("未能暂存，确定放弃本次输入？"))
        return;
      else if (unsafe.current) drop(d);
      else setToast("已暂存在本浏览器，可从「继续工作」恢复。");
    }
    if (!discard && d?.stamp) search("");
    activeDraft.current = null;
    unsafe.current = false;
    showDialog(null);
    setSlideDraft(null);
  }
  function savePart(d: Draft) {
    const ok = local(d.key, d);
    setDrafts((a) => [d, ...a.filter((x) => x.key !== d.key)]);
    return ok;
  }
  const revision = useRef(0),
    savedData = useRef<Workspace | null>(null),
    latest = useRef(data),
    lock = useRef(false),
    failed = useRef<Workspace | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  latest.current = data;
  useEffect(() => {
    let active = true;
    loadWorkspace()
      .then((v) => {
        if (!active) return;
        revision.current = v.revision;
        const w = inheritFoundations(v.data || clone(seed));
        const root = (scope.current = "bio4:local:");
        localKey.current = root + "pending:" + uid();
        try {
          const keys = Object.keys(localStorage).filter((k) =>
            k.startsWith(root),
          );
          setDrafts(
            keys
              .filter((k) => k.startsWith(root + "draft:"))
              .map((k) => JSON.parse(localStorage.getItem(k)!))
              .filter((d) => d?.key.startsWith(root + "draft:"))
              .sort((a, b) => b.stamp - a.stamp),
          );
          const template = JSON.parse(
            localStorage.getItem(root + "template") || "null",
          );
          if (template) {
            setTemplateTitle(template.title);
            setTemplateGoal(template.goal);
            setTemplateType(template.type);
            setTemplateChapter(template.chapter);
            setTemplateExperience(template.exp);
          }
          const unlinked = keys
            .filter((k) => k.startsWith(root + "attachment:"))
            .map((k) => JSON.parse(localStorage.getItem(k)!))
            .filter((x) => {
              if (
                w.chapters.some((c: Chapter) =>
                  c.lessons.some((l) =>
                    l.materials.some((m) => m.fileId === x.material.fileId),
                  ),
                )
              ) {
                local(x.key);
                return false;
              }
              return true;
            });
          links(unlinked);
          setRecent(JSON.parse(localStorage.getItem(root + "recent") || "[]"));
          setPending(
            keys.filter(
              (k) =>
                k.startsWith(root + "pending:") &&
                JSON.stringify(JSON.parse(localStorage.getItem(k)!).data) !==
                  JSON.stringify(w),
            ),
          );
        } catch {
          setToast("无法读取恢复草稿，已保存的备课仍可使用。");
        }
        setData(w);
        latest.current = w;
        savedData.current = v.data || w;
        setSaveState(
          w !== v.data && v.data
            ? "正在补充通用原则"
            : v.data
              ? "已保存到本机"
              : "示例就绪，修改后自动保存",
        );
        setReady(true);
      })
      .catch((e) => {
        if (active) {
          setSaveState("未连接 · 示例只读");
          setToast(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (ready && data !== savedData.current && localKey.current)
      local(localKey.current, { data, rev: revision.current });
  }, [ready, data]);
  useEffect(() => {
    if (!ready) return;
    local(
      scope.current + "template",
      templateTitle || templateGoal || templateExperience.length
        ? {
            title: templateTitle,
            goal: templateGoal,
            type: templateType,
            chapter: templateChapter,
            exp: templateExperience,
          }
        : undefined,
    );
  }, [
    ready,
    templateTitle,
    templateType,
    templateGoal,
    templateExperience,
    templateChapter,
  ]);
  const persist = async () => {
    if (
      !ready ||
      lock.current ||
      (revision.current > 0 && savedData.current === latest.current)
    )
      return;
    lock.current = true;
    setSaving(true);
    setSaveState("正在保存…");
    const snapshot = latest.current;
    try {
      revision.current = await saveWorkspace(snapshot, revision.current);
      savedData.current = snapshot;
      const acknowledged = new Set(
        snapshot.chapters.flatMap((c) =>
          c.lessons.flatMap((l) => l.materials.map((m) => m.fileId)),
        ),
      );
      for (const a of attachments)
        if (acknowledged.has(a.material.fileId)) local(a.key);
      links((rows) => rows.filter((a) => !acknowledged.has(a.material.fileId)));
      if (latest.current === snapshot) local(localKey.current);
      failed.current = null;
      setSaveState(
        latest.current === snapshot ? "已保存到本机" : "有未保存修改",
      );
    } catch (e) {
      failed.current = snapshot;
      setSaveState("保存失败");
      setToast(String(e));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };
  useEffect(() => {
    if (
      !ready ||
      saving ||
      savedData.current === data ||
      failed.current === data
    )
      return;
    const timer = setTimeout(() => {
      void persist();
    }, 950);
    return () => clearTimeout(timer);
  }, [data, ready, saving]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (
        ready &&
        (unsafe.current || savedData.current !== latest.current || uploading)
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [ready, uploading]);
  const lessons = data.chapters.flatMap((c) =>
    c.lessons.map((l) => ({ chapter: c, lesson: l })),
  );
  const current = lessons.find((x) => x.lesson.id === lessonId) || lessons[0];
  const lesson = current?.lesson;
  const chapter = current?.chapter;
  const allSlides = lessons.flatMap((x) => x.lesson.slides);
  const done = allSlides.filter((s) => s.status === "已完成").length;
  const rewrites = allSlides.filter((s) => s.status === "需重写").length;
  const openLesson = (id: string, t: Tab = "overview") => {
    setTarget("");
    focus("");
    setMaterialKind("全部");
    const next = [id, ...recent.filter((x) => x !== id)].slice(0, 6);
    setRecent(next);
    if (scope.current) local(scope.current + "recent", next);
    setLessonId(id);
    setView("lesson");
    setTab(t);
    setMobile(false);
    setQuery("");
    setFilter("全部状态");
    setCompareA("");
    setCompareB("current");
  };
  const goto = (v: View) => {
    book("");
    setView(v);
    setMobile(false);
    setQuery("");
  };
  const update = (fn: (d: Workspace) => void) => {
    if (!ready) {
      setToast("本地数据库尚未就绪，暂不能修改。");
      return;
    }
    setData((prev) => {
      const d = clone(prev);
      fn(d);
      return d;
    });
    setSaveState("有未保存修改");
  };
  const updateLesson = (fn: (l: Lesson) => void) => {
    if (!lesson) return;
    const id = lesson.id;
    update((d) => {
      const l = d.chapters.flatMap((c) => c.lessons).find((l) => l.id === id);
      if (l) {
        fn(l);
        l.edited = Date.now();
      }
    });
  };
  const addChapter = () =>
    setDialog({
      title: "新建章节",
      inputs: [
        {
          key: "title",
          label: "章节名称",
          required: true,
          placeholder: "例如：遗传信息的传递",
        },
      ],
      submit: "创建章节",
      onSubmit: (v) =>
        update((d) =>
          d.chapters.push({ id: uid(), title: v.title, lessons: [] }),
        ),
    });
  function chapterField(ch?: string) {
    const ids = [
      inbox,
      ...data.chapters.filter((c) => c.id !== inbox).map((c) => c.id),
    ];
    return {
      key: "chapter",
      label: "归入目录",
      options: ids,
      labels: ids.map((id) => chapterText(data, id)),
      value: ch || inbox,
    };
  }
  const forms = [
    "备课",
    "公益讲座",
    "随手记",
    "资料整理",
    ...types,
    "AP Biology",
    "IBDP Biology",
  ];
  function blank(title: string, type = "备课"): Lesson {
    return {
      id: uid(),
      title,
      type,
      goal: "",
      design: "",
      slides: [],
      materials: [],
      tasks: [],
      versions: [],
      edited: Date.now(),
    };
  }
  function quick(body: string) {
    const l = blank(body.split(/\n/)[0].slice(0, 36), "随手记");
    l.notes = [{ id: uid(), body, time: stamp() }];
    update((d) => insertWork(d, l));
    openLesson(l.id);
  }
  const addLesson = (cId?: string) =>
    setDialog({
      title: "新建备课",
      description:
        "只填名称即可开始。目标会用于拟定首问、设计活动与评价。适用的课程标准由教师核定。",
      inputs: [
        { key: "title", label: "主题或名称", required: true },
        chapterField(cId),
        { key: "type", label: "类型", options: forms, value: "备课" },
        {
          key: "goal",
          label: "教学目的、面向对象或课程要求（选填）",
          placeholder: "面向谁？希望他们能独立完成什么？如何判断？",
          area: true,
        },
      ],
      submit: "创建备课",
      onSubmit: (v) => {
        const l = blank(v.title, v.type);
        l.goal = v.goal;
        update((d) => insertWork(d, l, v.chapter));
        openLesson(l.id);
      },
    });
  function editWork(item: Lesson) {
    const source = lessons.find((x) => x.lesson.id === item.id)!.chapter;
    setDialog(
      {
        title: "编辑课时设计",
        large: true,
        inputs: [
          {
            key: "title",
            label: "主题或名称",
            value: item.title,
            required: true,
          },
          chapterField(source.id),
          {
            key: "type",
            label: "类型",
            options: [...new Set([item.type, ...forms])],
            value: item.type,
          },
          {
            key: "goal",
            label: "教学目的、面向对象或课程要求",
            area: true,
            value: item.goal,
          },
          {
            key: "design",
            label: "本次教学设计",
            area: true,
            value: item.design,
          },
        ],
        submit: "保存设计",
        onSubmit: ({ chapter, ...v }) =>
          update((d) => {
            const src = d.chapters.find((c) => c.id === source.id)!;
            const l = src.lessons.find((x) => x.id === item.id)!;
            Object.assign(l, v, { edited: Date.now() });
            if (chapter !== src.id) {
              src.lessons = src.lessons.filter((x) => x.id !== item.id);
              insertWork(d, l, chapter);
            }
          }),
      },
      item,
    );
  }
  const editLesson = () => {
    if (lesson) editWork(lesson);
  };
  const editChapter = (c: Chapter) =>
    setDialog({
      title: "编辑章节",
      inputs: [
        { key: "title", label: "章节名称", required: true, value: c.title },
      ],
      submit: "保存",
      onSubmit: (v) =>
        update((d) => {
          const a = d.chapters.find((x) => x.id === c.id);
          if (a) a.title = v.title;
        }),
    });
  function setDialog(input: Dialog, item = lesson) {
    if (!ready) {
      setToast("连接完成后才能编辑。");
      return;
    }
    const d = recovering.current;
    recovering.current = null;
    activeDraft.current = d || {
      kind: input.title,
      entry: input.entry,
      title:
        input.title + (view === "lesson" && item ? " · " + item.title : ""),
      key: scope.current + "draft:" + uid(),
      lesson: item?.id || "",
      stamp: 0,
      rev: revision.current,
      values: {},
      run: input.resumeRun,
      base:
        input.baseText ??
        (input.resumeRun
          ? JSON.stringify([
              item.runs,
              item.materials,
              item.versions.map((v) => v.materials),
            ])
          : input.title === "编辑课时设计"
            ? JSON.stringify([
                item.id,
                item.title,
                item.type,
                item.goal,
                item.design,
                lessons.find((x) => x.lesson.id === item.id)?.chapter.id,
              ])
            : ""),
    };
    if (d)
      input.inputs = input.inputs.map((i) => ({
        ...i,
        value: d.values[i.key] ?? i.value,
      }));
    showDialog(input);
  }
  function closeDialog() {
    finish();
  }
  function openSlide(s: Slide, l = lesson, d?: Draft) {
    if (!ready || !l) return;
    activeDraft.current = d || {
      kind: "slide",
      title: l.title + " · " + s.title,
      key: scope.current + "draft:" + uid(),
      lesson: l.id,
      stamp: 0,
      rev: revision.current,
      values: {},
      base: JSON.stringify(l.slides.find((x) => x.id === s.id) || null),
    };
    setSlideDraft(clone(s));
  }
  function slideChange(cb: (s: Slide | null) => Slide | null) {
    const slide = cb(slideDraft);
    const d = activeDraft.current;
    if (slide && d) {
      keep({
        ...d,
        stamp: Date.now(),
        field: document.activeElement?.getAttribute("name") || "",
        slide,
        title: lesson.title + " · " + slide.title,
      });
      setSlideDraft(slide);
    }
  }
  useEffect(() => {
    const field = activeDraft.current?.field;
    if (!field || !(dialog || slideDraft)) return;
    const el = Array.from(
      document.querySelectorAll<HTMLElement>(".modal [name]"),
    ).find((x) => x.getAttribute("name") === field);
    el?.focus();
  }, [dialog, !!slideDraft]);
  function resume(d: Draft) {
    if (d.entry) {
      const current = pages(data).find((p) => p.id === d.entry?.id);
      const stale = JSON.stringify(current || null) !== d.base;
      const intent = stale ? { kind: d.entry.kind } : d.entry;
      recovering.current = stale
        ? {
            ...d,
            entry: intent,
            base: "null",
            values: { ...d.values, dest: "" },
          }
        : d;
      writeEntry(data, update, setDialog, intent, stale ? d.values : undefined);
      return;
    }

    const l = lessons.find((x) => x.lesson.id === d.lesson)?.lesson;
    if (
      l &&
      d.kind === "lab" &&
      (l.plan || init(l)).groups.some((g) => g.name === d.values.__group) &&
      d.values.__page &&
      l.slides.some((s) => s.id === d.values.__page)
    ) {
      openLesson(l.id, "lab");
      setTarget(d.values.__page);
      focus(d.values.__group);
      return;
    }
    if (
      d.run &&
      l &&
      d.base ===
        JSON.stringify([
          l.runs,
          l.materials,
          l.versions.map((v) => v.materials),
        ])
    ) {
      recovering.current = d;
      openLesson(l.id, "runs");
      setTarget(d.run.id);
      return;
    }
    if (d.slide && l) {
      const s = clone(d.slide),
        saved = l.slides.find((x) => x.id === s.id);
      if (d.base !== JSON.stringify(saved || null)) {
        const delta = Object.keys(s)
          .filter(
            (k) => saved && saved[k as keyof Slide] !== s[k as keyof Slide],
          )
          .map(
            (k) =>
              k +
              "\n当前　" +
              String(saved?.[k as keyof Slide] || "空").slice(0, 100) +
              "\n草稿　" +
              String(s[k as keyof Slide] || "空").slice(0, 100),
          )
          .join("\n");
        if (
          !confirm(
            "原页已变更或移除。将草稿恢复为新增页，保留当前内容？\n" + delta,
          )
        )
          return;
        s.id = uid();
        s.title += "（草稿副本）";
        d = { ...d, base: "null", slide: s };
      }
      openLesson(l.id, "slides");
      openSlide(s, l, d);
      return;
    }
    if (
      d.kind === "新建备课" &&
      (d.values.chapter === inbox ||
        data.chapters.some((c) => c.id === d.values.chapter))
    ) {
      recovering.current = d;
      addLesson();
      return;
    }
    if (
      l &&
      d.kind === "编辑课时设计" &&
      d.base ===
        JSON.stringify([
          l.id,
          l.title,
          l.type,
          l.goal,
          l.design,
          lessons.find((x) => x.lesson.id === l.id)?.chapter.id,
        ])
    ) {
      openLesson(l.id);
      recovering.current = d;
      editWork(l);
      return;
    }
    const body = d.slide
      ? JSON.stringify(d.slide, null, 2)
      : d.form || Object.values(d.values).join("\n");
    recovering.current = {
      ...d,
      kind: "恢复手记",
      run: undefined,
      values: { body },
      slide: undefined,
    };
    setDialog({
      title: "恢复草稿内容",
      description: "为保护现有记录，可将暂存内容另存为独立手记。",
      inputs: [
        { key: "body", label: "已恢复的文字", area: true, required: true },
      ],
      submit: "另存手记",
      onSubmit: (v) => quick(v.body),
    });
  }
  const slideSave = () => {
    if (!slideDraft || !slideDraft.title.trim()) return false;
    const old = lesson.slides.find((x) => x.id === slideDraft.id);
    if (
      old &&
      old.interaction !== slideDraft.interaction &&
      old.answer &&
      old.answer === slideDraft.answer &&
      !confirm("原互动题已修改，请确认现有答案仍适用。取消可返回编辑。")
    )
      return false;
    updateLesson((l) => {
      l.plan ??= init(l);
      const i = l.slides.findIndex((s) => s.id === slideDraft.id);
      if (i < 0) l.slides.push(slideDraft);
      else l.slides[i] = slideDraft;
    });
    finish(true);
    setToast("页面记录已更新");
    return true;
  };
  const moveSlide = (i: number, delta: number) =>
    updateLesson((l) => {
      const j = i + delta;
      if (j >= 0 && j < l.slides.length)
        [l.slides[i], l.slides[j]] = [l.slides[j], l.slides[i]];
    });
  const deleteSlide = (id: string) => {
    if (confirm("删除此页面的当前记录？已归档的版本不受影响。")) {
      updateLesson((l) => {
        l.slides = l.slides.filter((x) => x.id !== id);
      });
      finish(true);
    }
  };
  const addMaterialLink = () =>
    setDialog({
      title: "登记资料链接",
      inputs: [
        { key: "name", label: "资料名称", required: true },
        { key: "kind", label: "资料类型", options: matTypes },
        { key: "url", label: "链接（https:// 或 http://）", required: true },
        { key: "note", label: "用途、来源、授权或版本说明", area: true },
      ],
      submit: "添加资料",
      onSubmit: (v) => {
        if (!safeUrl(v.url)) {
          setToast("请输入有效的 http 或 https 链接");
          return;
        }
        updateLesson((l) =>
          l.materials.push({
            id: uid(),
            name: v.name,
            kind: v.kind,
            url: v.url,
            note: v.note,
            date: today(),
          }),
        );
      },
    });
  const fileUpload = async (
    files: FileList | File[] | null,
    destination?: string,
  ) => {
    if (!ready || !files || !files.length || (!lesson && !destination)) return;
    setUploading(true);
    const lessonAtStart = destination || lesson.id;
    for (const file of Array.from(files)) {
      try {
        const v = await storeFile(file);
        const kind = /\.pptx?$/i.test(file.name)
          ? "PPT"
          : /\.md$/i.test(file.name)
            ? "替换用 Markdown"
            : "素材";
        const entry = {
          key: scope.current + "attachment:" + v.id,
          title: file.name,
          lessonId: lessonAtStart,
          material: {
            id: uid(),
            fileId: v.id,
            name: v.name,
            size: v.size,
            kind,
            note: "",
            date: today(),
          },
        };
        local(entry.key, entry);
        links((old) => [entry, ...old]);
        update((d) => {
          const item = d.chapters
            .flatMap((c) => c.lessons)
            .find((l) => l.id === lessonAtStart);
          if (item) {
            item.materials.push(entry.material);
            item.edited = Date.now();
          }
        });
        setToast("文件已添加，待保存资料记录 · " + file.name);
      } catch (e) {
        setToast("添加失败：" + String(e));
      }
    }
    setUploading(false);
    if (uploadRef.current) uploadRef.current.value = "";
  };
  const editMaterial = (m: Material) =>
    setDialog({
      title: "编辑资料信息",
      inputs: [
        { key: "name", label: "资料名称", value: m.name, required: true },
        { key: "kind", label: "资料类型", options: matTypes, value: m.kind },
        {
          key: "note",
          label: "用途、来源、授权或版本说明",
          area: true,
          value: m.note,
        },
        ...(m.url
          ? [{ key: "url", label: "资料链接", value: m.url, required: true }]
          : []),
      ],
      submit: "保存",
      onSubmit: (v) => {
        if (v.url && !safeUrl(v.url)) {
          setToast("链接无效");
          return;
        }
        updateLesson((l) => {
          const x = l.materials.find((x) => x.id === m.id);
          if (x) Object.assign(x, v);
        });
      },
    });
  const addTask = (t?: Task) =>
    setDialog({
      title: t ? "编辑任务" : "新建任务",
      inputs: [
        { key: "name", label: "任务名称", required: true, value: t?.name },
        {
          key: "type",
          label: "任务类型",
          options: ["备课", "课堂活动", "作业", "复习"],
          value: t?.type || "备课",
        },
        {
          key: "detail",
          label: "要求、完成标准或参考答案",
          area: true,
          value: t?.detail,
        },
      ],
      submit: "保存任务",
      onSubmit: (v) =>
        updateLesson((l) => {
          if (t) {
            const x = l.tasks.find((x) => x.id === t.id);
            if (x) Object.assign(x, v);
          } else
            l.tasks.push({
              id: uid(),
              name: v.name,
              type: v.type,
              detail: v.detail,
              done: false,
            });
        }),
    });
  const archive = () =>
    setDialog({
      title: "归档当前备课",
      description:
        "保存教学设计、页面、概念计划、任务、手记、授课清单和附件引用。外部链接内容可能变化。",
      inputs: [
        {
          key: "name",
          label: "版本名称",
          required: true,
          value: "v" + ((lesson?.versions.length || 0) + 1) + ".0",
        },
        {
          key: "note",
          label: "修改缘由与本次变更",
          area: true,
          required: true,
        },
      ],
      submit: "保存版本快照",
      onSubmit: (v) => {
        updateLesson((l) =>
          l.versions.unshift({
            id: uid(),
            name: v.name,
            date: stamp(),
            note: v.note,
            title: l.title,
            type: l.type,
            goal: l.goal,
            design: l.design,
            tasks: clone(l.tasks),
            runs: clone(l.runs || []),
            notes: clone(l.notes || []),
            aims: clone(l.aims || []),
            demos: clone(l.demos || []),
            boards: clone(l.boards || []),
            reviews: clone(l.reviews || []),
            passages: clone(l.passages || []),
            pageSources: clone(l.pageSources || {}),
            frozen: clone(enabled(data, l)),
            accepted: clone(l.accepted || {}),
            plan: clone(l.plan || init(l)),
            slides: clone(l.slides),
            materials: clone(l.materials),
          }),
        );
        setToast("版本快照已保存");
        setTab("versions");
      },
    });
  const editPrinciple = (id?: string) => {
    const p = data.principles.find((p) => p.id === id);
    setDialog({
      title: p ? "修订通用教学原则" : "新增通用教学原则",
      inputs: [
        { key: "title", label: "原则名称", required: true, value: p?.title },
        {
          key: "detail",
          label: "规范与实施要求",
          required: true,
          value: p?.detail,
          area: true,
        },
      ],
      submit: "保存原则",
      onSubmit: (v) =>
        update((d) => {
          if (p) {
            const x = d.principles.find((x) => x.id === id);
            if (x) Object.assign(x, v);
          } else
            d.principles.push({ id: uid(), title: v.title, detail: v.detail });
        }),
    });
  };
  const makeTemplate = () => {
    const title = templateTitle.trim(),
      c =
        data.chapters.find((c) => c.id === templateChapter) || data.chapters[0];
    if (!title || !c) {
      setToast("请填写课时名称并选择所属章节。");
      return;
    }
    const id = uid(),
      review = templateType === "复习课";
    const names = review
      ? [
          "回顾核心问题",
          "诊断误区与证据解释",
          "重构知识网络",
          "迁移应用与规范作答",
          "后设反思和拓展",
        ]
      : [
          "情境问题与导入",
          "核心概念与证据推理",
          "知识框架与问题回扣",
          "实践练习与规范作答",
          "后继复习与适时拓展",
        ];
    const selected = data.experiences.filter(
      (e) => !e.trash && templateExperience.includes(e.id),
    );
    const slides = phases.map((p, i) => ({
      ...blankSlide(p, names[i]),
      task: (review
        ? [
            "提取前课核心问题并诊断先备知识。",
            "依据教材梳理核心关系，分析典型误区。",
            "将分散知识组织为可用于推理的网络。",
            "用变式题与实验情境检验迁移。",
            "回看知识的证据基础并选择性拓展。",
          ]
        : [
            "以真实情境提出本课可回答的问题。",
            "依照教材与课标由浅入深，建立概念、过程及证据关系。",
            "回扣导入问题，梳理核心知识关系。",
            "落实基础练习，并指导证据推理与规范作答。",
            "在复习或后继课时适当补充科学史、哲学及前沿进展。",
          ])[i],
      interaction: prompts(review)[i],
      answer: "待填写：预期答案、典型误区与规范表达。",
      notes:
        "先标注本页的新概念和复用概念，再设置辨析问题，结合学生作答决定是否继续。具体教材依据与考点须逐项核实。",
    }));
    update((d) => {
      const ch = d.chapters.find((x) => x.id === c.id);
      ch?.lessons.push({
        id,
        title,
        type: templateType,
        goal: templateGoal,
        design:
          "基于通用教学原则生成的课时骨架。请补充本课特有设计、例证及教材依据。\n本课如何让学生更自由地求真、关心生命或承担责任？这一目的改变了我的哪项选择？\n学生独立能做什么？经何种帮助能再做什么？哪一步必须由学生完成？\n何时撤去提示？如何用独立变式和后续任务检验理解？\n\n继承的通用原则：\n" +
          d.principles.map((p) => p.title + "： " + p.detail).join("\n") +
          "\n\n选用的教学经验：\n" +
          (selected.map((e) => e.title + "： " + e.detail).join("\n") ||
            "尚未选用具体经验。"),
        slides,
        materials: [],
        tasks: [
          {
            id: uid(),
            name: "核对教材、课标与等级考依据",
            type: "备课",
            done: false,
            detail: "记录版本、页码和对应条目。",
          },
          {
            id: uid(),
            name: "逐页补足教学语言、问题与答案",
            type: "备课",
            done: false,
            detail: "复核重点难点与推理链。",
          },
          {
            id: uid(),
            name: "检验学生能否独立判断",
            type: "备课",
            done: false,
            detail:
              "准备一道无提示变式。课后对照学生的初答与修订，记录哪条证据促成了改变，下一课应保留或撤去哪项帮助。",
          },
        ],
        versions: [],
      });
    });
    openLesson(id, "slides");
    setTemplateTitle("");
    setTemplateGoal("");
    setTemplateExperience([]);
    setToast("已生成可编辑的课时模板");
  };
  const lessonMarkdown = () => {
    if (!lesson) return;
    const md =
      "# " +
      lesson.title +
      "\n\n## 本课目标\n" +
      lesson.goal +
      "\n\n## 本课特有教学设计\n" +
      lesson.design +
      "\n\n" +
      lesson.slides
        .map(
          (s, i) =>
            "## 第 " +
            (i + 1) +
            " 页 · " +
            s.title +
            "\n\n教学环节：" +
            s.phase +
            "  \n修改状态：" +
            s.status +
            "\n\n" +
            fields
              .map(
                (f) => "### " + f.label + "\n" + (s[f.key] || "待补充") + "\n",
              )
              .join("\n"),
        )
        .join("\n");
    download(lesson.title + "_逐页教学设计.md", md);
  };
  const exportData = () =>
    download(
      "生物学教学工作台备份.json",
      JSON.stringify(data, null, 2),
      "application/json",
    );
  const importData = async (file: File | undefined) => {
    if (!file || !ready) return;
    try {
      const v = JSON.parse(await file.text());
      if (
        !Array.isArray(v.chapters) ||
        !Array.isArray(v.principles) ||
        !Array.isArray(v.experiences) ||
        !v.chapters.every(
          (c: any) =>
            typeof c.id === "string" &&
            typeof c.title === "string" &&
            Array.isArray(c.lessons) &&
            c.lessons.every(
              (l: any) =>
                typeof l.id === "string" &&
                typeof l.title === "string" &&
                Array.isArray(l.slides) &&
                Array.isArray(l.materials) &&
                Array.isArray(l.tasks) &&
                Array.isArray(l.versions),
            ),
        )
      )
        throw new Error("不是有效的工作台备份");
      checkBackup(v);
      checkExtras(v);
      for (const c of v.chapters)
        for (const l of c.lessons)
          for (const row of [l, ...l.versions]) {
            validateReview(row);
            validateDemos(row);
            row.reviews?.forEach(verifyTrace);
            validateBoards(row.boards);
          }
      if (
        confirm(
          "导入将替换当前工作台记录。确认后会先下载现有数据备份，再进行替换。",
        )
      ) {
        exportData();
        setData(inheritFoundations(v));
        setSaveState("有未保存修改");
        goto("home");
        setToast("已导入备份。仅能打开本浏览器当前站点已保存的附件");
      }
    } catch (e) {
      setToast(String(e));
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };
  const selectedSlides =
    lesson?.slides.filter(
      (s) =>
        (filter === "全部状态" || s.status === filter) &&
        (!query ||
          [s.title, s.phase, s.task, s.knowledge, s.focus, s.language]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase())),
    ) || [];
  const versionFor = (id: string) =>
    id === "current"
      ? {
          name: "当前工作稿",
          plan: lesson?.plan || (lesson ? init(lesson) : undefined),
          slides: lesson?.slides || [],
          materials: lesson?.materials || [],
        }
      : lesson?.versions.find((v) => v.id === id);
  const a = versionFor(compareA || lesson?.versions[0]?.id || ""),
    b = versionFor(compareB);
  const comparisons =
    a && b
      ? Array.from(
          new Set([...a.slides.map((s) => s.id), ...b.slides.map((s) => s.id)]),
        ).map((id) => {
          const old = a.slides.find((s) => s.id === id),
            now = b.slides.find((s) => s.id === id);
          const diffs: { label: string; old: string; now: string }[] =
            old && now
              ? [
                  { key: "title" as keyof Slide, label: "页面标题" },
                  { key: "phase" as keyof Slide, label: "教学环节" },
                  { key: "status" as keyof Slide, label: "修改状态" },
                  ...fields,
                ]
                  .filter((f) => old[f.key] !== now[f.key])
                  .map((f) => ({
                    label: f.label,
                    old: String(old[f.key]),
                    now: String(now[f.key]),
                  }))
              : [];
          if (old && now && a.plan && b.plan) {
            const from = (a.plan.pages[id] || []).join("、"),
              to = (b.plan.pages[id] || []).join("、");
            if (from !== to)
              diffs.push({ label: "概念标注", old: from, now: to });
            const u = a.plan.checks[id] || "",
              v = b.plan.checks[id] || "";
            if (u !== v) diffs.push({ label: "理解检查", old: u, now: v });
          }
          const oldPos = a.slides.findIndex((s) => s.id === id),
            newPos = b.slides.findIndex((s) => s.id === id);
          if (old && now && oldPos !== newPos)
            diffs.unshift({
              label: "页面顺序",
              old: String(oldPos + 1),
              now: String(newPos + 1),
            });
          return { id, old, now, diffs };
        })
      : [];
  const nav = (v: View, label: string, Icon: React.ComponentType<any>) => (
    <button
      className={"nav-item " + (view === v ? "active" : "")}
      onClick={() => goto(v)}
    >
      <Icon size={19} />
      <span>{label}</span>
    </button>
  );
  const plannerProps = {
    w: data,
    update,
    ask: setDialog,
    download,
    l: lesson,
    edit: updateLesson,
    manage: () => goto("notebook"),
    go: setTab,
    open: (id: string) => {
      const s = lesson.slides.find((x) => x.id === id);
      if (s) openSlide(s);
    },
  };
  const draftLabel = activeDraft.current?.stamp ? (
    <small className="draftstatus">
      {unsafe.current ? "尚未提交 · 本地暂存失败" : "尚未提交 · 本浏览器可恢复"}
    </small>
  ) : null;
  return (
    <div className="shell">
      <aside className={"sidebar " + (mobile ? "show" : "")}>
        <div className="brand">
          <div className="brand-icon">
            <Leaf size={30} />
          </div>
          <div>
            <strong>生物学教学</strong>
            <small>教学工作台</small>
          </div>
        </div>
        <div className="nav-group">
          {nav("desk", "继续工作", LayoutDashboard)}
          {nav("home", "课程与资料", FolderOpen)}
          {nav("principles", "通用教学原则", BookOpen)}
          {nav("notebook", "教学笔记本", BookOpen)}
          {nav("experience", "教学经验库", Lightbulb)}
          {nav("templates", "课时模板", Layers)}
          <ModelSettings nav />
        </div>
        <div className="side-section">
          <div className="side-title">
            课程目录{" "}
            <button title="新建章节" onClick={addChapter}>
              <Plus size={18} />
            </button>
          </div>
          {data.chapters.map((c) => (
            <div key={c.id} className="chapter">
              <div className="chapter-line">
                <button
                  className="chapter-name"
                  onClick={() =>
                    setCollapsed((old) =>
                      old.includes(c.id)
                        ? old.filter((x) => x !== c.id)
                        : [...old, c.id],
                    )
                  }
                >
                  {collapsed.includes(c.id) ? (
                    <ChevronRight size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                  <span>{chapterText(data, c.id)}</span>
                </button>
                <button
                  className="tiny"
                  title="编辑章节"
                  onClick={() => editChapter(c)}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  className="tiny"
                  title="新增课时"
                  onClick={() => addLesson(c.id)}
                >
                  <Plus size={15} />
                </button>
              </div>
              {!collapsed.includes(c.id) && (
                <div className="lesson-list">
                  {c.lessons.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => openLesson(l.id)}
                      className={
                        "lesson-link " +
                        (view === "lesson" && lesson?.id === l.id
                          ? "selected"
                          : "")
                      }
                    >
                      <PanelTop size={16} />
                      <span>{l.title}</span>
                    </button>
                  ))}
                  {!c.lessons.length && (
                    <button
                      className="lesson-link"
                      onClick={() => addLesson(c.id)}
                    >
                      <Plus size={15} />
                      新建课时
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          <button className="side-add" onClick={addChapter}>
            <Plus size={16} /> 新建章节
          </button>
        </div>
        <Fern />
        <div className="side-footer">
          <div className="avatar">
            <GraduationCap size={19} />
          </div>
          <div>
            <strong>个人备课空间</strong>
            <small>仅存于当前浏览器</small>
          </div>
        </div>
      </aside>
      {mobile && (
        <div className="mobile-mask" onClick={() => setMobile(false)} />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu iconbutton"
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            <button className="crumbhome" onClick={() => goto("desk")}>
              备课工作台
            </button>
            <ChevronRight size={16} />
            <b>
              {view === "lesson"
                ? chapter?.title
                : view === "desk"
                  ? "继续工作"
                  : view === "home"
                    ? "课程与资料"
                    : view === "principles"
                      ? "通用教学原则"
                      : view === "notebook"
                        ? "教学笔记本"
                        : view === "experience"
                          ? "教学经验库"
                          : "课时模板"}
            </b>
          </div>
          <div className="top-actions">
            <span
              className={
                "save-state " + (saveState.includes("失败") ? "danger" : "")
              }
            >
              {saveState === "已保存到本机" ? (
                <CheckCircle2 size={15} />
              ) : (
                <Clock3 size={15} />
              )}
              <span>{saveState}</span>
            </span>
            <Button kind="subtle" onClick={persist} disabled={!ready || saving}>
              <Save size={16} />
              <span>保存</span>
            </Button>
            <button
              title="导出工作台备份"
              className="iconbutton"
              onClick={exportData}
            >
              <Download size={19} />
            </button>
          </div>
        </header>
        <div className="content">
          {view === "desk" && (
            <>
              {attachments.map((a) => {
                const item = lessons.find(
                  (x) => x.lesson.id === a.lessonId,
                )?.lesson;
                return (
                  <div className="panel notebar" key={a.key}>
                    文件已添加，关联待保存 · {a.title}
                    <button
                      className="link"
                      disabled={saving}
                      onClick={() => {
                        if (
                          item?.materials.some(
                            (x) => x.fileId === a.material.fileId,
                          )
                        ) {
                          void persist();
                          return;
                        }
                        const dest = item || blank(a.title, "资料整理");
                        update((d) => {
                          if (!item) insertWork(d, dest);
                          const row = d.chapters
                            .flatMap((c) => c.lessons)
                            .find((l) => l.id === dest.id)!;
                          if (
                            !row.materials.some(
                              (m) => m.fileId === a.material.fileId,
                            )
                          )
                            row.materials.push(a.material);
                        });
                        openLesson(dest.id, "materials");
                      }}
                    >
                      {item ? "重新关联到 " + item.title : "存为独立资料"}
                    </button>
                  </div>
                );
              })}
              {pending.map((k) => (
                <div key={k} className="panel notebar">
                  检测到本浏览器未保存的备课副本。
                  <button
                    className="link"
                    onClick={() => {
                      const v = localStorage.getItem(k);
                      if (v)
                        download(
                          "未保存工作台.json",
                          JSON.stringify(JSON.parse(v).data, null, 2),
                          "application/json",
                        );
                      else setToast("副本已保存或已移除");
                    }}
                  >
                    下载核对
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      if (confirm("放弃这份本地副本？已保存记录不受影响。")) {
                        local(k);
                        setPending((a) => a.filter((x) => x !== k));
                      }
                    }}
                  >
                    放弃副本
                  </button>
                </div>
              ))}
              <Desk
                w={data}
                query={searchTerm}
                search={search}
                open={(h: Hit) => {
                  openLesson(h.l.id, h.tab);
                  setTarget(h.target || "");
                  if (h.kind.startsWith("课堂观察 · "))
                    focus(h.kind.slice("课堂观察 · ".length));
                  if (h.tab === "slides" && h.target) {
                    const s = h.l.slides.find((x) => x.id === h.target);
                    if (s) openSlide(s, h.l);
                  }
                  if (h.tab === "versions" && h.target) setCompareA(h.target);
                  if (h.target)
                    setTimeout(
                      () =>
                        document
                          .getElementById("row-" + h.target)
                          ?.scrollIntoView({ block: "center" }),
                      80,
                    );
                }}
                ask={setDialog}
                pin={(id) =>
                  update((d) => {
                    const l = d.chapters
                      .flatMap((x) => x.lessons)
                      .find((x) => x.id === id)!;
                    l.pinned = !l.pinned;
                  })
                }
                create={() => addLesson()}
                files={(files) => {
                  const list = Array.from(files),
                    l = blank(list[0].name.replace(/\.[^.]+$/, ""), "资料整理");
                  update((d) => insertWork(d, l));
                  openLesson(l.id, "materials");
                  void fileUpload(list, l.id);
                }}
                quick={quick}
                recent={recent}
                drafts={drafts}
                resume={resume}
                drop={(d) => {
                  if (confirm("永久放弃此草稿？")) drop(d);
                }}
                library={() => goto("home")}
                template={() => goto("templates")}
                ready={ready}
              />
            </>
          )}
          {view === "home" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">课程管理</div>
                  <h1>课程总览</h1>
                  <p>从课程框架到每一页课件，记录教学设计与持续改进。</p>
                </div>
                <div className="heading-actions">
                  <Button onClick={addChapter}>
                    <Plus size={18} /> 新建章节
                  </Button>
                  <Button
                    kind="primary"
                    onClick={() =>
                      data.chapters.length ? addLesson() : addChapter()
                    }
                  >
                    <Plus size={18} /> 新建课时
                  </Button>
                </div>
              </div>
              <div className="metrics">
                <div className="metric">
                  <div className="metric-icon teal">
                    <LibraryBig size={21} />
                  </div>
                  <span>课程章节</span>
                  <strong>{data.chapters.length}</strong>
                  <small>{lessons.length} 个课时</small>
                </div>
                <div className="metric">
                  <div className="metric-icon blue">
                    <PanelTop size={21} />
                  </div>
                  <span>课件页面</span>
                  <strong>{allSlides.length}</strong>
                  <small>全部课时页面</small>
                </div>
                <div className="metric">
                  <div className="metric-icon green">
                    <CheckCircle2 size={21} />
                  </div>
                  <span>已完成页面</span>
                  <strong>
                    {done}
                    <em> / {allSlides.length}</em>
                  </strong>
                  <small>
                    完成率{" "}
                    {allSlides.length
                      ? Math.round((done / allSlides.length) * 100)
                      : 0}
                    %
                  </small>
                </div>
                <div className="metric">
                  <div className="metric-icon amber">
                    <AlertCircle size={21} />
                  </div>
                  <span>需重写页面</span>
                  <strong>{rewrites}</strong>
                  <small>
                    {allSlides.filter((s) => s.status === "待审阅").length}{" "}
                    页待审阅
                  </small>
                </div>
              </div>
              <div className="home-grid">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>课程与课时</h2>
                      <p>按章节组织教学资料和逐页设计</p>
                    </div>
                    <div className="search">
                      <Search size={17} />
                      <input
                        placeholder="搜索课时"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  {data.chapters.map((c) => (
                    <div key={c.id} className="chapter-block">
                      <div className="chapter-heading">
                        <BookOpen size={18} />
                        <h3>{chapterText(data, c.id)}</h3>
                        <span>{c.lessons.length} 课时</span>
                        <button
                          title="新建课时"
                          className="iconbutton"
                          onClick={() => addLesson(c.id)}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                      {c.lessons
                        .filter(
                          (l) => !query || (c.title + l.title).includes(query),
                        )
                        .map((l) => {
                          const n = l.slides.length,
                            k = l.slides.filter(
                              (s) => s.status === "已完成",
                            ).length;
                          return (
                            <button
                              className="course-row"
                              key={l.id}
                              onClick={() => openLesson(l.id)}
                            >
                              <div className="course-icon">
                                <PanelTop size={22} />
                              </div>
                              <div className="course-info">
                                <strong>{l.title}</strong>
                                <span>
                                  {l.type} · {n} 页 · {l.versions.length} 个版本
                                  · {l.materials.length} 份资料
                                </span>
                              </div>
                              <div className="row-progress">
                                <div className="progress">
                                  <div
                                    style={{
                                      width: n ? (k / n) * 100 + "%" : "0%",
                                    }}
                                  />
                                </div>
                                <small>
                                  {k}/{n} 页
                                </small>
                              </div>
                              <ChevronRight size={18} />
                            </button>
                          );
                        })}
                      {!c.lessons.length && (
                        <div className="inline-empty">暂无课时</div>
                      )}
                    </div>
                  ))}
                </section>
                <section className="panel priorities">
                  <div className="panel-head">
                    <div>
                      <h2>审阅待办</h2>
                      <p>优先检查需重写与待审阅页面</p>
                    </div>
                    <ClipboardList size={20} />
                  </div>
                  {lessons
                    .flatMap(({ lesson: l }) =>
                      l.slides
                        .filter(
                          (s) => s.status === "需重写" || s.status === "待审阅",
                        )
                        .map((s) => ({ l, s })),
                    )
                    .sort(
                      (a, b) =>
                        Number(b.s.status === "需重写") -
                        Number(a.s.status === "需重写"),
                    )
                    .slice(0, 5)
                    .map(({ l, s }) => (
                      <button
                        key={s.id}
                        className="priority-row"
                        onClick={() => {
                          openLesson(l.id, "slides");
                          openSlide(s, l);
                        }}
                      >
                        <div>
                          <strong>{s.title}</strong>
                          <small>{l.title}</small>
                        </div>
                        <Badge value={s.status} />
                      </button>
                    ))}
                  {!allSlides.some((s) =>
                    ["需重写", "待审阅"].includes(s.status),
                  ) && (
                    <Empty
                      title="当前没有待审阅页面"
                      detail="继续新建课时或查看已完成内容。"
                    />
                  )}
                </section>
              </div>
              <div className="home-grid bottom-grid">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>教学规范与经验</h2>
                      <p>把有效的教学设计沉淀到下一课时</p>
                    </div>
                  </div>
                  <div className="quick-list">
                    <button onClick={() => goto("principles")}>
                      <BookOpen size={21} />
                      <div>
                        <strong>通用教学原则</strong>
                        <small>
                          {data.principles.length} 条规范 · 所有课时继承
                        </small>
                      </div>
                      <ChevronRight size={18} />
                    </button>
                    <button onClick={() => goto("experience")}>
                      <Lightbulb size={21} />
                      <div>
                        <strong>教学经验库</strong>
                        <small>
                          {data.experiences.length} 条经验 · 可迁移策略
                        </small>
                      </div>
                      <ChevronRight size={18} />
                    </button>
                    <button onClick={() => goto("templates")}>
                      <Layers size={21} />
                      <div>
                        <strong>新授与复习课模板</strong>
                        <small>根据原则和经验生成课时骨架</small>
                      </div>
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>数据管理</h2>
                      <p>资料与记录保存在当前浏览器，备份不含附件</p>
                    </div>
                  </div>
                  <div className="data-tools">
                    <Button onClick={exportData}>
                      <Download size={17} /> 导出记录备份
                    </Button>
                    <Button onClick={() => importRef.current?.click()}>
                      <Upload size={17} /> 导入记录备份
                    </Button>
                    <input
                      type="file"
                      accept=".json"
                      ref={importRef}
                      hidden
                      onChange={(e) => importData(e.target.files?.[0])}
                    />
                    <small>
                      JSON 备份包含教学记录与附件引用，不包含附件文件本身。
                    </small>
                  </div>
                </section>
              </div>
            </>
          )}
          {view === "lesson" && lesson && (
            <>
              <div className="page-heading lesson-heading">
                <div>
                  <div className="title-line">
                    <h1>{lesson.title}</h1>
                    <span className="type-tag">{lesson.type}</span>
                  </div>
                  <p>
                    {chapterText(data, chapter.id)} ·{" "}
                    {lesson.slides.length
                      ? lesson.slides.length + " 页记录"
                      : lesson.materials.length + " 份资料"}{" "}
                    · {lesson.versions.length} 个已归档版本
                  </p>
                </div>
                <div className="heading-actions">
                  <Button onClick={editLesson}>
                    <Edit3 size={17} /> 编辑课时
                  </Button>
                  <Button kind="primary" onClick={archive}>
                    <History size={17} /> 归档版本
                  </Button>
                </div>
              </div>
              {tab === "slides" && lesson.slides.length > 0 && (
                <div className="lesson-progress">
                  <div>
                    <strong>逐页审阅进度</strong>
                    <span>
                      {
                        lesson.slides.filter((s) => s.status === "已完成")
                          .length
                      }{" "}
                      / {lesson.slides.length} 页已完成
                    </span>
                  </div>
                  <div className="progress">
                    <div
                      style={{
                        width:
                          (lesson.slides.length
                            ? (lesson.slides.filter(
                                (s) => s.status === "已完成",
                              ).length /
                                lesson.slides.length) *
                              100
                            : 0) + "%",
                      }}
                    />
                  </div>
                  <div className="status-summary">
                    {statuses.map((s) => (
                      <span key={s}>
                        <Badge value={s} />
                        <b>
                          {lesson.slides.filter((x) => x.status === s).length}
                        </b>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <nav className="tabs">
                {(
                  [
                    ["overview", "备课设计", BookOpen],
                    ["materials", "资料", FolderOpen],
                    ["review", "依据审阅", Search],
                    ["produce", "制作物料", Layers],
                    ["slides", "逐页审阅", PanelTop],
                    ["runs", "授课清单", ClipboardList],
                    ["lab", "概念分析", ChartColumn],
                    ["tasks", "作业复习", ClipboardList],
                    ["versions", "版本", History],
                  ] as const
                ).map(([id, label, I]) => (
                  <button
                    key={id}
                    className={tab === id ? "active" : ""}
                    onClick={() => {
                      setTab(id);
                      setTarget("");
                      focus("");
                      setQuery("");
                      setFilter("全部状态");
                    }}
                  >
                    <I size={18} />
                    {label}
                  </button>
                ))}
              </nav>
              {tab === "lab" && (
                <Lab
                  draftRoot={scope.current}
                  drafts={drafts}
                  putDraft={savePart}
                  removeDraft={drop}
                  start={target}
                  focusGroup={focusGroup}
                  key={lesson.id}
                  l={lesson}
                  save={updateLesson}
                  ready={ready}
                  edit={openSlide}
                  experience={(title, detail) =>
                    setDialog({
                      title: "提炼教学经验",
                      inputs: [
                        {
                          key: "title",
                          label: "经验主题",
                          value: title,
                          required: true,
                        },
                        {
                          key: "detail",
                          label: "观察依据、适用情境与待检验的解释",
                          area: true,
                          value: detail,
                          required: true,
                        },
                      ],
                      submit: "写入经验库",
                      onSubmit: (v) =>
                        update((d) =>
                          d.experiences.unshift({
                            id: uid(),
                            title: v.title,
                            detail: v.detail,
                            lesson: lesson.title,
                            date: today(),
                          }),
                        ),
                    })
                  }
                />
              )}
              {tab === "runs" && (
                <Runs
                  key={lesson.id}
                  l={lesson}
                  edit={updateLesson}
                  recover={recovering.current || undefined}
                  ask={setDialog}
                  download={download}
                  start={target}
                />
              )}
              {tab === "review" && <Review key={lesson.id} {...plannerProps} />}
              {tab === "produce" && (
                <Production key={lesson.id} {...plannerProps} />
              )}
              {tab === "overview" && (
                <>
                  {" "}
                  <Planner key={lesson.id} {...plannerProps} />
                  <Notes
                    browse={(id) => {
                      goto("notebook");
                      book(id ? "n:" + lesson.id + ":" + id : "");
                    }}
                    editNote={(id) =>
                      writeEntry(data, update, setDialog, {
                        kind: "笔记",
                        id: "n:" + lesson.id + ":" + id,
                      })
                    }
                    l={lesson}
                    edit={updateLesson}
                    ask={setDialog}
                    go={setTab}
                  />
                  <div className="detail-grid">
                    <section className="panel">
                      <div className="panel-head">
                        <h2>教学目的与受众</h2>
                        <button
                          className="iconbutton"
                          title="编辑"
                          onClick={editLesson}
                        >
                          <Edit3 size={17} />
                        </button>
                      </div>
                      <div className="prose">
                        {lesson.goal ||
                          "可选填授课对象、希望学生达到的理解或适用的课程要求。"}
                      </div>
                    </section>
                    <section className="panel">
                      <div className="panel-head">
                        <h2>本次教学设计</h2>
                        <button
                          className="iconbutton"
                          title="编辑"
                          onClick={editLesson}
                        >
                          <Edit3 size={17} />
                        </button>
                      </div>
                      <div className="prose">
                        {lesson.design ||
                          "尚未填写。记录本课特有的情境、证据、重难点处理与后设拓展。"}{" "}
                      </div>
                    </section>
                  </div>
                  {lesson.slides.length > 0 && (
                    <section className="panel">
                      <div className="panel-head">
                        <div>
                          <h2>教学流程</h2>
                          <p>按照知识依赖与学生理解递进组织课时</p>
                        </div>
                        <Button kind="primary" onClick={() => setTab("slides")}>
                          逐页审阅
                        </Button>
                      </div>
                      <div className="timeline">
                        {phases.map((p, i) => (
                          <div className="phase" key={p}>
                            <div className="phase-order">{i + 1}</div>
                            <div>
                              <strong>{p}</strong>
                              {lesson.slides
                                .filter((s) => s.phase === p)
                                .map((s) => (
                                  <button
                                    key={s.id}
                                    onClick={() => {
                                      setTab("slides");
                                      openSlide(s);
                                    }}
                                  >
                                    {s.title}
                                  </button>
                                ))}
                              {!lesson.slides.some((s) => s.phase === p) && (
                                <small>待设计</small>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                  <section className="panel">
                    <div className="panel-head">
                      <div>
                        <h2>继承的通用教学原则</h2>
                        <p>与本课特有设计分开管理</p>
                      </div>
                      <Button onClick={() => goto("principles")}>
                        查看规范
                      </Button>
                    </div>
                    <div className="principle-mini">
                      {data.principles.map((p) => (
                        <div key={p.id}>
                          <CheckCircle2 size={17} />
                          {p.title}
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
              {tab === "slides" && (
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>逐页审阅</h2>
                      <p>每页记录任务、知识、依据、互动、语言和修改状态</p>
                    </div>
                    <div className="heading-actions">
                      <Button onClick={lessonMarkdown}>
                        <Download size={17} /> 导出 Markdown
                      </Button>
                      <Button
                        kind="primary"
                        onClick={() => openSlide(blankSlide())}
                      >
                        <Plus size={18} /> 添加页面
                      </Button>
                    </div>
                  </div>
                  <div className="table-controls">
                    <div className="search">
                      <Search size={17} />
                      <input
                        placeholder="搜索页面内容"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <select
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option>全部状态</option>
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <span className="muted">
                      {selectedSlides.length} / {lesson.slides.length} 页
                    </span>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>页码</th>
                          <th>页面与任务</th>
                          <th>教学环节</th>
                          <th>教材 / 考点</th>
                          <th>修改状态</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedSlides.map((s) => {
                          const i = lesson.slides.findIndex(
                            (x) => x.id === s.id,
                          );
                          return (
                            <tr key={s.id}>
                              <td className="page-index">
                                {String(i + 1).padStart(2, "0")}
                              </td>
                              <td className="slide-cell">
                                <button
                                  className="text-button"
                                  onClick={() => openSlide(s)}
                                >
                                  {s.title}
                                </button>
                                <small>{s.task || "待填写本页任务"}</small>
                              </td>
                              <td>
                                <span className="phase-tag">{s.phase}</span>
                              </td>
                              <td>
                                <span
                                  className={
                                    s.source.includes("待核对") ||
                                    s.exam.includes("待核对")
                                      ? "verify"
                                      : "muted"
                                  }
                                >
                                  {!s.source ||
                                  !s.exam ||
                                  s.source.includes("待核对") ||
                                  s.exam.includes("待核对")
                                    ? "待核对依据"
                                    : "已录入依据"}
                                </span>
                              </td>
                              <td>
                                <select
                                  aria-label="修改状态"
                                  className={
                                    "status-select " + statusClass(s.status)
                                  }
                                  value={s.status}
                                  onChange={(e) =>
                                    updateLesson((l) => {
                                      const x = l.slides.find(
                                        (x) => x.id === s.id,
                                      );
                                      if (x)
                                        x.status = e.target.value as Status;
                                    })
                                  }
                                >
                                  {statuses.map((s) => (
                                    <option key={s}>{s}</option>
                                  ))}
                                </select>
                              </td>
                              <td>
                                <div className="row-buttons">
                                  <button
                                    title="编辑页面"
                                    className="iconbutton"
                                    onClick={() => openSlide(s)}
                                  >
                                    <Edit3 size={17} />
                                  </button>
                                  <button
                                    title="上移"
                                    className="iconbutton"
                                    onClick={() => moveSlide(i, -1)}
                                    disabled={i === 0}
                                  >
                                    ↑
                                  </button>
                                  <button
                                    title="下移"
                                    className="iconbutton"
                                    onClick={() => moveSlide(i, 1)}
                                    disabled={i === lesson.slides.length - 1}
                                  >
                                    ↓
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!selectedSlides.length && (
                    <Empty
                      title="没有符合条件的页面"
                      detail="修改筛选条件或添加新页面。"
                    />
                  )}
                </section>
              )}
              {tab === "materials" && (
                <SlideTools
                  key={lesson.id}
                  {...plannerProps}
                  root={scope.current}
                />
              )}
              {tab === "materials" && (
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>课件与教学资料</h2>
                      <p>保存课件、替换用文本、素材及课堂配套资料</p>
                    </div>
                    <div className="heading-actions">
                      <Button onClick={addMaterialLink}>
                        <Link2 size={17} /> 添加链接
                      </Button>
                      <Button
                        kind="primary"
                        onClick={() => uploadRef.current?.click()}
                        disabled={uploading || !ready}
                      >
                        <Upload size={17} />
                        {uploading ? "正在添加…" : "添加文件"}
                      </Button>
                      <input
                        type="file"
                        multiple
                        ref={uploadRef}
                        hidden
                        onChange={(e) => fileUpload(e.target.files)}
                      />
                    </div>
                  </div>
                  <div className="material-filters">
                    {["全部", ...matTypes].map((k) => (
                      <button
                        key={k}
                        className={materialKind === k ? "selected" : ""}
                        onClick={() => setMaterialKind(k)}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div
                    className="file-drop"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (ready && !uploading) uploadRef.current?.click();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (ready && !uploading) uploadRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (ready && !uploading) fileUpload(e.dataTransfer.files);
                    }}
                  >
                    <Upload size={24} />
                    <strong>将文件拖放到此处，或点击添加</strong>
                    <span>
                      支持 PPT、Markdown、图片、PDF 等，每个文件不超过 50 MB
                    </span>
                  </div>
                  {lesson.materials
                    .filter(
                      (m) => materialKind === "全部" || m.kind === materialKind,
                    )
                    .map((m) => (
                      <div
                        className="material-row"
                        key={m.id}
                        id={"row-" + m.id}
                      >
                        <div className="file-icon">
                          <FileText size={22} />
                        </div>
                        <div className="course-info">
                          <strong>{m.name}</strong>
                          <small>
                            {m.kind} · {m.date}
                            {m.size
                              ? " · " +
                                (m.size / 1024 / 1024).toFixed(2) +
                                " MB"
                              : ""}
                          </small>
                          {m.note && <p>{m.note}</p>}
                        </div>
                        <div className="row-buttons">
                          {m.fileId ? (
                            <button
                              className="iconbutton"
                              title="下载附件"
                              onClick={() =>
                                void downloadFile(m.fileId!, m.name).catch(
                                  (e) => setToast(String(e)),
                                )
                              }
                            >
                              <Download size={19} />
                            </button>
                          ) : m.url && safeUrl(m.url) ? (
                            <a
                              className="iconbutton"
                              title="打开链接"
                              href={m.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Link2 size={19} />
                            </a>
                          ) : null}
                          <button
                            className="iconbutton"
                            title="编辑资料"
                            onClick={() => editMaterial(m)}
                          >
                            <Edit3 size={17} />
                          </button>
                          <button
                            className="iconbutton"
                            title="移除资料记录"
                            onClick={() => {
                              if (
                                confirm(
                                  "从当前课时移除该资料记录？历史版本引用保留。",
                                )
                              )
                                updateLesson(
                                  (l) =>
                                    (l.materials = l.materials.filter(
                                      (x) => x.id !== m.id,
                                    )),
                                );
                            }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    ))}
                  {!lesson.materials.filter(
                    (m) => materialKind === "全部" || m.kind === materialKind,
                  ).length && (
                    <Empty
                      title="暂无已登记的资料"
                      detail="实际教学文件尚未导入；请添加文件或登记已有链接。"
                    />
                  )}
                </section>
              )}
              {tab === "versions" && (
                <>
                  <section className="panel">
                    <div className="panel-head">
                      <div>
                        <h2>版本历史</h2>
                        <p>保存课件页面与资料的不可覆盖快照</p>
                      </div>
                      <Button kind="primary" onClick={archive}>
                        <Plus size={18} /> 归档当前版本
                      </Button>
                    </div>
                    {lesson.versions.length ? (
                      lesson.versions.map((v) => (
                        <div
                          className="material-row"
                          key={v.id}
                          id={"row-" + v.id}
                        >
                          <div className="file-icon">
                            <History size={22} />
                          </div>
                          <div className="course-info">
                            <strong>{v.name}</strong>
                            <small>
                              {v.date} · {v.slides.length} 页 ·{" "}
                              {
                                v.slides.filter((s) => s.status === "已完成")
                                  .length
                              }{" "}
                              页完成
                            </small>
                            <p>{v.note}</p>
                            <button
                              className="link"
                              onClick={() => {
                                if (
                                  !confirm(
                                    "将此快照恢复为独立副本？原备课保留。" +
                                      (v.tasks
                                        ? ""
                                        : "旧版本未记录的目标、手记和任务将留空。"),
                                  )
                                )
                                  return;
                                const copy: Lesson = {
                                  ...blank(
                                    (v.title || lesson.title) +
                                      " · " +
                                      v.name +
                                      " 副本",
                                    v.type || lesson.type,
                                  ),
                                  goal: v.goal || "",
                                  design: v.design || "",
                                  materials: v.materials,
                                  slides: v.slides,
                                  plan: v.plan,
                                  tasks: v.tasks || [],
                                  runs: v.runs || [],
                                  notes: v.notes || [],
                                  aims: v.aims || [],
                                  demos: v.demos || [],
                                  boards: v.boards || [],
                                  reviews: v.reviews || [],
                                  passages: v.passages || [],
                                  pageSources: v.pageSources || {},
                                  frozen: v.frozen || [],
                                  accepted: v.accepted || {},
                                };
                                update((d) => insertWork(d, clone(copy)));
                                openLesson(copy.id);
                              }}
                            >
                              恢复为独立副本
                            </button>
                            {v.materials.length > 0 && (
                              <div className="version-files">
                                {v.materials.map((m) =>
                                  m.fileId ? (
                                    <button
                                      key={m.id}
                                      onClick={() =>
                                        void downloadFile(
                                          m.fileId!,
                                          m.name,
                                        ).catch((e) => setToast(String(e)))
                                      }
                                    >
                                      <Download size={14} />
                                      {m.name}
                                    </button>
                                  ) : m.url && safeUrl(m.url) ? (
                                    <a
                                      key={m.id}
                                      href={m.url}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {m.name}
                                    </a>
                                  ) : (
                                    <span key={m.id} id={"row-" + m.id}>
                                      {m.name}
                                    </span>
                                  ),
                                )}
                              </div>
                            )}
                          </div>
                          <Button
                            onClick={() => {
                              setCompareA(v.id);
                              setCompareB("current");
                              setToast("已选择与当前工作稿比较");
                            }}
                          >
                            对比
                          </Button>
                        </div>
                      ))
                    ) : (
                      <Empty
                        title="暂未归档版本"
                        detail="建议先归档初始课件，再持续修改逐页记录，便于追踪变化。"
                        action={
                          <Button kind="primary" onClick={archive}>
                            保存第一个版本
                          </Button>
                        }
                      />
                    )}
                  </section>
                  {lesson.versions.length > 0 && (
                    <section className="panel">
                      <div className="panel-head">
                        <div>
                          <h2>逐页差异</h2>
                          <p>依据稳定页面标识比较新增、删除、顺序及字段变化</p>
                        </div>
                      </div>
                      <div className="compare-pickers">
                        <label>
                          基准版本
                          <select
                            value={compareA || lesson.versions[0].id}
                            onChange={(e) => setCompareA(e.target.value)}
                          >
                            <option value="current">当前工作稿</option>
                            {lesson.versions.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          对比版本
                          <select
                            value={compareB}
                            onChange={(e) => setCompareB(e.target.value)}
                          >
                            <option value="current">当前工作稿</option>
                            {lesson.versions.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="diff-stats">
                        <span>
                          新增 <b>{comparisons.filter((x) => !x.old).length}</b>
                        </span>
                        <span>
                          删除 <b>{comparisons.filter((x) => !x.now).length}</b>
                        </span>
                        <span>
                          修改{" "}
                          <b>
                            {comparisons.filter((x) => x.diffs.length).length}
                          </b>
                        </span>
                        <span>
                          未变{" "}
                          <b>
                            {
                              comparisons.filter(
                                (x) => x.old && x.now && !x.diffs.length,
                              ).length
                            }
                          </b>
                        </span>
                      </div>
                      {a && b && (
                        <div className="attachment-diff">
                          <h3>附件引用差异</h3>
                          <p>
                            新增：
                            {b.materials
                              .filter(
                                (m) => !a.materials.some((x) => x.id === m.id),
                              )
                              .map((m) => m.name)
                              .join("、") || "无"}{" "}
                            · 移除：
                            {a.materials
                              .filter(
                                (m) => !b.materials.some((x) => x.id === m.id),
                              )
                              .map((m) => m.name)
                              .join("、") || "无"}
                          </p>
                        </div>
                      )}
                      {comparisons.map((x) => (
                        <details className="diff-row" key={x.id}>
                          <summary>
                            <strong>{x.now?.title || x.old?.title}</strong>
                            <span
                              className={
                                "badge " +
                                (!x.old
                                  ? "done"
                                  : !x.now
                                    ? "rewrite"
                                    : x.diffs.length
                                      ? "working"
                                      : "pending")
                              }
                            >
                              {!x.old
                                ? "新增"
                                : !x.now
                                  ? "删除"
                                  : x.diffs.length
                                    ? x.diffs.length + " 项变更"
                                    : "未变化"}
                            </span>
                          </summary>
                          {x.old && x.now && x.diffs.length ? (
                            x.diffs.map((f) => (
                              <div className="diff-field" key={f.label}>
                                <h4>{f.label}</h4>
                                <div>
                                  <pre>{f.old || "（空）"}</pre>
                                  <pre>{f.now || "（空）"}</pre>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="prose">
                              {!x.old
                                ? "对比版本新增此页。"
                                : !x.now
                                  ? "对比版本删除此页。"
                                  : "页面内容及状态一致。"}
                            </div>
                          )}
                        </details>
                      ))}
                    </section>
                  )}
                </>
              )}
              {tab === "tasks" && (
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>教学任务</h2>
                      <p>跟踪备课、课堂活动、作业与复习安排</p>
                    </div>
                    <Button kind="primary" onClick={() => addTask()}>
                      <Plus size={18} /> 添加任务
                    </Button>
                  </div>
                  {["备课", "课堂活动", "作业", "复习"].map((type) => (
                    <div className="task-group" key={type}>
                      <h3>
                        {type}{" "}
                        <small>
                          {
                            lesson.tasks.filter(
                              (t) => t.type === type && t.done,
                            ).length
                          }
                          /{lesson.tasks.filter((t) => t.type === type).length}
                        </small>
                      </h3>
                      {lesson.tasks
                        .filter((t) => t.type === type)
                        .map((t) => (
                          <div
                            className="task-row"
                            key={t.id}
                            id={"row-" + t.id}
                          >
                            <input
                              aria-label="任务完成"
                              type="checkbox"
                              checked={t.done}
                              onChange={(e) =>
                                updateLesson((l) => {
                                  const x = l.tasks.find((x) => x.id === t.id);
                                  if (x) x.done = e.target.checked;
                                })
                              }
                            />
                            <div className={t.done ? "task-done" : ""}>
                              <strong>{t.name}</strong>
                              <p>{t.detail}</p>
                            </div>
                            <button
                              className="iconbutton"
                              title="编辑任务"
                              onClick={() => addTask(t)}
                            >
                              <Edit3 size={17} />
                            </button>
                            <button
                              className="iconbutton"
                              title="删除任务"
                              onClick={() => {
                                if (confirm("删除此任务？"))
                                  updateLesson(
                                    (l) =>
                                      (l.tasks = l.tasks.filter(
                                        (x) => x.id !== t.id,
                                      )),
                                  );
                              }}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        ))}
                      {!lesson.tasks.some((t) => t.type === type) && (
                        <div className="inline-empty">暂无任务</div>
                      )}
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
          {view === "principles" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">教学规范</div>
                  <h1>通用教学原则</h1>
                  <p>
                    教育目的统摄课程，教育生成指导教学。展开前两项可阅读哲学论证、教育学研究与原文出处。
                  </p>
                </div>
                <Button kind="primary" onClick={() => editPrinciple()}>
                  <Plus size={18} /> 新增原则
                </Button>
              </div>
              <div className="principles-grid">
                {data.principles.map((p) => (
                  <section className="principle-card" key={p.id}>
                    <div className="principle-card-title">
                      <div className="metric-icon teal">
                        <BookOpen size={20} />
                      </div>
                      <h2>{p.title}</h2>
                      <button
                        className="iconbutton"
                        title="编辑原则"
                        onClick={() => editPrinciple(p.id)}
                      >
                        <Edit3 size={17} />
                      </button>
                    </div>
                    <p>{p.detail}</p>
                    <button
                      className="link"
                      onClick={() =>
                        bind(
                          data,
                          update,
                          setDialog,
                          pages(data).find((x) => x.id === "p:" + p.id)!,
                        )
                      }
                    >
                      用于备课
                    </button>
                    <TeachingNotes principle={p} />
                  </section>
                ))}
              </div>
            </>
          )}
          {(view === "experience" || view === "notebook") && (
            <Notebook
              key={view + bookId}
              start={bookId}
              showExperiences={view === "experience"}
              w={data}
              update={update}
              ask={setDialog}
              download={download}
              go={(id) => openLesson(id)}
            />
          )}
          {view === "templates" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">教学设计</div>
                  <h1>课时模板</h1>
                  <p>将通用教学原则与选定经验转化为可编辑的课时骨架。</p>
                </div>
              </div>
              <div className="template-grid">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>生成课时</h2>
                      <p>创建新授课、复习课或其他课时</p>
                    </div>
                    <Sparkles size={21} />
                  </div>
                  <div className="form-body">
                    <label>
                      课时类型
                      <div className="segmented">
                        {types.map((t) => (
                          <button
                            key={t}
                            className={t === templateType ? "selected" : ""}
                            onClick={() => setTemplateType(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </label>
                    <label>
                      课时名称
                      <input
                        value={templateTitle}
                        onChange={(e) => setTemplateTitle(e.target.value)}
                        placeholder="填写课时名称"
                      />
                    </label>
                    <label>
                      所属章节
                      <select
                        value={
                          data.chapters.some((c) => c.id === templateChapter)
                            ? templateChapter
                            : data.chapters[0]?.id || ""
                        }
                        onChange={(e) => setTemplateChapter(e.target.value)}
                      >
                        {data.chapters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {chapterText(data, c.id)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      基础教学目标
                      <textarea
                        rows={4}
                        value={templateGoal}
                        onChange={(e) => setTemplateGoal(e.target.value)}
                        placeholder="学生应掌握哪些概念、方法与推理？"
                      />
                    </label>
                    <label>选择需要继承的课例经验</label>
                    {data.experiences
                      .filter((e) => !e.trash)
                      .map((e) => (
                        <label key={e.id} className="checkline">
                          <input
                            type="checkbox"
                            checked={templateExperience.includes(e.id)}
                            onChange={(v) =>
                              setTemplateExperience((old) =>
                                v.target.checked
                                  ? [...old, e.id]
                                  : old.filter((x) => x !== e.id),
                              )
                            }
                          />
                          <span>
                            <strong>{e.title}</strong>
                            <small>{e.detail}</small>
                          </span>
                        </label>
                      ))}
                    <Button kind="primary" onClick={makeTemplate}>
                      <Sparkles size={17} /> 生成可编辑课时
                    </Button>
                  </div>
                </section>
                <section className="panel template-preview">
                  <div className="panel-head">
                    <div>
                      <h2>模板预览</h2>
                      <p>{templateType} · 五个教学环节</p>
                    </div>
                  </div>
                  <div className="timeline vertical">
                    {phases.map((p, i) => (
                      <div className="phase" key={p}>
                        <div className="phase-order">{i + 1}</div>
                        <div>
                          <strong>{p}</strong>
                          <p>
                            {
                              (templateType === "复习课"
                                ? [
                                    "回顾核心问题，诊断先备知识",
                                    "重构概念、处理典型误区",
                                    "建立知识网络",
                                    "迁移应用与规范作答",
                                    "证据反思及后设补充",
                                  ]
                                : [
                                    "真实情境与核心问题",
                                    "核心概念、必要证据与推理",
                                    "梳理知识框架并回扣问题",
                                    "基础练习与规范答案",
                                    "后继复习、科学史及前沿补充",
                                  ])[i]
                            }
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="template-note">
                    <CheckCircle2 size={19} />
                    <div>
                      <strong>
                        自动继承 {data.principles.length} 条通用教学原则
                      </strong>
                      <p>
                        逐页预留教材原文、上海等级考、重点难点、互动提问及规范教学语言等字段。生成的是结构化骨架，不会虚构教材页码或考点依据。
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </main>
      {dialog && (
        <div className="modal-mask">
          <div
            role="dialog"
            aria-modal="true"
            className={"modal " + (dialog.large ? "large" : "")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{dialog.title}</h2>
                {dialog.description && <p>{dialog.description}</p>}
              </div>
              <button
                className="iconbutton"
                aria-label="关闭"
                onClick={closeDialog}
              >
                <X size={22} />
              </button>
            </div>
            <form
              onChange={(e) => {
                const fd = new FormData(e.currentTarget),
                  d = activeDraft.current;
                if (!d) return;
                const values = Object.fromEntries(
                  dialog.inputs.map((i) => [
                    i.key,
                    String(fd.get(i.key) || ""),
                  ]),
                );
                const form = dialog.inputs
                  .map(
                    (i) =>
                      i.labels?.[i.options?.indexOf(values[i.key]) ?? -1] ||
                      values[i.key],
                  )
                  .map(
                    (v, i) =>
                      v &&
                      (dialog.title === "恢复草稿内容"
                        ? v
                        : dialog.inputs[i].label + "　" + v),
                  )
                  .filter(Boolean)
                  .join("\n");
                keep({
                  ...d,
                  values,
                  form,
                  field: e.target.getAttribute("name") || "",
                  stamp: Date.now(),
                });
              }}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const v = Object.fromEntries(
                  dialog.inputs.map((i) => [
                    i.key,
                    String(fd.get(i.key) || "").trim(),
                  ]),
                );
                if (!ready) return;
                if (v.url && !safeUrl(v.url)) {
                  setToast("请填写有效的 HTTP 或 HTTPS 链接。");
                  return;
                }
                if (dialog.inputs.some((i) => i.required && !v[i.key])) {
                  setToast("请填写必填项。");
                  return;
                }
                dialog.onSubmit(v);
                finish(true);
              }}
            >
              <div className="form-body modal-body">
                {dialog.inputs.map((i) => (
                  <label key={i.key}>
                    <span>
                      {i.label}
                      {i.required && <span className="required"> *</span>}
                    </span>
                    {i.options ? (
                      <select
                        name={i.key}
                        defaultValue={i.value ?? i.options[0]}
                        required={i.required}
                      >
                        {i.options.map((o, j) => (
                          <option key={o} value={o}>
                            {i.labels?.[j] || o}
                          </option>
                        ))}
                      </select>
                    ) : i.area ? (
                      <textarea
                        name={i.key}
                        defaultValue={i.value}
                        rows={5}
                        required={i.required}
                        placeholder={i.placeholder}
                      />
                    ) : (
                      <input
                        name={i.key}
                        defaultValue={i.value}
                        required={i.required}
                        placeholder={i.placeholder}
                      />
                    )}
                  </label>
                ))}
              </div>
              <div className="modal-footer">
                {draftLabel}
                <Button onClick={closeDialog}>
                  {draftLabel ? "暂存并关闭" : "关闭"}
                </Button>
                <button className="button primary" type="submit">
                  {dialog.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {slideDraft && (
        <div className="modal-mask">
          <div
            role="dialog"
            aria-modal="true"
            className="modal slide-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>逐页教学设计</h2>
                <p>{lesson?.title}</p>
              </div>
              <button
                className="iconbutton"
                aria-label="关闭"
                onClick={closeDialog}
              >
                <X size={22} />
              </button>
            </div>
            <div className="form-body modal-body">
              <label>
                页面标题
                <input
                  name="title"
                  value={slideDraft.title}
                  onChange={(e) =>
                    slideChange((s) =>
                      s ? { ...s, title: e.target.value } : s,
                    )
                  }
                />
              </label>
              <div className="form-grid">
                <label>
                  教学环节
                  <select
                    name="phase"
                    value={slideDraft.phase}
                    onChange={(e) =>
                      slideChange((s) =>
                        s ? { ...s, phase: e.target.value } : s,
                      )
                    }
                  >
                    {phases.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  修改状态
                  <select
                    name="status"
                    value={slideDraft.status}
                    onChange={(e) =>
                      slideChange((s) =>
                        s ? { ...s, status: e.target.value as Status } : s,
                      )
                    }
                  >
                    {statuses.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>
              {lesson &&
                (() => {
                  const matches =
                    lesson.aims?.filter(
                      (a) =>
                        a.slide === slideDraft.id ||
                        a.pageIds?.includes(slideDraft.id),
                    ) || [];
                  const hints = enabled(data, lesson).filter((x) =>
                    ["审阅检查", "课堂提问", "教师讲稿"].includes(x.channel),
                  );
                  if (!matches.length && !hints.length) return null;
                  return (
                    <details className="inlineconcept" open>
                      <summary>
                        本页关联目标 {matches.length} · 可用做法 {hints.length}
                      </summary>
                      {matches.map((a) => (
                        <div key={a.id}>
                          <b>{a.goal}</b>
                          <p>
                            {[
                              a.standard,
                              a.assessment && "独立检验　" + a.assessment,
                              a.criteria && "判断依据　" + a.criteria,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      ))}
                      {hints.map((r) => {
                        const key =
                          r.channel === "审阅检查"
                            ? "notes"
                            : r.channel === "课堂提问"
                              ? "interaction"
                              : "language";
                        const used = slideDraft[key].includes(r.action);
                        return (
                          <div key={r.id}>
                            <strong>
                              {r.channel} · {r.title}
                            </strong>
                            <p>{r.action}</p>
                            {r.when && <p>适用条件　{r.when}</p>}
                            <button
                              type="button"
                              className="link"
                              disabled={used}
                              onClick={() =>
                                slideChange((s) =>
                                  s
                                    ? {
                                        ...s,
                                        [key]: [s[key], r.action]
                                          .filter(Boolean)
                                          .join("\n"),
                                      }
                                    : s,
                                )
                              }
                            >
                              {used
                                ? "已包含"
                                : key === "interaction"
                                  ? "追加到课堂问题"
                                  : key === "language"
                                    ? "追加到讲稿"
                                    : "追加到教师备注"}
                            </button>
                          </div>
                        );
                      })}
                    </details>
                  );
                })()}
              {fields.map((f) => (
                <label key={f.key}>
                  {f.label}
                  <textarea
                    rows={f.key === "language" ? 5 : 3}
                    placeholder={f.hint}
                    name={f.key}
                    value={slideDraft[f.key]}
                    onChange={(e) =>
                      slideChange((s) =>
                        s ? { ...s, [f.key]: e.target.value } : s,
                      )
                    }
                  />
                </label>
              ))}
              {lesson &&
                (() => {
                  const p = lesson.plan || init(lesson),
                    names = p.pages[slideDraft.id] || [],
                    g =
                      p.groups.find((x) => x.name === focusGroup) ||
                      p.groups[0];
                  return (
                    <details className="inlineconcept">
                      <summary>
                        概念与先备提示 ·{" "}
                        {names.length ? names.join("、") : "暂未标注"}
                      </summary>
                      <p>
                        {g?.name} · 尚待核实能否解释的概念　
                        {names
                          .filter((n) => g?.levels[n] !== "能解释")
                          .join("、") || "无记录"}
                      </p>
                      {p.checks[slideDraft.id] && (
                        <p>
                          独立检查　{p.checks[slideDraft.id]}
                          <br />
                          配套答案　{plannedAnswer(p, slideDraft) || "尚未填写"}
                        </p>
                      )}
                      <small>
                        已有标注只表示教学安排。请结合学生的独立解释判断，必要时再提供提示。
                      </small>
                      <button
                        type="button"
                        className="link"
                        disabled={!slideDraft.title.trim()}
                        onClick={() => {
                          if (!slideSave()) return;
                          setTarget(slideDraft.id);
                          focus("");
                          setTab("lab");
                        }}
                      >
                        保存并在概念分析中查看
                      </button>
                    </details>
                  );
                })()}
            </div>
            <div className="modal-footer">
              {lesson?.slides.some((s) => s.id === slideDraft.id) && (
                <button
                  className="button danger"
                  onClick={() => deleteSlide(slideDraft.id)}
                >
                  <Trash2 size={16} /> 删除本页
                </button>
              )}
              <div className="spacer" />
              {draftLabel}
              <Button onClick={closeDialog}>
                {draftLabel ? "暂存并关闭" : "关闭"}
              </Button>
              <Button
                kind="primary"
                onClick={slideSave}
                disabled={!slideDraft.title.trim()}
              >
                <Save size={17} /> 保存页面
              </Button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button className="iconbutton" onClick={() => setToast("")}>
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
