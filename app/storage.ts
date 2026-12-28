// The workspace and attachments stay in this origin. No network adapter is needed.
import type { Workspace } from "./model";
type Snapshot = { data: Workspace | null; revision: number };
let connection: Promise<IDBDatabase> | undefined;
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("biology-teaching-studio", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("records");
        request.result.createObjectStore("files");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  return connection;
}
async function read<T>(store: string, key: string) {
  const db = await open();
  return new Promise<T | undefined>((resolve, reject) => {
    const req = db.transaction(store).objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function loadWorkspace(): Promise<Snapshot> {
  return (
    (await read<Snapshot>("records", "current")) ?? { data: null, revision: 0 }
  );
}
export async function saveWorkspace(data: Workspace, expected: number) {
  const db = await open();
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction("records", "readwrite");
    const store = tx.objectStore("records");
    const previous = store.get("current");
    tx.oncomplete = () => resolve(expected + 1);
    tx.onabort = () =>
      reject(
        tx.error ?? new Error("其他窗口已修改记录。请导出草稿后刷新页面。"),
      );
    previous.onsuccess = () => {
      if ((previous.result?.revision ?? 0) !== expected) {
        tx.abort();
        return;
      }
      store.put({ revision: expected + 1, data }, "current");
    };
  });
}
export async function storeFile(file: File) {
  if (!file.size || file.size > 50 * 1024 * 1024)
    throw new Error("请选择不超过 50 MB 的非空文件。");
  const db = await open();
  const id = crypto.randomUUID();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore("files").add(file, id);
  });
  return { id, name: file.name, size: file.size };
}
export const getFile = (id: string) => read<Blob>("files", id);
export async function downloadFile(id: string, name: string) {
  const blob = await getFile(id);
  if (!blob)
    throw new Error("当前浏览器中没有这个附件，请从原始文件重新添加。");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
