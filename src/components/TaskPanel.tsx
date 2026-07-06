import { Check, Circle, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodTask, PeriodType, TaskStatus } from "@/types";
import { Button, Input, Modal } from "@/components/ui";

const statusCycle: Record<TaskStatus, TaskStatus> = { not_started: "in_progress", in_progress: "completed", completed: "not_started" };

export function TaskPanel({ type, compact = false, value }: { type: PeriodType; compact?: boolean; value?: string }) {
  const [adding, setAdding] = useState(false);
  const [content, setContent] = useState("");
  const data = useRepositoryStore((state) => state.data)!;
  const addTask = useRepositoryStore((state) => state.addTask);
  const updateTask = useRepositoryStore((state) => state.updateTask);
  const deleteTask = useRepositoryStore((state) => state.deleteTask);
  const periodKey = value ?? (type === "week" ? weekKey() : monthKey());
  const tasks = data.tasks.filter((task) => task.periodType === type && task.periodKey === periodKey).sort((a, b) => a.order - b.order);
  const completed = tasks.filter((task) => task.status === "completed").length;
  const label = type === "week" ? "本周任务" : "本月任务";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!content.trim()) return;
    const now = new Date().toISOString();
    addTask({ id: crypto.randomUUID(), periodType: type, periodKey, content: content.trim(), status: "not_started", note: "来自公司 OA", order: tasks.length, createdAt: now, updatedAt: now });
    setContent(""); setAdding(false);
  }

  return (
    <section className={compact ? "side-card" : "task-section"}>
      <header className="section-heading">
        <div><h2>{label}</h2><p>{periodKey} · {completed}/{tasks.length} 已完成</p></div>
        <button className="icon-button" aria-label={`添加${label}`} onClick={() => setAdding(true)}><Plus /></button>
      </header>
      <div className="task-progress"><span style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div>
      <div className="task-list">
        {tasks.length ? tasks.map((task) => (
          <article className="task-row" key={task.id}>
            <button className={`task-check task-check--${task.status}`} aria-label="切换任务状态" onClick={() => updateTask({ ...task, status: statusCycle[task.status], updatedAt: new Date().toISOString() })}>
              {task.status === "completed" ? <Check /> : <Circle />}
            </button>
            <div><p className={task.status === "completed" ? "task-done" : ""}>{task.content}</p><small>{task.note || format(new Date(task.updatedAt), "MM-dd HH:mm")}</small></div>
            <button className="icon-button task-more" aria-label="删除任务" onClick={() => window.confirm("确定删除这项任务吗？") && deleteTask(task.id)}><Trash2 /></button>
          </article>
        )) : <div className="task-empty"><MoreHorizontal /><span>还没有任务，从 OA 抄录后就会一直在这里提醒你。</span></div>}
      </div>
      <Modal open={adding} title={`添加${label}`} description={`将公司 OA 中的${label}记录到当前仓库`} onClose={() => setAdding(false)}>
        <form className="modal-form" onSubmit={submit}>
          <label>任务内容<Input autoFocus value={content} onChange={(event) => setContent(event.target.value)} placeholder="例如：完成 XX 机构动力学模型复算" /></label>
          <div className="modal-actions"><Button type="button" variant="ghost" onClick={() => setAdding(false)}>取消</Button><Button type="submit">保存任务</Button></div>
        </form>
      </Modal>
    </section>
  );
}
