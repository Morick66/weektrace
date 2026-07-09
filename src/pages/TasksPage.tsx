import { ArrowUpRight, Check, ChevronDown, Circle, Inbox, Pencil, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input, Modal, Textarea } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodTask } from "@/types";

const EXTRA_MARK = "[追加任务]";
const INITIAL_HISTORY_LIMIT = 6;
type TaskSource = "planned" | "extra";
type TaskDraft = Pick<PeriodTask, "periodType" | "periodKey" | "content"> & { source: TaskSource; note: string };
type TaskHistoryGroup = { key: string; title: string; description: string; tasks: PeriodTask[] };

export function TasksPage() {
  const data = useRepositoryStore((state) => state.data)!;
  const addTask = useRepositoryStore((state) => state.addTask);
  const updateTask = useRepositoryStore((state) => state.updateTask);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<Partial<TaskDraft> | null>(null);
  const [editing, setEditing] = useState<PeriodTask | null>(null);
  const navigate = useNavigate();
  const currentWeek = weekKey();
  const currentMonth = monthKey();
  const currentWeekLabel = currentWeek.replace(/^\d{4}-W/, "");
  const currentMonthLabel = String(Number(currentMonth.slice(5)));

  const recordCountByTask = useMemo(() => {
    const counts = new Map<string, number>();
    data.records.forEach((record) => record.linkedTaskIds.forEach((taskId) => counts.set(taskId, (counts.get(taskId) ?? 0) + 1)));
    return counts;
  }, [data.records]);

  const visibleTasks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return data.tasks
      .filter((task) => {
        if (!keyword) return true;
        const meta = task.periodType === "week" ? "周任务" : task.periodType === "month" ? "月任务" : "其他任务";
        return [task.content, cleanTaskNote(task.note), task.periodKey, meta, taskSource(task) === "extra" ? "追加任务" : "计划任务"].join(" ").toLowerCase().includes(keyword);
      })
      .sort((a, b) => `${a.order}-${a.createdAt}`.localeCompare(`${b.order}-${b.createdAt}`));
  }, [data.tasks, query]);

  const groups = useMemo(() => {
    const currentWeekTasks = visibleTasks.filter((task) => task.periodType === "week" && task.periodKey === currentWeek);
    const currentMonthTasks = visibleTasks.filter((task) => task.periodType === "month" && task.periodKey === currentMonth);
    const otherTasks = visibleTasks.filter((task) => task.periodType === "other");
    const historyTasks = visibleTasks.filter((task) => (task.periodType === "week" && task.periodKey !== currentWeek) || (task.periodType === "month" && task.periodKey !== currentMonth));
    return { currentWeekTasks, currentMonthTasks, otherTasks, historyTasks };
  }, [currentMonth, currentWeek, visibleTasks]);
  const historyGroups = useMemo(() => groupHistoryTasks(groups.historyTasks), [groups.historyTasks]);

  const stats = useMemo(() => {
    const currentTasks = data.tasks.filter((task) => (task.periodType === "week" && task.periodKey === currentWeek) || (task.periodType === "month" && task.periodKey === currentMonth) || task.periodType === "other");
    const extra = data.tasks.filter((task) => task.periodType === "other").length;
    const completed = data.tasks.filter((task) => task.status === "completed").length;
    return { total: data.tasks.length, current: currentTasks.length, extra, completed };
  }, [currentMonth, currentWeek, data.tasks]);

  function createTask(draft: TaskDraft) {
    const now = new Date().toISOString();
    const order = data.tasks.filter((item) => item.periodType === draft.periodType && item.periodKey === draft.periodKey).length;
    addTask({ id: crypto.randomUUID(), periodType: draft.periodType, periodKey: draft.periodKey, content: draft.content.trim(), status: "not_started", note: composeTaskNote(draft.note, draft.periodType === "other" ? "extra" : draft.source), order, createdAt: now, updatedAt: now });
    setAdding(null);
  }

  function saveTask(task: PeriodTask, draft: TaskDraft) {
    updateTask({ ...task, periodType: draft.periodType, periodKey: draft.periodKey, content: draft.content.trim(), note: composeTaskNote(draft.note, draft.periodType === "other" ? "extra" : draft.source), updatedAt: new Date().toISOString() });
    setEditing(null);
  }

  function toggleDone(task: PeriodTask) {
    updateTask({ ...task, status: task.status === "completed" ? "not_started" : "completed", updatedAt: new Date().toISOString() });
  }

  return (
    <div className="single-page tasks-page">
      <header className="page-heading tasks-heading">
        <div><h1>任务记录</h1><p>本周和本月任务只显示当前周期；右上角用于记录临时追加/其他任务。</p></div>
        <Button onClick={() => setAdding({ periodType: "other", periodKey: "other", source: "extra" })}><Plus data-icon="inline-start" />追加任务</Button>
      </header>

      <section className="task-stats" aria-label="任务概览">
        <TaskStat label="全部任务" value={stats.total} />
        <TaskStat label="当前页任务" value={stats.current} />
        <TaskStat label="追加/其他" value={stats.extra} tone="warning" />
        <TaskStat label="已完成" value={stats.completed} tone="success" />
      </section>

      <section className="task-filters task-filters--simple" aria-label="任务搜索">
        <label className="task-search"><Search /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索任务内容、备注、周期或来源" /></label>
      </section>

      <div className="task-board">
        <div className="task-current-grid">
          <TaskPeriodGroup title={`第 ${currentWeekLabel} 周任务`} description="只显示当前周任务；下周会自动换成新周期。" tasks={groups.currentWeekTasks} recordCountByTask={recordCountByTask} onAdd={() => setAdding({ periodType: "week", periodKey: currentWeek, source: "planned" })} onEdit={setEditing} onToggle={toggleDone} onOpenHistory={(id) => navigate(`/history?task=${encodeURIComponent(id)}`)} />
          <TaskPeriodGroup title={`${currentMonthLabel} 月任务`} description="只显示当前月任务；下月会自动换成新周期。" tasks={groups.currentMonthTasks} recordCountByTask={recordCountByTask} onAdd={() => setAdding({ periodType: "month", periodKey: currentMonth, source: "planned" })} onEdit={setEditing} onToggle={toggleDone} onOpenHistory={(id) => navigate(`/history?task=${encodeURIComponent(id)}`)} />
        </div>
        <TaskPeriodGroup title="追加任务" description="周内或月内临时增派的任务，不归入固定周/月计划。" tasks={groups.otherTasks} recordCountByTask={recordCountByTask} onAdd={() => setAdding({ periodType: "other", periodKey: "other", source: "extra" })} onEdit={setEditing} onToggle={toggleDone} onOpenHistory={(id) => navigate(`/history?task=${encodeURIComponent(id)}`)} />
        <TaskHistorySection groups={historyGroups} recordCountByTask={recordCountByTask} showAll={Boolean(query.trim())} onEdit={setEditing} onToggle={toggleDone} onOpenHistory={(id) => navigate(`/history?task=${encodeURIComponent(id)}`)} />
      </div>

      <TaskEditorModal open={Boolean(adding)} title="新增任务" initial={adding ?? undefined} onClose={() => setAdding(null)} onSave={createTask} />
      <TaskEditorModal open={Boolean(editing)} title="编辑任务" initial={editing ? taskToDraft(editing) : undefined} onClose={() => setEditing(null)} onSave={(draft) => editing && saveTask(editing, draft)} />
    </div>
  );
}

