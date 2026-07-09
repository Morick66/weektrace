import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, Input, Modal } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";

interface TaskDraft { id: string; content: string }

function createDraft(): TaskDraft {
  return { id: crypto.randomUUID(), content: "" };
}

export function PeriodSetupPrompt() {
  const data = useRepositoryStore((state) => state.data)!;
  const addTask = useRepositoryStore((state) => state.addTask);
  const currentWeek = weekKey();
  const currentMonth = monthKey();
  const needsWeek = !data.tasks.some((task) => task.periodType === "week" && task.periodKey === currentWeek);
  const needsMonth = !data.tasks.some((task) => task.periodType === "month" && task.periodKey === currentMonth);
  const dismissKey = `zhouji:period-prompt:${data.repositoryId}:${currentWeek}:${currentMonth}`;
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(dismissKey) === "1");
  const [weekTasks, setWeekTasks] = useState<TaskDraft[]>(() => [createDraft()]);
  const [monthTasks, setMonthTasks] = useState<TaskDraft[]>(() => [createDraft()]);
  const open = !dismissed && (needsWeek || needsMonth);
  const hasContent = [...weekTasks, ...monthTasks].some((task) => task.content.trim());

  function close() { sessionStorage.setItem(dismissKey, "1"); setDismissed(true); }
  function updateDraft(type: "week" | "month", id: string, content: string) {
    const updater = (tasks: TaskDraft[]) => tasks.map((task) => task.id === id ? { ...task, content } : task);
    if (type === "week") setWeekTasks(updater);
    else setMonthTasks(updater);
  }
  function addDraft(type: "week" | "month") {
    if (type === "week") setWeekTasks((tasks) => [...tasks, createDraft()]);
    else setMonthTasks((tasks) => [...tasks, createDraft()]);
  }
  function removeDraft(type: "week" | "month", id: string) {
    const updater = (tasks: TaskDraft[]) => tasks.length > 1 ? tasks.filter((task) => task.id !== id) : [createDraft()];
    if (type === "week") setWeekTasks(updater);
    else setMonthTasks(updater);
  }
  function save() {
    const now = new Date().toISOString();
    const batches = [
      { enabled: needsWeek, type: "week" as const, key: currentWeek, value: weekTasks },
      { enabled: needsMonth, type: "month" as const, key: currentMonth, value: monthTasks },
    ];
    for (const batch of batches) {
      if (!batch.enabled) continue;
      batch.value.map((task) => task.content.trim()).filter(Boolean).forEach((content, order) => addTask({ id: crypto.randomUUID(), periodType: batch.type, periodKey: batch.key, content, status: "not_started", note: "周期计划", order, createdAt: now, updatedAt: now }));
    }
    close();
  }

  return <Modal open={open} title="先把周期任务放在眼前" description="逐条添加本周或本月任务；也可以暂时跳过。" onClose={close}><div className="modal-form period-setup">{needsMonth ? <TaskDraftList title={`本月任务 · ${currentMonth}`} type="month" tasks={monthTasks} onChange={updateDraft} onAdd={addDraft} onRemove={removeDraft} /> : null}{needsWeek ? <TaskDraftList title={`本周任务 · ${currentWeek}`} type="week" tasks={weekTasks} onChange={updateDraft} onAdd={addDraft} onRemove={removeDraft} /> : null}<div className="modal-actions"><Button variant="ghost" onClick={close}>稍后设置</Button><Button onClick={save} disabled={!hasContent}>保存任务</Button></div></div></Modal>;
}

function TaskDraftList({ title, type, tasks, onChange, onAdd, onRemove }: { title: string; type: "week" | "month"; tasks: TaskDraft[]; onChange: (type: "week" | "month", id: string, content: string) => void; onAdd: (type: "week" | "month") => void; onRemove: (type: "week" | "month", id: string) => void }) {
  return <section className="period-task-drafts"><header><strong>{title}</strong><button type="button" onClick={() => onAdd(type)}><Plus />添加一项</button></header><div>{tasks.map((task, index) => <label key={task.id}><span>{index + 1}</span><Input autoFocus={index === 0} value={task.content} onChange={(event) => onChange(type, task.id, event.target.value)} placeholder={type === "week" ? "例如：完成本周重点工作" : "例如：推进本月重点事项"} /><button type="button" aria-label="删除这项任务" onClick={() => onRemove(type, task.id)}><Trash2 /></button></label>)}</div></section>;
}
