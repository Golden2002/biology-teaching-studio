import { parseDeck, unzip } from "./office";
export type Piece = { location: string; quote: string };
export type Parsed = {
  name: string;
  digest: string;
  pieces: Piece[];
  note: string;
};
export async function readEvidence(blob: Blob, name: string): Promise<Parsed> {
  if (blob.size > 50 * 1024 * 1024)
    throw Error("文件超过 50 MiB，请先截取所需章节。");
  const data = new Uint8Array(await blob.arrayBuffer());
  const pieces: Piece[] = [];
  let note = "",
    size = 0;
  const add = (loc: string, text: string) => {
    const t = text.trim();
    if ((size += t.length) > 3500000 || pieces.length > 24000)
      throw Error("文字过多，请分章节读取。");
    for (let i = 0; i < t.length;) {
      let end = Math.min(i + 700, t.length);
      if (end < t.length) {
        const cut = Math.max(
          t.lastIndexOf("。", end - 1),
          t.lastIndexOf("\n", end - 1),
          t.lastIndexOf(". ", end - 1),
        );
        if (cut > i + 340) end = cut + 1;
        if (/[\uD800-\uDBFF]/.test(t[end - 1])) end--;
      }
      const quote = t.slice(i, end).trim();
      if (quote)
        pieces.push({
          location:
            loc + (t.length > 700 ? " · 字符 " + (i + 1) + "–" + end : ""),
          quote,
        });
      i = end;
    }
  };
  if (/\.pptx$/i.test(name)) {
    const deck = await parseDeck(data, name);
    for (const p of deck.pages) {
      const groups = new Map<string, string[]>();
      for (const r of p.runs) {
        const obj = r.obj.split(" / 文本 ")[0];
        const rows = groups.get(obj) || [];
        rows.push(r.value);
        groups.set(obj, rows);
      }
      for (const [obj, rows] of groups)
        add(
          "第 " + p.no + " 页" + (p.hidden ? "（隐藏）" : "") + " · " + obj,
          rows.join(""),
        );
    }
    note = "按演示顺序列出普通文字对象。未提取备注、图像、动画和公式。";
  } else if (/\.docx$/i.test(name)) {
    const bytes = unzip(data)["word/document.xml"];
    if (!bytes) throw Error("未找到 Word 正文。");
    const txt = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/<!DOCTYPE|<!ENTITY/i.test(txt))
      throw Error("无法处理带实体声明的文档。");
    const xml = new DOMParser().parseFromString(txt, "application/xml");
    if (xml.querySelector("parsererror")) throw Error("正文结构异常。");
    const ns = xml.documentElement.namespaceURI!;
    Array.from(xml.getElementsByTagNameNS(ns, "p")).forEach((p, i) => {
      const words = Array.from(p.getElementsByTagNameNS(ns, "t")).filter(
        (t) => {
          let el = t.parentElement;
          while (el && el !== p) {
            if (["del", "moveFrom", "p"].includes(el.localName)) return false;
            el = el.parentElement;
          }
          return true;
        },
      );
      add("正文段落 " + (i + 1), words.map((t) => t.textContent).join(""));
    });
    note =
      "按 Word 正文 XML 段落编号，包含表格段落。请先在 Word 核对修订和隐藏文字。";
  } else if (/\.pdf$/i.test(name)) {
    const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const worker =
      await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    const task = pdf.getDocument({
      data: data.slice(),
      useWorkerFetch: false,
      disableFontFace: true,
      useWasm: false,
    });
    let blank = 0;
    try {
      const doc = await task.promise;
      if (doc.numPages > 650) throw Error("请先截取不超过 650 页的章节。");
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const words = (await page.getTextContent()).items
          .map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : ""))
          .join("");
        if (!words.trim()) blank++;
        add("PDF 第 " + i + " 页", words);
        page.cleanup();
      }
      note =
        "页码按 PDF 文件计。空白或无文字层 " +
        blank +
        " 页。阅读顺序、断行和字符可能偏差，请核对原页。";
    } finally {
      await task.destroy();
    }
  } else if (/\.(md|txt)$/i.test(name)) {
    new TextDecoder("utf-8", { fatal: true })
      .decode(data)
      .split(/\r?\n/)
      .forEach((t, i) => add("第 " + (i + 1) + " 行", t));
  } else throw Error("支持 PDF、PPTX、DOCX、TXT 和 Markdown。");
  if (!pieces.length)
    throw Error("没有可用正文。扫描件请先识别文字或手动摘录并填写页码。");
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  return { name, digest, pieces, note };
}
