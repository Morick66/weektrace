import { ArrowUpRight, CalendarDays, Check, Circle, ListChecks, Plus, Sparkles } from "lucide-react";
import { format, getISOWeek } from "date-fns";
import { zhCN } from "date-fns/locale";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecordComposer } from "@/components/RecordComposer";
import { RecordList } from "@/components/RecordList";
import { PeriodSetupPrompt } from "@/components/PeriodSetupPrompt";
import { Button, Input, Modal } from "@/components/ui";
import { monthKey, todayKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodTask, PeriodType, TaskStatus, WorkRecord } from "@/types";

const statusCycle: Record<TaskStatus, TaskStatus> = { not_started: "in_progress", in_progress: "completed", completed: "not_started" };

export function TodayPage() {
  const data = useRepositoryStore((state) => state.data)!;
  const records = data.records.filter((record) => record.date === todayKey()).sort((a, b) => b.time.localeCompare(a.time));
  return (
    <div className="today-layout">
      <PeriodSetupPrompt />
      <div className="content-pane">
        <header className="page-heading"><div><h1>今日记录</h1><p>{format(new Date(), "yyyy-MM-dd  EEEE", { locale: zhCN })}　 第 {getISOWeek(new Date())} 周　<CalendarDays /></p></div></header>
        <RecordComposer />
        <RecordList records={records} title="今日记录" />
      </div>
      <TodaySidebar records={records} />
    </div>
  );
}

function TodaySidebar({ records }: { records: WorkRecord[] }) {
  const navigate = useNavigate();
  const data = useRepositoryStore((state) => state.data)!;
  const updateTask = useRepositoryStore((state) => state.updateTask);
  const addTask = useRepositoryStore((state) => state.addTask);
  const [addingType, setAddingType] = useState<PeriodType | null>(null);
  const [content, setContent] = useState("");
  const currentWeek = weekKey();
  const currentMonth = monthKey();
  const { weekTasks, monthTasks, openTasks, completed, total } = useMemo(() => {
    const weekTasks = data.tasks.filter((task) => task.periodType === "week" && task.periodKey === currentWeek).sort((a, b) => a.order - b.order);
    const monthTasks = data.tasks.filter((task) => task.periodType === "month" && task.periodKey === currentMonth).sort((a, b) => a.order - b.order);
    const currentTasks = [...weekTasks, ...monthTasks];
    return {
      weekTasks,
      monthTasks,
      openTasks: currentTasks.filter((task) => task.status !== "completed").slice(0, 5),
      completed: currentTasks.filter((task) => task.status === "completed").length,
      total: currentTasks.length,
    };
  }, [currentMonth, currentWeek, data.tasks]);
  const progress = total ? Math.round(completed / total * 100) : 0;

  function toggleTask(task: PeriodTask) {
    updateTask({ ...task, status: statusCycle[task.status], updatedAt: new Date().toISOString() });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!addingType || !content.trim()) return;
    const now = new Date().toISOString();
    const tasks = addingType === "week" ? weekTasks : monthTasks;
    addTask({ id: crypto.randomUUID(), periodType: addingType, periodKey: addingType === "week" ? currentWeek : currentMonth, content: content.trim(), status: "not_started", note: "来自今日侧栏", order: tasks.length, createdAt: now, updatedAt: now });
    setContent("");
    setAddingType(null);
  }

  return (
    <aside className="right-rail today-sidebar">
      <section className="side-card today-status-card">
        <div className="today-status-icon"><Sparkles /></div>
        <div className="today-status-main">
          <span>今日状态</span>
          <strong>{records.length ? `已记录 ${records.length} 条` : "还没开始记录"}</strong>
          <p>{total ? `当前任务完成 ${completed}/${total}，进度 ${progress}%` : "本周和本月还没有任务，可先从右侧补一条。"}</p>
        </div>
        <div className="today-status-stats">
          <span><strong>{records.length}</strong><small>记录</small></span>
          <span><strong>{openTasks.length}</strong><small>待办</small></span>
        </div>
      </section>

      <section className="side-card today-focus-card">
        <header className="today-side-heading">
          <div><h2>任务焦点</h2><p>把今天最可能要关联的任务放在这里。</p></div>
          <button type="button" onClick={() => navigate("/tasks")}>全部 <ArrowUpRight /></button>
        </header>
        <div className="today-period-grid">
          <PeriodMiniCard title="本周" subtitle={currentWeek} tasks={weekTasks} onAdd={() => setAddingType("week")} />
          <PeriodMiniCard title="本月" subtitle={currentMonth} tasks={monthTasks} onAdd={() => setAddingType("month")} />
        </div>
        <div className="today-task-focus-list">
          {openTasks.length ? openTasks.map((task) => <TodayTaskRow key={task.id} task={task} onToggle={() => toggleTask(task)} />) : <div className="today-focus-empty"><ListChecks /><span>当前周/月任务都已完成，舒服。需要临时任务可以去任务记录页追加。</span></div>}
        </div>
      </section>

      <Modal open={Boolean(addingType)} title={`添加${addingType === "week" ? "本周任务" : "本月任务"}`} description="从今日侧栏快速补一条当前周期任务。" onClose={() => setAddingType(null)}>
        <form className="modal-form" onSubmit={submit}>
          <label>任务内容<Input autoFocus value={content} onChange={(event) => setContent(event.target.value)} placeholder="例如：完成本周重点工作" /></label>
          <div className="modal-actions"><Button type="button" variant="ghost" onClick={() => setAddingType(null)}>取消</Button><Button type="submit" disabled={!content.trim()}>保存任务</Button></div>
        </form>
      </Modal>
    </aside>
  );
}

function PeriodMiniCard({ title, subtitle, tasks, onAdd }: { title: string; subtitle: string; tasks: PeriodTask[]; onAdd: () => void }) {
  const done = tasks.filter((task) => task.status === "completed").length;
  const width = tasks.length ? done / tasks.length * 100 : 0;
  return (
    <article className="today-period-mini">
      <header><span>{title}</span><button type="button" aria-label={`新增${title}任务`} onClick={onAdd}><Plus /></button></header>
      <strong>{done}/{tasks.length}</strong>
      <small>{subtitle}</small>
      <div className="today-mini-progress"><i style={{ width: `${width}%` }} /></div>
    </article>
  );
}

function TodayTaskRow({ task, onToggle }: { task: PeriodTask; onToggle: () => void }) {
  return (
    <article className={`today-focus-task today-focus-task--${task.periodType}`}>
      <span className={`task-source-badge task-source-badge--${task.periodType}`}>{task.periodType === "week" ? "周任务" : task.periodType === "month" ? "月任务" : "追加任务"}</span>
      <button type="button" className={`task-check task-check--${task.status}`} aria-label="切换任务状态" onClick={onToggle}>
        {task.status === "completed" ? <Check /> : <Circle />}
      </button>
      <div><p>{task.content}</p></div>
    </article>
  );
}
