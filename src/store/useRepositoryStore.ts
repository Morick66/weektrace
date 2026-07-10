import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { initializeRepository, loadRepository, saveRecordMonth, saveRepositoryConfig, saveSummaryFile, saveTasks } from "@/lib/repository";
import { mergeTagName, normalizeTag, uniqueTags } from "@/lib/tags";
import type { PeriodTask, RecentRepository, RepositoryData, Summary, WorkRecord } from "@/types";

interface StoreState {
  repositoryPath: string | null;
  data: RepositoryData | null;
  recentRepositories: RecentRepository[];
  lastRepositoryPath: string | null;
  skipAutoOpen: boolean;
  isLoading: boolean;
  saveError: string | null;
  clearSaveError: () => void;
  openRepository: (path: string) => Promise<void>;
  createRepository: (path: string, name: string) => Promise<void>;
  closeRepository: () => Promise<void>;
  addRecord: (record: WorkRecord) => void;
  updateRecord: (record: WorkRecord) => void;
  deleteRecord: (id: string) => void;
  addTask: (task: PeriodTask) => void;
  updateTask: (task: PeriodTask) => void;
  deleteTask: (id: string) => void;
  addProject: (name: string) => boolean;
  renameProject: (oldName: string, newName: string) => boolean;
  deleteProject: (name: string) => void;
  addWorkType: (name: string) => boolean;
  renameWorkType: (oldName: string, newName: string) => boolean;
  deleteWorkType: (name: string) => boolean;
  moveWorkType: (name: string, direction: -1 | 1) => void;
  saveSummary: (summary: Summary) => void;
  updateSettings: (patch: Partial<Pick<RepositoryData, "name" | "types" | "projects" | "preferences">>) => void;
}

let saveQueue = Promise.resolve();
function enqueueSave(operation: () => Promise<void>) {
  saveQueue = saveQueue.then(operation).catch((error) => {
    useRepositoryStore.setState({ saveError: error instanceof Error ? error.message : String(error) });
  });
}
async function flushSaves() { await saveQueue; }
export async function flushPendingSaves() { await flushSaves(); }
const monthOf = (record: WorkRecord) => record.date.slice(0, 7);
const recordsForMonth = (data: RepositoryData, month: string) => data.records.filter((record) => monthOf(record) === month);
function persistConfig(path: string | null, data: RepositoryData) {
  if (path) enqueueSave(() => saveRepositoryConfig(path, data));
}
function persistMonths(path: string | null, data: RepositoryData, months: Iterable<string>) {
  if (!path) return;
  for (const month of new Set(months)) enqueueSave(() => saveRecordMonth(path, month, recordsForMonth(data, month), data));
}
function persistAllRecordMonths(path: string | null, before: RepositoryData, after: RepositoryData) {
  persistMonths(path, after, [...before.records.map(monthOf), ...after.records.map(monthOf)]);
}