function TaskHistorySection({ groups, recordCountByTask, showAll, onEdit, onToggle, onOpenHistory }: { groups: TaskHistoryGroup[]; recordCountByTask: Map<string, number>; showAll: boolean; onEdit: (task: PeriodTask) => void; onToggle: (task: PeriodTask) => void; onOpenHistory: (taskId: string) => void }) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_HISTORY_LIMIT);
  const visibleGroups = showAll ? groups : groups.slice(0, visibleCount);
  const hiddenCount = Math.max(groups.length - visibleGroups.length, 0);
  return (
    <section className="task-history-section">
      <header><div><h2>任务历史记录</h2><p>回看过去每周和每月制定过的任务快照。</p></div><span>{groups.reduce((sum, group) => sum + group.tasks.length, 0)} 项</span></header>
      {groups.length ? (
        <>
          <div className="task-history-list">{visibleGroups.map((group) => <TaskHistoryRow key={group.key} group={group} expanded={expandedKey === group.key} recordCountByTask={recordCountByTask} onToggleExpand={() => setExpandedKey((current) => current === group.key ? null : group.key)} onEdit={onEdit} onToggle={onToggle} onOpenHistory={onOpenHistory} />)}</div>
          {!showAll && hiddenCount ? <button type="button" className="task-history-more" onClick={() => setVisibleCount((count) => count + INITIAL_HISTORY_LIMIT)}>查看更多历史（还有 {hiddenCount} 个周期）</button> : null}
        </>
      ) : <div className="task-group-empty task-history-empty"><Inbox /><span>还没有历史任务记录。</span></div>}
    </section>
  );
}

