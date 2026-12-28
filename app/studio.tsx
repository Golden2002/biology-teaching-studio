import {
  loadWorkspace,
  saveWorkspace,
  storeFile,
  downloadFile,
} from "./storage";
import { TeachingNotes, prompts } from "./teaching-notes";
import Fern from "./fern";
import Lab from "./lab";
import { init } from "./analysis";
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

type View = "home" | "lesson" | "principles" | "experience" | "templates";
type Tab = "lab" | "overview" | "slides" | "materials" | "versions" | "tasks";
type DialogInput = {
  key: string;
  label: string;
  value?: string;
  options?: string[];
  area?: boolean;
  required?: boolean;
  placeholder?: string;
};
type Dialog = {
  title: string;
  description?: string;
  inputs: DialogInput[];
  submit: string;
  onSubmit: (v: Record<string, string>) => void;
  large?: boolean;
};
const types = ["新授课", "复习课", "实验课", "习题课"];
const matTypes = [
  "PPT",
  "替换用 Markdown",
  "素材",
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
  const [view, setView] = useState<View>("lesson");
  const [tab, setTab] = useState<Tab>("lab");
  const [lessonId, setLessonId] = useState("l1");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("全部状态");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [slideDraft, setSlideDraft] = useState<Slide | null>(null);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState("正在连接本地…");
  const [uploading, setUploading] = useState(false);
  const [materialKind, setMaterialKind] = useState("全部");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("current");
  const [templateType, setTemplateType] = useState("新授课");
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateGoal, setTemplateGoal] = useState("");
  const [templateChapter, setTemplateChapter] = useState("c1");
  const [templateExperience, setTemplateExperience] = useState<string[]>([]);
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
        if (!w.chapters.some((c: Chapter) => c.lessons.length)) setView("home");
        setData(w);
        latest.current = w;
        savedData.current = v.data || null;
        setSaveState(
          w !== v.data && v.data
            ? "正在补充通用原则"
            : v.data
              ? "已同步本地"
              : "初始示例，待保存",
        );
        setReady(true);
      })
      .catch((e) => {
        if (active) {
          setSaveState("未连接 · 只读");
          setToast(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  const persist = async () => {
    if (!ready || lock.current || savedData.current === latest.current) return;
    lock.current = true;
    setSaving(true);
    setSaveState("正在保存…");
    const snapshot = latest.current;
    try {
      revision.current = await saveWorkspace(snapshot, revision.current);
      savedData.current = snapshot;
      failed.current = null;
      setSaveState(latest.current === snapshot ? "已同步本地" : "有未保存修改");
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
      if (ready && savedData.current !== latest.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [ready]);
  const lessons = data.chapters.flatMap((c) =>
    c.lessons.map((l) => ({ chapter: c, lesson: l })),
  );
  const current = lessons.find((x) => x.lesson.id === lessonId) || lessons[0];
  const lesson = current?.lesson;
  const chapter = current?.chapter;
  const allSlides = lessons.flatMap((x) => x.lesson.slides);
  const done = allSlides.filter((s) => s.status === "已完成").length;
  const rewrites = allSlides.filter((s) => s.status === "需重写").length;
  const openLesson = (id: string, t: Tab = "lab") => {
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
    setView(v);
    setMobile(false);
    setQuery("");
  };
  const update = (fn: (d: Workspace) => void) => {
    if (!ready) {
      setToast("本地数据尚未连接，暂不能修改。");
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
      if (l) fn(l);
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
  const addLesson = (cId?: string) =>
    setDialog({
      title: "新建课时",
      inputs: [
        {
          key: "chapter",
          label: "所属章节",
          options: data.chapters.map((c) => c.title),
          value: data.chapters.find((c) => c.id === cId)?.title,
          required: true,
        },
        { key: "title", label: "课时名称", required: true },
        { key: "type", label: "课时类型", options: types, value: "新授课" },
        { key: "goal", label: "基础教学目标", area: true },
      ],
      submit: "创建课时",
      onSubmit: (v) => {
        const id = uid();
        update((d) => {
          const c = d.chapters.find((c) => c.title === v.chapter);
          if (c)
            c.lessons.push({
              id,
              title: v.title,
              type: v.type,
              goal: v.goal,
              design: "",
              slides: phases.map((p) => blankSlide(p, p)),
              materials: [],
              tasks: [],
              versions: [],
            });
        });
        openLesson(id, "slides");
      },
    });
  const editLesson = () => {
    if (!lesson) return;
    setDialog({
      title: "编辑课时设计",
      large: true,
      inputs: [
        {
          key: "title",
          label: "课时名称",
          required: true,
          value: lesson.title,
        },
        { key: "type", label: "课时类型", options: types, value: lesson.type },
        { key: "goal", label: "基础教学目标", value: lesson.goal, area: true },
        {
          key: "design",
          label: "本课特有教学设计",
          value: lesson.design,
          area: true,
        },
      ],
      submit: "保存课时设计",
      onSubmit: (v) => updateLesson((l) => Object.assign(l, v)),
    });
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
  const closeDialog = () => setDialog(null);
  const openSlide = (s: Slide) => setSlideDraft(clone(s));
  const slideSave = () => {
    if (!slideDraft || !slideDraft.title.trim()) return;
    updateLesson((l) => {
      l.plan ??= init(l);
      const i = l.slides.findIndex((s) => s.id === slideDraft.id);
      if (i < 0) l.slides.push(slideDraft);
      else l.slides[i] = slideDraft;
    });
    setSlideDraft(null);
    setToast("页面记录已更新");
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
      setSlideDraft(null);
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
  const fileUpload = async (files: FileList | null) => {
    if (!files || !files.length || !lesson) return;
    setUploading(true);
    const lessonAtStart = lesson.id;
    for (const file of Array.from(files)) {
      try {
        const v = await storeFile(file);
        const kind = /\.pptx?$/i.test(file.name)
          ? "PPT"
          : /\.md$/i.test(file.name)
            ? "替换用 Markdown"
            : "素材";
        update((d) => {
          const l = d.chapters
            .flatMap((c) => c.lessons)
            .find((l) => l.id === lessonAtStart);
          l?.materials.push({
            id: uid(),
            fileId: v.id,
            name: v.name,
            size: v.size,
            kind,
            note: "",
            date: today(),
          });
        });
        setToast("已上传 " + file.name);
      } catch (e) {
        setToast("上传失败：" + String(e));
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
      title: "归档当前课件版本",
      description:
        "归档会保存当前全部页面设计、状态与附件引用，之后的修改不会覆盖该版本。",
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
  const editExperience = (id?: string) => {
    const e = data.experiences.find((e) => e.id === id);
    setDialog({
      title: e ? "修改教学经验" : "记录教学经验",
      inputs: [
        { key: "title", label: "经验主题", required: true, value: e?.title },
        {
          key: "lesson",
          label: "来源课时 / 适用情境",
          value: e?.lesson || lesson?.title,
        },
        {
          key: "detail",
          label: "经验、证据、适用边界与改进方法",
          required: true,
          area: true,
          value: e?.detail,
        },
      ],
      submit: "保存经验",
      onSubmit: (v) =>
        update((d) => {
          if (e) {
            const x = d.experiences.find((x) => x.id === id);
            if (x) Object.assign(x, v);
          } else
            d.experiences.unshift({
              id: uid(),
              title: v.title,
              lesson: v.lesson,
              detail: v.detail,
              date: today(),
            });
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
    const selected = data.experiences.filter((e) =>
      templateExperience.includes(e.id),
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
      "高中生物学_教学工作台备份.json",
      JSON.stringify(data, null, 2),
      "application/json",
    );
  const importData = async (file: File | undefined) => {
    if (!file) return;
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
      if (confirm("导入会替换当前工作台记录，请确认已经备份现有数据。")) {
        setData(inheritFoundations(v));
        setSaveState("有未保存修改");
        goto("home");
        setToast("已导入备份；仅能下载此浏览器中已保存的附件");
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
  return (
    <div className="shell">
      <aside className={"sidebar " + (mobile ? "show" : "")}>
        <div className="brand">
          <div className="brand-icon">
            <Leaf size={30} />
          </div>
          <div>
            <strong>高中生物学</strong>
            <small>教学工作台</small>
          </div>
        </div>
        <div className="nav-group">
          {lesson && (
            <button
              className={
                "nav-item " +
                (view === "lesson" && tab === "lab" ? "active" : "")
              }
              onClick={() => openLesson(lesson.id, "lab")}
            >
              <ChartColumn size={19} />
              概念备课
            </button>
          )}
          {nav("home", "课程总览", LayoutDashboard)}
          {nav("principles", "通用教学原则", BookOpen)}
          {nav("experience", "教学经验库", Lightbulb)}
          {nav("templates", "课时模板", Layers)}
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
                  <span>{c.title}</span>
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
            <small>仅本人可访问</small>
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
            <button className="crumbhome" onClick={() => goto("home")}>
              课程总览
            </button>
            <ChevronRight size={16} />
            <b>
              {view === "lesson"
                ? chapter?.title
                : view === "home"
                  ? "课程总览"
                  : view === "principles"
                    ? "通用教学原则"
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
              {saveState === "已同步本地" ? (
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
                        <h3>{c.title}</h3>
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
                          openSlide(s);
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
                      <p>
                        记录与附件仅保存在当前浏览器，清除站点数据会删除全部内容。
                      </p>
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
                    {chapter?.title} · {lesson.slides.length} 页课件 ·{" "}
                    {lesson.versions.length} 个已归档版本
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
              {tab !== "lab" && (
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
                    ["lab", "概念备课", ChartColumn],
                    ["overview", "课时设计", BookOpen],
                    ["slides", "逐页审阅", PanelTop],
                    ["materials", "课件与素材", FolderOpen],
                    ["versions", "版本对比", History],
                    ["tasks", "作业与复习", ClipboardList],
                  ] as const
                ).map(([id, label, I]) => (
                  <button
                    key={id}
                    className={tab === id ? "active" : ""}
                    onClick={() => {
                      setTab(id);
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
              {tab === "overview" && (
                <>
                  <div className="detail-grid">
                    <section className="panel">
                      <div className="panel-head">
                        <h2>基础教学目标</h2>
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
                          "尚未填写。请明确本课学生应达成的基础教学目标。"}
                      </div>
                    </section>
                    <section className="panel">
                      <div className="panel-head">
                        <h2>本课特有教学设计</h2>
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
                        {uploading ? "正在上传…" : "上传文件"}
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
                    <strong>将文件拖放到此处，或点击上传</strong>
                    <span>
                      支持 PPT、Markdown、图片、PDF 等，每个文件不超过 50 MB
                    </span>
                  </div>
                  {lesson.materials
                    .filter(
                      (m) => materialKind === "全部" || m.kind === materialKind,
                    )
                    .map((m) => (
                      <div className="material-row" key={m.id}>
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
                            <a
                              className="iconbutton"
                              title="下载附件"
                              href="#"
                              onClick={(event) => {
                                event.preventDefault();
                                void downloadFile(m.fileId!, m.name).catch(
                                  (e) => setToast(String(e)),
                                );
                              }}
                            >
                              <Download size={19} />
                            </a>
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
                      detail="实际教学文件尚未导入；请上传文件或登记已有链接。"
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
                        <div className="material-row" key={v.id}>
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
                            {v.materials.length > 0 && (
                              <div className="version-files">
                                {v.materials.map((m) =>
                                  m.fileId ? (
                                    <a
                                      key={m.id}
                                      href="#"
                                      onClick={(event) => {
                                        event.preventDefault();
                                        void downloadFile(
                                          m.fileId!,
                                          m.name,
                                        ).catch((e) => setToast(String(e)));
                                      }}
                                    >
                                      <Download size={14} />
                                      {m.name}
                                    </a>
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
                                    <span key={m.id}>{m.name}</span>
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
                          <div className="task-row" key={t.id}>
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
                    <TeachingNotes principle={p} />
                  </section>
                ))}
              </div>
            </>
          )}
          {view === "experience" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">知识积累</div>
                  <h1>教学经验库</h1>
                  <p>记录教学实践中的有效策略、问题及其适用边界。</p>
                </div>
                <Button kind="primary" onClick={() => editExperience()}>
                  <Plus size={18} /> 记录经验
                </Button>
              </div>
              <section className="panel">
                {data.experiences.map((e) => (
                  <div className="experience-row" key={e.id}>
                    <div className="metric-icon amber">
                      <Lightbulb size={20} />
                    </div>
                    <div>
                      <h2>{e.title}</h2>
                      <small>
                        {e.lesson || "通用"} · {e.date}
                      </small>
                      <p>{e.detail}</p>
                    </div>
                    <button
                      className="iconbutton"
                      title="编辑经验"
                      onClick={() => editExperience(e.id)}
                    >
                      <Edit3 size={18} />
                    </button>
                    <button
                      className="iconbutton"
                      title="删除经验"
                      onClick={() => {
                        if (confirm("删除该经验？"))
                          update(
                            (d) =>
                              (d.experiences = d.experiences.filter(
                                (x) => x.id !== e.id,
                              )),
                          );
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </section>
            </>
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
                            {c.title}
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
                    {data.experiences.map((e) => (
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
        <div className="modal-mask" onClick={closeDialog}>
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
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const v = Object.fromEntries(
                  dialog.inputs.map((i) => [
                    i.key,
                    String(fd.get(i.key) || "").trim(),
                  ]),
                );
                dialog.onSubmit(v);
                closeDialog();
              }}
            >
              <div className="form-body modal-body">
                {dialog.inputs.map((i) => (
                  <label key={i.key}>
                    {i.label}
                    {i.required && <span className="required"> *</span>}
                    {i.options ? (
                      <select
                        name={i.key}
                        defaultValue={i.value || i.options[0]}
                        required={i.required}
                      >
                        {i.options.map((o) => (
                          <option key={o}>{o}</option>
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
                <Button onClick={closeDialog}>取消</Button>
                <button className="button primary" type="submit">
                  {dialog.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {slideDraft && (
        <div className="modal-mask" onClick={() => setSlideDraft(null)}>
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
                onClick={() => setSlideDraft(null)}
              >
                <X size={22} />
              </button>
            </div>
            <div className="form-body modal-body">
              <label>
                页面标题
                <input
                  value={slideDraft.title}
                  onChange={(e) =>
                    setSlideDraft((s) =>
                      s ? { ...s, title: e.target.value } : s,
                    )
                  }
                />
              </label>
              <div className="form-grid">
                <label>
                  教学环节
                  <select
                    value={slideDraft.phase}
                    onChange={(e) =>
                      setSlideDraft((s) =>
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
                    value={slideDraft.status}
                    onChange={(e) =>
                      setSlideDraft((s) =>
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
              {fields.map((f) => (
                <label key={f.key}>
                  {f.label}
                  <textarea
                    rows={f.key === "language" ? 5 : 3}
                    placeholder={f.hint}
                    value={slideDraft[f.key]}
                    onChange={(e) =>
                      setSlideDraft((s) =>
                        s ? { ...s, [f.key]: e.target.value } : s,
                      )
                    }
                  />
                </label>
              ))}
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
              <Button onClick={() => setSlideDraft(null)}>取消</Button>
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
