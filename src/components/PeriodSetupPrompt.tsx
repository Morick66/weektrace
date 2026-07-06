import { useState } from "react";
import { Button, Modal, Textarea } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";

export function PeriodSetupPrompt() {
  const data = useRepositoryStore((state) => state.data)!;
  const addTask = useRepositoryStore((state) => state.addTask);
  const currentWeek = weekKey();
  const currentMonth = monthKey();
  const needsWeek = !data.tasks.some((task) => task.periodType === "week" && task.periodKey === currentWeek);
  const needsMonth = !data.tasks.some((task) => task.periodType === "month" && task.periodKey === currentMonth);
  const dismissKey = `zhouji:period-prompt:${data.repositoryId}:${currentWeek}:${currentMonth}`;
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(dismissKey) === "1");
  const [weekTasks, setWeekTasks] = useState("");
  const [monthTasks, setMonthTasks] = useState("");
  const open = !dismissed && (needsWeek || needsMonth);

  function close() { sessionStorage.setItem(dismissKey, "1"); setDismissed(true); }
  function save() {
    const now = new Date().toISOString();
    const batches = [
      { enabled: needsWeek, type: "week" as const, key: currentWeek, value: weekTasks },
      { enabled: needsMonth, type: "month" as const, key: currentMonth, value: monthTasks },
    ];
    for (const batch of batches) {
      if (!batch.enabled) continue;
      batch.value.split("\n").map((line) => line.trim()).filter(Boolean).forEach((content, order) => addTask({ id: crypto.randomUUID(), periodType: batch.type, periodKey: batch.key, content, status: "not_started", note: "来自公司 OA", order, createdAt: now, updatedAt: now }));
    }
    close();
  }

  return <Modal open={open} title="先把周期任务放在眼前" description="从公司 OA 抄录即可，每行一项；也可以暂时跳过。" onClose={close}><div className="modal-form period-setup">{needsMonth ? <label>本月任务 · {currentMonth}<Textarea rows={4} value={monthTasks} onChange={(event) => setMonthTasks(event.target.value)} placeholder={"完成本月重点仿真项目\n整理阶段性分析结论"} /></label> : null}{needsWeek ? <label>本周任务 · {currentWeek}<Textarea rows={4} value={weekTasks} onChange={(event) => setWeekTasks(event.target.value)} placeholder={"完成 XX 机构模型复算\n输出接触参数对比结果"} /></label> : null}<div className="modal-actions"><Button variant="ghost" onClick={close}>稍后设置</Button><Button onClick={save} disabled={!weekTasks.trim() && !monthTasks.trim()}>保存任务</Button></div></div></Modal>;
}
