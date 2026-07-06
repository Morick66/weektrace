import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type { RepositoryData } from "@/types";

const WEB_KEY = "zhouji:web-repository";

export const defaultTypes = ["仿真计算", "模型修改", "问题排查", "结果输出", "沟通支持", "方法沉淀", "资料学习", "会议讨论", "其他"];
export const defaultTags = ["问题记录", "重要结论", "可沉淀", "待跟进"];

export function isTauri() {
  return "__TAURI_INTERNALS__" in window;
}

export function createEmptyRepository(name: string): RepositoryData {
  return {
    schemaVersion: 1,
    repositoryId: crypto.randomUUID(),
    name,
    records: [],
    tasks: [],
    summaries: [],
    types: defaultTypes,
    tags: defaultTags,
    projects: [],
  };
}

export async function chooseRepositoryFolder() {
  if (!isTauri()) return "web-demo";
  const selected = await open({ directory: true, multiple: false, title: "选择周迹仓库文件夹" });
  return typeof selected === "string" ? selected : null;
}

export async function loadRepository(path: string): Promise<RepositoryData> {
  if (isTauri()) return invoke<RepositoryData>("load_repository", { path });
  const saved = localStorage.getItem(WEB_KEY);
  if (saved) return JSON.parse(saved) as RepositoryData;
  const data = createEmptyRepository("我的工作仓库");
  localStorage.setItem(WEB_KEY, JSON.stringify(data));
  return data;
}

export async function initializeRepository(path: string, name: string): Promise<RepositoryData> {
  if (isTauri()) return invoke<RepositoryData>("initialize_repository", { path, name });
  const data = createEmptyRepository(name);
  localStorage.setItem(WEB_KEY, JSON.stringify(data));
  return data;
}

export async function saveRepository(path: string, data: RepositoryData) {
  if (isTauri()) {
    await invoke("save_repository", { path, data });
    return;
  }
  localStorage.setItem(WEB_KEY, JSON.stringify(data));
}
