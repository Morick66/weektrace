import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { addMonths, addWeeks, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { zhCN } from "date-fns/locale";
import { RecordList } from "@/components/RecordList";
import { TaskPanel } from "@/components/TaskPanel";
import { PeriodSummaryModal } from "@/components/PeriodSummaryModal";
import { Button } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodType } from "@/types";

export function PeriodPage({ type }: { type: PeriodType }) {
  const [cursor, setCursor] = useState(new Date());
  const [summaryOpen, setSummaryOpen] = useState(false);
  const data = useRepositoryStore((state) => state.data)!;
  const range = type === "week"
    ? [startOfWeek(cursor, { weekStartsOn: 1 }), endOfWeek(cursor, { weekStartsOn: 1 })]
    : [startOfMonth(cursor), endOfMonth(cursor)];
  const records = useMemo(() => data.records.filter((record) => record.date >= format(range[0], "yyyy-MM-dd") && record.date <= format(range[1], "yyyy-MM-dd")).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)), [data.records, range[0].getTime(), range[1].getTime()]);
  const move = (amount: number) => setCursor((date) => type === "week" ? addWeeks(date, amount) : addMonths(date, amount));
  const periodKey = type === "week" ? weekKey(cursor) : monthKey(cursor);
  const tasks = data.tasks.filter((task) => task.periodType === type && task.periodKey === periodKey);
  return <div className="single-page"><header className="period-header"><div><h1>{type === "week" ? "本周视图" : "本月视图"}</h1><p>{periodKey} · {format(range[0], "M月d日", { locale: zhCN })}—{format(range[1], "M月d日", { locale: zhCN })}</p></div><div className="period-header-actions"><Button variant="secondary" onClick={() => setSummaryOpen(true)}><FileText data-icon="inline-start" />查看{type === "week" ? "周" : "月"}总结</Button><div className="period-nav"><button onClick={() => move(-1)} aria-label={type === "week" ? "上一周" : "上个月"}><ChevronLeft /></button><button onClick={() => setCursor(new Date())}>回到当前</button><button onClick={() => move(1)} aria-label={type === "week" ? "下一周" : "下个月"}><ChevronRight /></button></div></div></header><div className="period-grid"><div><RecordList records={records} title={type === "week" ? "本周记录" : "本月记录"} /></div><aside><TaskPanel type={type} value={periodKey} /></aside></div><PeriodSummaryModal open={summaryOpen} type={type} periodKey={periodKey} records={records} tasks={tasks} onClose={() => setSummaryOpen(false)} /></div>;
}
