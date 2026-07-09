import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type { AppPreferences, RepositoryData } from "@/types";

const WEB_KEY = "zhouji:web-repository";

export const defaultTypes = ["执行推进", "问题处理", "沟通协作", "资料学习", "结果输出", "方法沉淀", "其他"];
export const defaultTags = ["重要结论", "待跟进", "问题记录", "可沉淀"];
export const defaultPreferences: AppPreferences = {
  accentColor: "blue",
  themeMode: "system",
  recordTimeMode: "time",
  recordCardDensity: "comfortable",
  defaultAdvancedFields: false,
  shortcutSuggestions: true,
  showQuickTypes: true,
  showLinkedTasks: true,
  confirmBeforeDelete: true,
};

export function normalizeRepository(data: RepositoryData): RepositoryData {
  return {
    ...data,
    records: data.records ?? [],
    tasks: data.tasks ?? [],
    summaries: data.summaries ?? [],
    types: data.types?.length ? data.types : defaultTypes,
    tags: data.tags ?? defaultTags,
    projects: data.projects ?? [],
    preferences: { ...defaultPreferences, ...(data as Partial<RepositoryData>).preferences },
  };
}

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
    preferences: defaultPreferences,
  };
}

export function repositoryFolderName(name: string) {
  return name.trim().replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ") || "未命名仓库";
}

export function repositoryPathInParent(parentPath: string, name: string) {
  const folderName = repositoryFolderName(name);
  const separator = parentPath.includes("\\") ? "\\" : "/";
  return parentPath.endsWith("/") || parentPath.endsWith("\\") ? `${parentPath}${folderName}` : `${parentPath}${separator}${folderName}`;
}

export async function chooseRepositoryFolder() {
  if (!isTauri()) return "web-demo";
  const selected = await open({ directory: true, multiple: false, title: "选择周迹仓库或父文件夹" });
  return typeof selected === "string" ? selected : null;
}

export async function loadRepository(path: string): Promise<RepositoryData> {
  if (isTauri()) return normalizeRepository(await invoke<RepositoryData>("load_repository", { path }));
  const saved = localStorage.getItem(WEB_KEY);
  if (saved) return normalizeRepository(JSON.parse(saved) as RepositoryData);
  const data = createEmptyRepository("我的工作仓库");
  localStorage.setItem(WEB_KEY, JSON.stringify(data));
  return data;
}

export async function initializeRepository(path: string, name: string): Promise<RepositoryData> {
  if (isTauri()) return normalizeRepository(await invoke<RepositoryData>("initialize_repository", { path, name }));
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
