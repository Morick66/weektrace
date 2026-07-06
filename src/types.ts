export type TaskStatus = "not_started" | "in_progress" | "completed";
export type PeriodType = "week" | "month";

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
  periodType: PeriodType;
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
}

export interface RecentRepository { name: string; path: string }
