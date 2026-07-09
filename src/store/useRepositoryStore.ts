import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { initializeRepository, loadRepository, saveRepository } from "@/lib/repository";
import { mergeTagName, normalizeTag, uniqueTags } from "@/lib/tags";
import type { PeriodTask, RecentRepository, RepositoryData, Summary, WorkRecord } from "@/types";

interface StoreState {
  repositoryPath: string | null;
  data: RepositoryData | null;
  recentRepositories: RecentRepository[];
  lastRepositoryPath: string | null;
  skipAutoOpen: boolean;
  isLoading: boolean;
  openRepository: (path: string) => Promise<void>;
  createRepository: (path: string, name: string) => Promise<void>;
  closeRepository: () => void;
  addRecord: (record: WorkRecord) => void;
  updateRecord: (record: WorkRecord) => void;
  deleteRecord: (id: string) => void;
  addTask: (task: PeriodTask) => void;
  updateTask: (task: PeriodTask) => void;
  deleteTask: (id: string) => void;
  addTag: (name: string) => boolean;
  renameTag: (oldName: string, newName: string) => boolean;
  deleteTag: (name: string) => void;
  replaceTags: (names: string[]) => void;
  addProject: (name: string) => boolean;
  renameProject: (oldName: string, newName: string) => boolean;
  deleteProject: (name: string) => void;
  addWorkType: (name: string) => boolean;
  renameWorkType: (oldName: string, newName: string) => boolean;
  deleteWorkType: (name: string) => boolean;
  moveWorkType: (name: string, direction: -1 | 1) => void;
  saveSummary: (summary: Summary) => void;
  updateSettings: (patch: Partial<Pick<RepositoryData, "name" | "types" | "tags" | "projects" | "preferences">>) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persistData(path: string | null, data: RepositoryData | null) {
  if (!path || !data) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveRepository(path, data), 120);
}

