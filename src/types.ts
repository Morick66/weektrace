export type TaskStatus = "not_started" | "in_progress" | "completed";
export type PeriodType = "week" | "month";
export type TaskPeriodType = PeriodType | "other";
export type AccentColor = "blue" | "green" | "orange" | "purple" | "slate";
export type ThemeMode = "light" | "dark" | "system";
export type RecordTimeMode = "time" | "none";
export type RecordCardDensity = "comfortable" | "compact";

export interface AppPreferences {
  accentColor: AccentColor;
  themeMode: ThemeMode;
  recordTimeMode: RecordTimeMode;
  recordCardDensity: RecordCardDensity;
  defaultAdvancedFields: boolean;
  shortcutSuggestions: boolean;
  showQuickTypes: boolean;
  showLinkedTasks: boolean;
  confirmBeforeDelete: boolean;
}

export interface WorkRecord {
  id: string;
  date: string;
  time: string;
  type: string;
  project: string;
  tags: string[];
  content: string;
  linkedTaskIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PeriodTask {
  id: string;
  periodType: TaskPeriodType;
  periodKey: string;
  content: string;
  status: TaskStatus;
  note: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Summary {
  id: string;
  periodType: PeriodType;
  periodKey: string;
  content: string;
  sourceRecordIds: string[];
  sourceTaskIds: string[];
  generatedAt: string;
  updatedAt: string;
}

export interface RepositoryData {
  schemaVersion: 1;
  repositoryId: string;
  name: string;
  records: WorkRecord[];
  tasks: PeriodTask[];
  summaries: Summary[];
  types: string[];
  tags: string[];
  projects: string[];
  preferences: AppPreferences;
}

export interface RecentRepository { name: string; path: string }
