import { FileText, RefreshCw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { Button, Textarea } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { generateSummary } from "@/lib/summary";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodType } from "@/types";

export function SummariesPage() {
  const [type, setType] = useState<PeriodType>("week");
  const data = useRepositoryStore((state) => state.data)!;
  const saveSummary = useRepositoryStore((state) => state.saveSummary);
  const key = type === "week" ? weekKey() : monthKey();
  const saved = data.summaries.find((item) => item.periodType === type && item.periodKey === key);
  const [content, setContent] = useState(saved?.content ?? "");
  useEffect(() => setContent(saved?.content ?? ""), [type, saved?.updatedAt]);
  const start = type === "week" ? startOfWeek(new Date(), { weekStartsOn: 1 }) : startOfMonth(new Date());
  const end = type === "week" ? endOfWeek(new Date(), { weekStartsOn: 1 }) : endOfMonth(new Date());
  const records = data.records.filter((record) => record.date >= format(start, "yyyy-MM-dd") && record.date <= format(end, "yyyy-MM-dd"));
  const tasks = data.tasks.filter((task) => task.periodType === type && task.periodKey === key);
  function generate() { if (content && !window.confirm("重新生成会覆盖当前编辑内容，继续吗？")) return; setContent(generateSummary(type, key, records, tasks)); }
  function save() { const now = new Date().toISOString(); saveSummary({ id: saved?.id ?? crypto.randomUUID(), periodType: type, periodKey: key, content, sourceRecordIds: records.map((item) => item.id), sourceTaskIds: tasks.map((item) => item.id), generatedAt: saved?.generatedAt ?? now, updatedAt: now }); }
  return <div className="single-page summary-page"><header className="page-heading"><div><h1>周期总结</h1><p>从真实日志和任务完成情况中，整理可继续编辑的本地总结。</p></div></header><div className="summary-tabs"><button className={type === "week" ? "active" : ""} onClick={() => setType("week")}>周总结</button><button className={type === "month" ? "active" : ""} onClick={() => setType("month")}>月总结</button></div><section className="summary-workspace"><aside><div className="summary-source"><FileText /><h2>{key}</h2><p>{records.length} 条工作记录</p><p>{tasks.length} 项周期任务</p><p>{tasks.filter((item) => item.status === "completed").length} 项已经完成</p></div><Button variant="secondary" onClick={generate}><RefreshCw data-icon="inline-start" />{content ? "重新生成" : "生成总结"}</Button></aside><div className="summary-editor"><header><strong>{type === "week" ? "本周总结草稿" : "本月总结草稿"}</strong><Button onClick={save} disabled={!content.trim()}><Save data-icon="inline-start" />保存</Button></header><Textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="点击“生成总结”，或直接在这里开始写…" /></div></section></div>;
}