export const useRepositoryStore = create<StoreState>()(
  persist(
    (set, get) => ({
      repositoryPath: null,
      data: null,
      recentRepositories: [],
      lastRepositoryPath: null,
      skipAutoOpen: false,
      isLoading: false,
      openRepository: async (path) => {
        set({ isLoading: true });
        try {
          const data = await loadRepository(path);
          set((state) => ({
            repositoryPath: path,
            lastRepositoryPath: path,
            skipAutoOpen: false,
            data,
            isLoading: false,
            recentRepositories: [{ name: data.name, path }, ...state.recentRepositories.filter((item) => item.path !== path)].slice(0, 8),
          }));
        } catch (error) {
          set((state) => ({ isLoading: false, lastRepositoryPath: state.lastRepositoryPath === path ? null : state.lastRepositoryPath, recentRepositories: state.recentRepositories.filter((item) => item.path !== path) }));
          throw error;
        }
      },
      createRepository: async (path, name) => {
        set({ isLoading: true });
        const data = await initializeRepository(path, name);
        set((state) => ({ repositoryPath: path, lastRepositoryPath: path, skipAutoOpen: false, data, isLoading: false, recentRepositories: [{ name, path }, ...state.recentRepositories.filter((item) => item.path !== path)].slice(0, 8) }));
      },
      closeRepository: () => set({ repositoryPath: null, data: null, lastRepositoryPath: null, skipAutoOpen: true }),
      addRecord: (record) => set((state) => {
        if (!state.data) return state;
        const project = normalizeTag(record.project);
        const projects = project ? uniqueTags([...state.data.projects, project]) : state.data.projects;
        const normalizedRecord = { ...record, project, tags: uniqueTags(record.tags) };
        const data = { ...state.data, records: [normalizedRecord, ...state.data.records], projects, tags: uniqueTags([...state.data.tags, ...normalizedRecord.tags]) };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      updateRecord: (record) => set((state) => {
        if (!state.data) return state;
        const project = normalizeTag(record.project);
        const normalizedRecord = { ...record, project, tags: uniqueTags(record.tags) };
        const data = { ...state.data, records: state.data.records.map((item) => item.id === record.id ? normalizedRecord : item), tags: uniqueTags([...state.data.tags, ...normalizedRecord.tags]), projects: project ? uniqueTags([...state.data.projects, project]) : state.data.projects };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      deleteRecord: (id) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, records: state.data.records.filter((item) => item.id !== id) };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      addTask: (task) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: [...state.data.tasks, task] };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      updateTask: (task) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: state.data.tasks.map((item) => item.id === task.id ? task : item) };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      deleteTask: (id) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, tasks: state.data.tasks.filter((item) => item.id !== id) };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      addTag: (name) => {
        const normalized = normalizeTag(name);
        const state = get();
        if (!normalized || !state.data || state.data.tags.some((tag) => tag.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return false;
        const data = { ...state.data, tags: [...state.data.tags, normalized] };
        persistData(state.repositoryPath, data);
        set({ data });
        return true;
      },
      renameTag: (oldName, newName) => {
        const normalized = normalizeTag(newName);
        const state = get();
        if (!normalized || !state.data) return false;
        const oldKey = normalizeTag(oldName).toLocaleLowerCase();
        if (!state.data.tags.some((tag) => tag.toLocaleLowerCase() === oldKey)) return false;
        const records = state.data.records.map((record) => ({ ...record, tags: mergeTagName(record.tags, oldName, normalized) }));
        const data = { ...state.data, tags: mergeTagName(state.data.tags, oldName, normalized), records };
        persistData(state.repositoryPath, data);
        set({ data });
        return true;
      },
      deleteTag: (name) => set((state) => {
        if (!state.data) return state;
        const key = normalizeTag(name).toLocaleLowerCase();
        const records = state.data.records.map((record) => ({ ...record, tags: record.tags.filter((tag) => tag.toLocaleLowerCase() !== key) }));
        const data = { ...state.data, tags: state.data.tags.filter((tag) => tag.toLocaleLowerCase() !== key), records };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      replaceTags: (names) => set((state) => {
        if (!state.data) return state;
        const tags = uniqueTags(names);
        const retained = new Set(tags.map((tag) => tag.toLocaleLowerCase()));
        const records = state.data.records.map((record) => ({ ...record, tags: record.tags.filter((tag) => retained.has(tag.toLocaleLowerCase())) }));
        const data = { ...state.data, tags, records };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      addProject: (name) => {
        const normalized = normalizeTag(name);
        const state = get();
        if (!normalized || !state.data || state.data.projects.some((item) => item.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return false;
        const data = { ...state.data, projects: [...state.data.projects, normalized] };
        persistData(state.repositoryPath, data); set({ data }); return true;
      },
      renameProject: (oldName, newName) => {
        const normalized = normalizeTag(newName);
        const state = get();
        if (!normalized || !state.data) return false;
        const oldKey = normalizeTag(oldName).toLocaleLowerCase();
        if (!state.data.projects.some((item) => item.toLocaleLowerCase() === oldKey)) return false;
        const records = state.data.records.map((record) => record.project.toLocaleLowerCase() === oldKey ? { ...record, project: normalized } : record);
        const data = { ...state.data, projects: mergeTagName(state.data.projects, oldName, normalized), records };
        persistData(state.repositoryPath, data); set({ data }); return true;
      },
      deleteProject: (name) => set((state) => {
        if (!state.data) return state;
        const key = normalizeTag(name).toLocaleLowerCase();
        const data = { ...state.data, projects: state.data.projects.filter((item) => item.toLocaleLowerCase() !== key), records: state.data.records.map((record) => record.project.toLocaleLowerCase() === key ? { ...record, project: "" } : record) };
        persistData(state.repositoryPath, data); return { data };
      }),
      addWorkType: (name) => {
        const normalized = normalizeTag(name);
        const state = get();
        if (!normalized || !state.data || state.data.types.some((item) => item.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return false;
        const data = { ...state.data, types: [...state.data.types, normalized] };
        persistData(state.repositoryPath, data); set({ data }); return true;
      },
      renameWorkType: (oldName, newName) => {
        const normalized = normalizeTag(newName);
        const state = get();
        if (!normalized || !state.data || oldName === "其他") return false;
        const oldKey = normalizeTag(oldName).toLocaleLowerCase();
        if (!state.data.types.some((item) => item.toLocaleLowerCase() === oldKey)) return false;
        const records = state.data.records.map((record) => record.type.toLocaleLowerCase() === oldKey ? { ...record, type: normalized } : record);
        const data = { ...state.data, types: mergeTagName(state.data.types, oldName, normalized), records };
        persistData(state.repositoryPath, data); set({ data }); return true;
      },
      deleteWorkType: (name) => {
        const state = get();
        if (!state.data || name === "其他") return false;
        const key = normalizeTag(name).toLocaleLowerCase();
        const data = { ...state.data, types: state.data.types.filter((item) => item.toLocaleLowerCase() !== key), records: state.data.records.map((record) => record.type.toLocaleLowerCase() === key ? { ...record, type: "其他" } : record) };
        persistData(state.repositoryPath, data); set({ data }); return true;
      },
      moveWorkType: (name, direction) => set((state) => {
        if (!state.data) return state;
        const index = state.data.types.indexOf(name);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= state.data.types.length) return state;
        const types = [...state.data.types];
        [types[index], types[target]] = [types[target], types[index]];
        const data = { ...state.data, types };
        persistData(state.repositoryPath, data); return { data };
      }),
      saveSummary: (summary) => set((state) => {
        if (!state.data) return state;
        const exists = state.data.summaries.some((item) => item.periodType === summary.periodType && item.periodKey === summary.periodKey);
        const summaries = exists
          ? state.data.summaries.map((item) => item.periodType === summary.periodType && item.periodKey === summary.periodKey ? summary : item)
          : [...state.data.summaries, summary];
        const data = { ...state.data, summaries };
        persistData(state.repositoryPath, data);
        return { data };
      }),
      updateSettings: (patch) => set((state) => {
        if (!state.data) return state;
        const data = { ...state.data, ...patch };
        persistData(state.repositoryPath, data);
        return { data };
      }),
    }),
    {
      name: "zhouji-app",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ recentRepositories: state.recentRepositories, lastRepositoryPath: state.lastRepositoryPath }),
    },
  ),
);
