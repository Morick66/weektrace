import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, format, getISOWeek, startOfMonth, startOfWeek } from "date-fns";
import { zhCN } from "date-fns/locale";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecordComposer } from "@/components/RecordComposer";
import { RecordList } from "@/components/RecordList";
import { TaskPanel } from "@/components/TaskPanel";
import { PeriodSetupPrompt } from "@/components/PeriodSetupPrompt";
import { todayKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";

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
      <aside className="right-rail"><TaskPanel type="week" compact /><TaskPanel type="month" compact /><CalendarCard /></aside>
    </div>
  );
}

function CalendarCard() {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const navigate = useNavigate();
  const records = useRepositoryStore((state) => state.data!.records);
  const today = todayKey();
  const firstGridDay = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const days = Array.from({ length: 42 }, (_, index) => addDays(firstGridDay, index));
  const recordedDates = new Set(records.map((record) => record.date));

  function openDate(date: Date) {
    const dateKey = format(date, "yyyy-MM-dd");
    navigate(dateKey === today ? "/today" : `/history?date=${dateKey}`);
  }

  return (
    <section className="side-card calendar-card">
      <header>
        <strong>{format(cursor, "yyyy年M月")}</strong>
        <div className="calendar-nav">
          <button type="button" aria-label="上个月" onClick={() => setCursor((date) => addMonths(date, -1))}><ChevronLeft /></button>
          <button type="button" aria-label="下个月" onClick={() => setCursor((date) => addMonths(date, 1))}><ChevronRight /></button>
        </div>
      </header>
      <div className="calendar-grid calendar-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
      <div className="calendar-grid">
        {days.map((day) => {
          const dateKey = format(day, "yyyy-MM-dd");
          const isCurrentMonth = day.getMonth() === cursor.getMonth();
          return (
            <button
              type="button"
              key={dateKey}
              aria-label={format(day, "yyyy年M月d日")}
              aria-current={dateKey === today ? "date" : undefined}
              className={`${dateKey === today ? "today " : ""}${isCurrentMonth ? "" : "muted"}${recordedDates.has(dateKey) ? " has-records" : ""}`.trim()}
              onClick={() => openDate(day)}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={() => { setCursor(startOfMonth(new Date())); navigate("/today"); }}>回到今天</button>
    </section>
  );
}