export const useRepositoryStore = create<StoreState>()(
  persist(
    (set, get) => ({
      repositoryPath: null, data: null, recentRepositories: [], lastRepositoryPath: null,
      skipAutoOpen: false, isLoading: false, saveError: null,
      clearSaveError: () => set({ saveError: null }),
      openRepository: async (path) => {
        await flushSaves();
        if (get().saveError) throw new Error("当前仓库仍有数据未保存，请先处理保存错误");
        set({ isLoading: true, saveError: null });
        try {
          const data = await loadRepository(path);
          set((state) => ({ repositoryPath: path, lastRepositoryPath: path, skipAutoOpen: false, data, isLoading: false, recentRepositories: [{ name: data.name, path }, ...state.recentRepositories.filter((item) => item.path !== path)].slice(0, 8) }));
        } catch (error) {
          set((state) => ({ isLoading: false, lastRepositoryPath: state.lastRepositoryPath === path ? null : state.lastRepositoryPath, recentRepositories: state.recentRepositories.filter((item) => item.path !== path) }));
          throw error;
        }
      },
      createRepository: async (path, name) => {
        await flushSaves();
        if (get().saveError) throw new Error("当前仓库仍有数据未保存，请先处理保存错误");
        set({ isLoading: true, saveError: null });
        const data = await initializeRepository(path, name);
        set((state) => ({ repositoryPath: path, lastRepositoryPath: path, skipAutoOpen: false, data, isLoading: false, recentRepositories: [{ name, path }, ...state.recentRepositories.filter((item) => item.path !== path)].slice(0, 8) }));
      },
      closeRepository: async () => {
        await flushSaves();
        if (get().saveError) return;
        set({ repositoryPath: null, data: null, lastRepositoryPath: null, skipAutoOpen: true });
      },
      addRecord: (record) => set((state) => {
        if (!state.data) return state;
        const project = normalizeTag(record.project);
        const projects = project ? uniqueTags([...state.data.projects, project]) : state.data.projects;
        const data = { ...state.data, records: [{ ...record, project }, ...state.data.records], projects };
        persistMonths(state.repositoryPath, data, [monthOf(record)]);
        if (projects !== state.data.projects) persistConfig(state.repositoryPath, data);
        return { data };
      }),
      updateRecord: (record) => set((state) => {
        if (!state.data) return state;
        const previous = state.data.records.find((item) => item.id === record.id);
        const project = normalizeTag(record.project);
        const projects = project ? uniqueTags([...state.data.projects, project]) : state.data.projects;
        const normalized = { ...record, project };
        const data = { ...state.data, records: state.data.records.map((item) => item.id === record.id ? normalized : item), projects };
        persistMonths(state.repositoryPath, data, [monthOf(record), ...(previous ? [monthOf(previous)] : [])]);
        if (projects !== state.data.projects) persistConfig(state.repositoryPath, data);
        return { data };
      }),
      deleteRecord: (id) => set((state) => {
        if (!state.data) return state;
        const removed = state.data.records.find((item) => item.id === id);
        const data = { ...state.data, records: state.data.records.filter((item) => item.id !== id) };
        if (removed) persistMonths(state.repositoryPath, data, [monthOf(removed)]);
        return { data };
      }),
      addTask: (task) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: [...state.data.tasks, task] };
        if (state.repositoryPath) enqueueSave(() => saveTasks(state.repositoryPath!, data.tasks, data));
        return { data };
      }),
      updateTask: (task) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: state.data.tasks.map((item) => item.id === task.id ? task : item) };
        if (state.repositoryPath) enqueueSave(() => saveTasks(state.repositoryPath!, data.tasks, data));
        return { data };
      }),
      deleteTask: (id) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: state.data.tasks.filter((item) => item.id !== id) };
        if (state.repositoryPath) enqueueSave(() => saveTasks(state.repositoryPath!, data.tasks, data));
        return { data };
      }),
      addProject: (name) => {
        const normalized = normalizeTag(name); const state = get();
        if (!normalized || !state.data || state.data.projects.some((item) => item.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return false;
        const data = { ...state.data, projects: [...state.data.projects, normalized] };
        persistConfig(state.repositoryPath, data); set({ data }); return true;
      },
      renameProject: (oldName, newName) => {
        const normalized = normalizeTag(newName); const state = get();
        if (!normalized || !state.data) return false;
        const oldKey = normalizeTag(oldName).toLocaleLowerCase();
        if (!state.data.projects.some((item) => item.toLocaleLowerCase() === oldKey)) return false;
        const data = { ...state.data, projects: mergeTagName(state.data.projects, oldName, normalized), records: state.data.records.map((record) => record.project.toLocaleLowerCase() === oldKey ? { ...record, project: normalized } : record) };
        persistConfig(state.repositoryPath, data); persistAllRecordMonths(state.repositoryPath, state.data, data); set({ data }); return true;
      },
      deleteProject: (name) => set((state) => {
        if (!state.data) return state;
        const key = normalizeTag(name).toLocaleLowerCase();
        const data = { ...state.data, projects: state.data.projects.filter((item) => item.toLocaleLowerCase() !== key), records: state.data.records.map((record) => record.project.toLocaleLowerCase() === key ? { ...record, project: "" } : record) };
        persistConfig(state.repositoryPath, data); persistAllRecordMonths(state.repositoryPath, state.data, data); return { data };
      }),
      addWorkType: (name) => {
        const normalized = normalizeTag(name); const state = get();
        if (!normalized || !state.data || state.data.types.some((item) => item.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return false;
        const data = { ...state.data, types: [...state.data.types, normalized] };
        persistConfig(state.repositoryPath, data); set({ data }); return true;
      },
      renameWorkType: (oldName, newName) => {
        const normalized = normalizeTag(newName); const state = get();
        if (!normalized || !state.data || oldName === "其他") return false;
        const oldKey = normalizeTag(oldName).toLocaleLowerCase();
        if (!state.data.types.some((item) => item.toLocaleLowerCase() === oldKey)) return false;
        const data = { ...state.data, types: mergeTagName(state.data.types, oldName, normalized), records: state.data.records.map((record) => record.type.toLocaleLowerCase() === oldKey ? { ...record, type: normalized } : record) };
        persistConfig(state.repositoryPath, data); persistAllRecordMonths(state.repositoryPath, state.data, data); set({ data }); return true;
      },
      deleteWorkType: (name) => {
        const state = get(); if (!state.data || name === "其他") return false;
        const key = normalizeTag(name).toLocaleLowerCase();
        const data = { ...state.data, types: state.data.types.filter((item) => item.toLocaleLowerCase() !== key), records: state.data.records.map((record) => record.type.toLocaleLowerCase() === key ? { ...record, type: "其他" } : record) };
        persistConfig(state.repositoryPath, data); persistAllRecordMonths(state.repositoryPath, state.data, data); set({ data }); return true;
      },
      moveWorkType: (name, direction) => set((state) => {
        if (!state.data) return state; const index = state.data.types.indexOf(name); const target = index + direction;
        if (index < 0 || target < 0 || target >= state.data.types.length) return state;
        const types = [...state.data.types]; [types[index], types[target]] = [types[target], types[index]];
        const data = { ...state.data, types }; persistConfig(state.repositoryPath, data); return { data };
      }),
      saveSummary: (summary) => set((state) => {
        if (!state.data) return state;
        const exists = state.data.summaries.some((item) => item.periodType === summary.periodType && item.periodKey === summary.periodKey);
        const summaries = exists ? state.data.summaries.map((item) => item.periodType === summary.periodType && item.periodKey === summary.periodKey ? summary : item) : [...state.data.summaries, summary];
        const data = { ...state.data, summaries };
        if (state.repositoryPath) enqueueSave(() => saveSummaryFile(state.repositoryPath!, summary, data));
        return { data };
      }),
      updateSettings: (patch) => set((state) => {
        if (!state.data) return state; const data = { ...state.data, ...patch };
        persistConfig(state.repositoryPath, data); return { data };
      }),
    }),
    { name: "zhouji-app", storage: createJSONStorage(() => localStorage), partialize: (state) => ({ recentRepositories: state.recentRepositories, lastRepositoryPath: state.lastRepositoryPath }) },
  ),
);
