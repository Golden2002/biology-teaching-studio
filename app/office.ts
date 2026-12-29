import { unzipSync, zipSync, strToU8 } from "fflate";
export function escapeXml(s: string) {
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))
    throw Error("含有不支持的控制字符，请清除后重试。");
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
export function word(text: string) {
  const blocks = text
    .split(/\r?\n/)
    .map((line) => {
      const size = line.startsWith("# ")
        ? 36
        : line.startsWith("## ")
          ? 28
          : 22;
      return (
        '<w:p><w:pPr><w:spacing w:after="85" w:line="345"/>' +
        (size > 22 ? "<w:keepNext/>" : "") +
        '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="等线"/>' +
        (size > 22 ? '<w:b/><w:color w:val="174D3E"/>' : "") +
        '<w:sz w:val="' +
        size +
        '"/></w:rPr><w:t xml:space="preserve">' +
        escapeXml(line.replace(/^#{1,2} /, "")) +
        "</w:t></w:r></w:p>"
      );
    })
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        blocks +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1250" w:bottom="1080" w:left="1250"/></w:sectPr></w:body></w:document>',
    ),
  });
}
export function saveBytes(name: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)])),
    a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export type RunText = {
  id: string;
  obj: string;
  value: string;
  begin: number;
  end: number;
};
export type PageText = {
  no: number;
  path: string;
  hidden: boolean;
  images: number;
  notes: boolean;
  runs: RunText[];
};
export type Deck = {
  files: Record<string, Uint8Array>;
  pages: PageText[];
  digest: string;
  name: string;
};
export type Patches = Record<string, { base: string; next: string }>;
const xml = (s: string) => {
  if (/<!DOCTYPE|<!ENTITY/i.test(s)) throw Error("不支持带实体声明的 XML。");
  const d = new DOMParser().parseFromString(s, "application/xml");
  if (d.getElementsByTagName("parsererror").length)
    throw Error("课件结构异常，停止读取。");
  return d;
};
const decode = (b: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(b);
const els = (d: Document | Element, n: string) =>
  Array.from(d.getElementsByTagNameNS("*", n));
function scan(s: string, path: string, no: number): PageText {
  const doc = xml(s);
  const nodes = els(doc, "t").filter(
    (t) => t.namespaceURI?.includes("drawingml") && t.textContent,
  );
  const ranges = [
    ...s.matchAll(/<([\w.-]+:)?t(?:\s[^<>]*?)?>([^<]+)<\/\1t\s*>/g),
  ];
  const runs: RunText[] = [];
  if (nodes.length !== ranges.length)
    throw Error("第 " + no + " 页含不支持的文本结构，无法可靠定位，未作改动。");
  nodes.forEach((el, i) => {
    const m = ranges[i],
      begin = m.index! + m[0].indexOf(">") + 1;
    const value = el.textContent || "";
    if (xml("<t>" + m[2] + "</t>").documentElement.textContent !== value)
      throw Error("文本位置不唯一，停止处理。");
    if (!value.trim() || el.parentElement?.localName !== "r") return;
    let shape = el.parentElement as Element | null;
    while (shape && !["sp", "graphicFrame", "cxnSp"].includes(shape.localName))
      shape = shape.parentElement;
    if (!shape) return;
    const tag = els(shape, "cNvPr")[0];
    runs.push({
      id: path + "#" + i,
      obj:
        (tag?.getAttribute("name") || "对象") +
        " · " +
        (tag?.getAttribute("id") || "?") +
        " / 文本 " +
        (i + 1),
      value,
      begin,
      end: begin + m[2].length,
    });
  });
  return {
    no,
    path,
    hidden: ["0", "false"].includes(
      doc.documentElement.getAttribute("show") || "",
    ),
    images: els(doc, "pic").length,
    notes: false,
    runs,
  };
}
export function unzip(bytes: Uint8Array) {
  if (bytes.length > 50 * 1024 * 1024)
    throw Error("请使用 50 MB 以内的 PPTX。");
  let total = 0,
    count = 0;
  const names = new Set<string>();
  return unzipSync(bytes, {
    filter: (f) => {
      const n = f.name;
      if (
        ++count > 5000 ||
        (total += f.originalSize) > 125829120 ||
        f.originalSize > 52428800 ||
        (/\.xml$/i.test(n) && f.originalSize > 6000000)
      )
        throw Error("解压规模过大，请将课件拆分后再试。");
      if (
        names.has(n) ||
        /(^|\/)(\.\.|__proto__|prototype|constructor)(\/|$)|^\/|\\|_xmlsignatures|vbaProject/i.test(
          n,
        )
      )
        throw Error("含重复路径、签名或宏，不能安全修订。");
      names.add(n);
      return true;
    },
  });
}
export async function parseDeck(
  bytes: Uint8Array,
  name: string,
): Promise<Deck> {
  const files = unzip(bytes);
  if (
    !files["ppt/presentation.xml"] ||
    !files["ppt/_rels/presentation.xml.rels"]
  )
    throw Error("请选择未加密的标准 PPTX 文件。");
  const refs = els(
    xml(decode(files["ppt/_rels/presentation.xml.rels"])),
    "Relationship",
  );
  const ids = els(xml(decode(files["ppt/presentation.xml"])), "sldId");
  if (!ids.length || ids.length > 500)
    throw Error("支持 1 到 500 页的标准 PPTX。");
  const pages = ids.map((n, i) => {
    const id = Array.from(n.attributes).find(
      (a) => a.localName === "id" && a.namespaceURI?.includes("relationships"),
    )?.value;
    const ref = refs.find(
      (x) =>
        id &&
        x.getAttribute("Id") === id &&
        x.getAttribute("Type")?.endsWith("/slide"),
    );
    const target = ref?.getAttribute("Target") || "";
    if (!/^(?:\/ppt\/)?slides\/slide\d+\.xml$/.test(target))
      throw Error("无法确认第 " + (i + 1) + " 页在演示文件中的位置。");
    const path = target.startsWith("/") ? target.slice(1) : "ppt/" + target;
    if (!files[path]) throw Error("缺少演示文稿中的页面。");
    const p = scan(decode(files[path]), path, i + 1);
    const rel = files[path.replace("slides/", "slides/_rels/") + ".rels"];
    p.notes = !!(rel && decode(rel).includes("/notesSlide"));
    return p;
  });
  if (new Set(pages.map((p) => p.path)).size !== pages.length)
    throw Error("页引用重复，不能可靠修订。");
  const digest = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  return { files, pages, digest, name };
}
export function revise(deck: Deck, patches: Patches) {
  const files = { ...deck.files };
  let applied = 0;
  for (const p of deck.pages) {
    const picked = p.runs.filter((r) => Object.hasOwn(patches, r.id));
    if (!picked.length) continue;
    let xmlText = decode(files[p.path]);
    const fresh = scan(xmlText, p.path, p.no);
    for (const r of picked.reverse()) {
      const patch = patches[r.id],
        now = fresh.runs.find((x) => x.id === r.id);
      if (
        !now ||
        now.begin !== r.begin ||
        now.end !== r.end ||
        now.value !== patch.base ||
        patch.base !== r.value
      )
        throw Error("第 " + p.no + " 页底稿已变。请在新稿中重新选择该对象。");
      if (!patch.next.trim() || /[\r\n]/.test(patch.next))
        throw Error("仅支持非空单行文本替换。");
      xmlText =
        xmlText.slice(0, r.begin) +
        escapeXml(patch.next) +
        xmlText.slice(r.end);
      applied++;
    }
    const reread = scan(xmlText, p.path, p.no);
    if (
      reread.runs.length !== p.runs.length ||
      reread.runs.some(
        (r, i) => r.value !== (patches[r.id]?.next ?? p.runs[i].value),
      )
    )
      throw Error("回读结果与预期不符，已停止导出。");
    files[p.path] = strToU8(xmlText);
  }
  if (!applied || applied !== Object.keys(patches).length)
    throw Error("找不到全部原对象，请重新核对底稿。");
  return zipSync(files, { level: 1 });
}