function TaskHistoryRow({ group, expanded, recordCountByTask, onToggleExpand, onEdit, onToggle, onOpenHistory }: { group: TaskHistoryGroup; expanded: boolean; recordCountByTask: Map<string, number>; onToggleExpand: () => void; onEdit: (task: PeriodTask) => void; onToggle: (task: PeriodTask) => void; onOpenHistory: (taskId: string) => void }) {
  const completed = group.tasks.filter((task) => task.status === "completed").length;
  const linkedRecords = group.tasks.reduce((sum, task) => sum + (recordCountByTask.get(task.id) ?? 0), 0);
  return (
    <article className={`task-history-row ${expanded ? "task-history-row--expanded" : ""}`}>
      <button type="button" className="task-history-summary" onClick={onToggleExpand} aria-expanded={expanded}>
        <span><strong>{group.title}</strong><em>{group.description}</em></span>
        <span>{group.tasks.length} 项</span>
        <span>{completed}/{group.tasks.length} 完成</span>
        <span>{linkedRecords} 条记录</span>
        <ChevronDown />
      </button>
      {expanded ? <div className="task-history-detail"><TaskPeriodGroup title={group.title} description={group.description} tasks={group.tasks} recordCountByTask={recordCountByTask} onEdit={onEdit} onToggle={onToggle} onOpenHistory={onOpenHistory} compact /></div> : null}
    </article>
  );
}

function TaskPeriodGroup({ title, description, tasks, recordCountByTask, onAdd, onEdit, onToggle, onOpenHistory, compact = false }: { title: string; description: string; tasks: PeriodTask[]; recordCountByTask: Map<string, number>; onAdd?: () => void; onEdit: (task: PeriodTask) => void; onToggle: (task: PeriodTask) => void; onOpenHistory: (taskId: string) => void; compact?: boolean }) {
  const done = tasks.filter((task) => task.status === "completed").length;
  return (
    <section className={`task-group ${compact ? "task-group--compact" : ""}`}>
      <header>
        <div><h2>{title}</h2><p>{description}</p></div>
        <div className="task-group-meta"><span>{done}/{tasks.length} 完成</span>{onAdd ? <button type="button" onClick={onAdd}><Plus />新增</button> : null}</div>
      </header>
      {tasks.length ? <div className="task-record-list">{tasks.map((task) => <TaskRecordItem key={task.id} task={task} linkedRecords={recordCountByTask.get(task.id) ?? 0} onEdit={() => onEdit(task)} onToggle={() => onToggle(task)} onOpenHistory={() => onOpenHistory(task.id)} />)}</div> : null}
      {!tasks.length ? <div className="task-group-empty"><Inbox /><span>这里还没有任务记录。</span></div> : null}
    </section>
  );
}

