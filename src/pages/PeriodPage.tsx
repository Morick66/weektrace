import { CalendarDays, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { zhCN } from "date-fns/locale";
import { RecordList } from "@/components/RecordList";
import { TaskPanel } from "@/components/TaskPanel";
import { PeriodSummaryModal } from "@/components/PeriodSummaryModal";
import { Button } from "@/components/ui";
import { monthKey, weekKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodType, WorkRecord } from "@/types";

export function PeriodPage({ type }: { type: PeriodType }) {
  const [cursor, setCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const data = useRepositoryStore((state) => state.data)!;
  const range = type === "week"
    ? [startOfWeek(cursor, { weekStartsOn: 1 }), endOfWeek(cursor, { weekStartsOn: 1 })]
    : [startOfMonth(cursor), endOfMonth(cursor)];
  const periodKey = type === "week" ? weekKey(cursor) : monthKey(cursor);
  const records = useMemo(() => data.records.filter((record) => record.date >= format(range[0], "yyyy-MM-dd") && record.date <= format(range[1], "yyyy-MM-dd")).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)), [data.records, range[0].getTime(), range[1].getTime()]);
  const visibleRecords = useMemo(() => selectedDate ? records.filter((record) => record.date === selectedDate) : records, [records, selectedDate]);
  const recordCountByDate = useMemo(() => {
    const counts = new Map<string, number>();
    records.forEach((record) => counts.set(record.date, (counts.get(record.date) ?? 0) + 1));
    return counts;
  }, [records]);
  const tasks = data.tasks.filter((task) => task.periodType === type && task.periodKey === periodKey);

  useEffect(() => {
    setSelectedDate(null);
  }, [periodKey, type]);

  function move(amount: number) {
    setCursor((date) => type === "week" ? addWeeks(date, amount) : addMonths(date, amount));
  }

  function backToCurrent() {
    setCursor(new Date());
  }

  const recordTitle = selectedDate ? `${format(new Date(`${selectedDate}T00:00:00`), "M月d日记录", { locale: zhCN })}` : type === "week" ? "本周记录" : "本月记录";

  return (
    <div className="single-page">
      <header className="period-header">
        <div><h1>{type === "week" ? "本周视图" : "本月视图"}</h1><p>{periodKey} · {format(range[0], "M月d日", { locale: zhCN })}—{format(range[1], "M月d日", { locale: zhCN })}</p></div>
        <div className="period-header-actions">
          <Button variant="secondary" onClick={() => setSummaryOpen(true)}><FileText data-icon="inline-start" />查看{type === "week" ? "周" : "月"}总结</Button>
          <div className="period-nav"><button onClick={() => move(-1)} aria-label={type === "week" ? "上一周" : "上个月"}><ChevronLeft /></button><button onClick={backToCurrent}>回到当前</button><button onClick={() => move(1)} aria-label={type === "week" ? "下一周" : "下个月"}><ChevronRight /></button></div>
        </div>
      </header>
      <div className="period-grid">
        <div>
          <RecordList records={visibleRecords} title={recordTitle} emptyTitle={selectedDate ? "这一天还没有记录" : "这个周期还没有记录"} emptyDescription={selectedDate ? "可以切换到其他日期，或回到全部周期记录。" : "本周期内还没有工作记录。"} />
        </div>
        <aside className="period-side-rail">
          <PeriodDateSelector type={type} cursor={cursor} range={range} selectedDate={selectedDate} recordCountByDate={recordCountByDate} onSelect={setSelectedDate} onClear={() => setSelectedDate(null)} />
          <TaskPanel type={type} value={periodKey} />
        </aside>
      </div>
      <PeriodSummaryModal open={summaryOpen} type={type} periodKey={periodKey} records={records} tasks={tasks} onClose={() => setSummaryOpen(false)} />
    </div>
  );
}

function PeriodDateSelector({ type, cursor, range, selectedDate, recordCountByDate, onSelect, onClear }: { type: PeriodType; cursor: Date; range: Date[]; selectedDate: string | null; recordCountByDate: Map<string, number>; onSelect: (date: string) => void; onClear: () => void }) {
  const days = useMemo(() => {
    if (type === "week") return Array.from({ length: 7 }, (_, index) => addDays(range[0], index));
    const firstGridDay = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    return Array.from({ length: 42 }, (_, index) => addDays(firstGridDay, index));
  }, [cursor, range, type]);

  return (
    <section className={`period-date-card period-date-card--${type}`}>
      <header>
        <div><CalendarDays /><span>{type === "week" ? "本周日期" : `${format(cursor, "yyyy年M月", { locale: zhCN })}`}</span></div>
        {selectedDate ? <button type="button" onClick={onClear}>查看全部</button> : <span>{Array.from(recordCountByDate.values()).reduce((sum, count) => sum + count, 0)} 条记录</span>}
      </header>
      <div className={type === "week" ? "period-week-strip" : "period-month-calendar"}>
        {type === "month" ? <><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></> : null}
        {days.map((day) => {
          const dateKey = format(day, "yyyy-MM-dd");
          const count = recordCountByDate.get(dateKey) ?? 0;
          const outside = type === "month" && day.getMonth() !== cursor.getMonth();
          return (
            <button type="button" key={dateKey} className={`${selectedDate === dateKey ? "selected " : ""}${outside ? "outside " : ""}${count ? "has-records" : ""}`.trim()} disabled={outside} onClick={() => onSelect(dateKey)}>
              <strong>{type === "week" ? format(day, "EEE", { locale: zhCN }) : day.getDate()}</strong>
              {type === "week" ? <small>{format(day, "M.d")}</small> : null}
              {count ? <em>{count}</em> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
