import { getFile } from "./storage";
export async function readAttachment(id: string) {
  const f = await getFile(id);
  if (!f) throw Error("附件未保存在当前浏览器，请使用本机原件。");
  return f;
}