function TaskRecordItem({ task, linkedRecords, onEdit, onToggle, onOpenHistory }: { task: PeriodTask; linkedRecords: number; onEdit: () => void; onToggle: () => void; onOpenHistory: () => void }) {
  const done = task.status === "completed";
  return (
    <article className={`task-record-card task-record-card--${task.periodType} ${done ? "task-record-card--completed" : ""}`}>
      <span className={`task-source-badge task-source-badge--${task.periodType}`}>{taskSourceLabel(task)}</span>
      <button type="button" className={`task-done-toggle ${done ? "active" : ""}`} onClick={onToggle} aria-label={done ? "标记为未完成" : "标记为已完成"}>{done ? <Check /> : <Circle />}</button>
      <div className="task-record-main">
        <div className="task-record-title"><h4>{task.content}</h4></div>
        {cleanTaskNote(task.note) ? <p>{cleanTaskNote(task.note)}</p> : null}
      </div>
      <div className="task-record-actions">
        <button type="button" onClick={onEdit}><Pencil />编辑</button>
        <button type="button" disabled={!linkedRecords} onClick={onOpenHistory}>{linkedRecords} 条记录 <ArrowUpRight /></button>
      </div>
    </article>
  );
}

function TaskStat({ label, value, tone }: { label: string; value: number; tone?: "success" | "warning" }) {
  return <div className={`task-stat ${tone ? `task-stat--${tone}` : ""}`}><span>{label}</span><strong>{value}</strong></div>;
}

function TaskEditorModal({ open, title, initial, onClose, onSave }: { open: boolean; title: string; initial?: Partial<TaskDraft>; onClose: () => void; onSave: (task: TaskDraft) => void }) {
  const [content, setContent] = useState(initial?.content ?? "");
  const [note, setNote] = useState(initial?.note ?? "");

  useEffect(() => {
    if (!open) return;
    setContent(initial?.content ?? "");
    setNote(initial?.note ?? "");
  }, [initial, open]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!content.trim()) return;
    onSave({ periodType: initial?.periodType ?? "other", periodKey: initial?.periodKey ?? "other", source: initial?.source ?? "extra", content: content.trim(), note: note.trim() });
  }

  return (
    <Modal open={open} title={title} description="记录任务来源和必要备注；这里只保留未完成/已完成，不做提醒。" onClose={onClose}>
      <form className="modal-form task-editor-form" onSubmit={submit}>
        <label>任务内容<Input autoFocus value={content} onChange={(event) => setContent(event.target.value)} placeholder="例如：完成重点工作推进" /></label>
        <label>备注<Textarea rows={4} value={note} onChange={(event) => setNote(event.target.value)} placeholder="可记录来源、阶段判断、下一步动作等" /></label>
        <div className="modal-actions"><Button type="button" variant="ghost" onClick={onClose}>取消</Button><Button type="submit" disabled={!content.trim()}>保存</Button></div>
      </form>
    </Modal>
  );
}

function taskSource(task: PeriodTask): TaskSource {
  return task.note.trim().startsWith(EXTRA_MARK) ? "extra" : "planned";
}

function cleanTaskNote(note: string) {
  return note.trim().startsWith(EXTRA_MARK) ? note.trim().slice(EXTRA_MARK.length).trim() : note.trim();
}

function composeTaskNote(note: string, source: TaskSource) {
  const clean = note.trim();
  return source === "extra" ? `${EXTRA_MARK}${clean ? `\n${clean}` : ""}` : clean;
}

function taskToDraft(task: PeriodTask): TaskDraft {
  return { periodType: task.periodType, periodKey: task.periodKey, source: taskSource(task), content: task.content, note: cleanTaskNote(task.note) };
}

function groupHistoryTasks(tasks: PeriodTask[]): TaskHistoryGroup[] {
  const map = new Map<string, PeriodTask[]>();
  tasks.forEach((task) => {
    const key = `${task.periodType}:${task.periodKey}`;
    map.set(key, [...(map.get(key) ?? []), task]);
  });
  return Array.from(map.entries())
    .map(([key, items]) => {
      const [type, periodKey] = key.split(":") as ["week" | "month", string];
      return { key, title: type === "week" ? `第 ${periodKey.replace(/^\d{4}-W/, "")} 周任务` : `${Number(periodKey.slice(5))} 月任务`, description: `${periodKey} · 历史任务快照`, tasks: items };
    })
    .sort((a, b) => b.key.localeCompare(a.key));
}

function taskSourceLabel(task: PeriodTask) {
  if (task.periodType === "week") return "周任务";
  if (task.periodType === "month") return "月任务";
  return "追加任务";
}
