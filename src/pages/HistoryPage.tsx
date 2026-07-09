import { CalendarDays, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { addDays, addMonths, format, isValid, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RecordList } from "@/components/RecordList";
import { Button, Input } from "@/components/ui";
import { todayKey } from "@/lib/date";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { WorkRecord } from "@/types";

const queryKeys = ["q", "date", "from", "to", "type", "project", "tag", "task"] as const;

export function HistoryPage() {
  const [params, setParams] = useSearchParams();
  const data = useRepositoryStore((state) => state.data)!;
  const taskById = useMemo(() => new Map(data.tasks.map((task) => [task.id, task])), [data.tasks]);

  const query = params.get("q") ?? "";
  const dateFilter = params.get("date") ?? "";
  const fromFilter = params.get("from") ?? "";
  const toFilter = params.get("to") ?? "";
  const tagFilter = params.get("tag") ?? "";
  const projectFilter = params.get("project") ?? "";
  const typeFilter = params.get("type") ?? "";
  const taskFilter = params.get("task") ?? "";
  const deferred = useDeferredValue(query.trim().toLowerCase());

  const hasFilters = queryKeys.some((key) => Boolean(params.get(key)));
  const task = taskFilter ? taskById.get(taskFilter) : undefined;
  const records = useMemo(
    () => data.records
      .filter((record) => {
        if (dateFilter) {
          if (record.date !== dateFilter) return false;
        } else {
          if (fromFilter && record.date < fromFilter) return false;
          if (toFilter && record.date > toFilter) return false;
        }
        if (tagFilter && !record.tags.includes(tagFilter)) return false;
        if (projectFilter && record.project !== projectFilter) return false;
        if (typeFilter && record.type !== typeFilter) return false;
        if (taskFilter && !record.linkedTaskIds.includes(taskFilter)) return false;
        if (!deferred) return true;
        const linkedTaskText = record.linkedTaskIds.map((id) => taskById.get(id)?.content ?? "").join(" ");
        return [record.content, record.type, record.project, ...record.tags, linkedTaskText].join(" ").toLowerCase().includes(deferred);
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    [data.records, dateFilter, deferred, fromFilter, projectFilter, tagFilter, taskById, taskFilter, toFilter, typeFilter],
  );

  function updateParam(key: (typeof queryKeys)[number], value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key === "date" && value) {
        next.delete("from");
        next.delete("to");
      }
      if ((key === "from" || key === "to") && value) next.delete("date");
      return next;
    });
  }

  function clearFilters() {
    setParams((current) => {
      const next = new URLSearchParams(current);
      queryKeys.forEach((key) => next.delete(key));
      return next;
    });
  }

  const dateRangeText = dateFilter ? `${dateFilter} 的工作记录` : fromFilter || toFilter ? `${fromFilter || "最早"} 至 ${toFilter || "今天"} 的工作记录` : "";
  const activeChips = [
    dateRangeText,
    typeFilter ? `工作类型：${typeFilter}` : "",
    projectFilter ? `项目：${projectFilter}` : "",
    tagFilter ? `标签：#${tagFilter}` : "",
    taskFilter ? `任务：${task?.content ?? taskFilter}` : "",
    query.trim() ? `关键词：${query.trim()}` : "",
  ].filter(Boolean);
  const filterDescription = activeChips.length ? `正在查看${activeChips.join(" / ")}` : "在当前仓库的工作痕迹中快速查找。";
  const recordTitle = activeChips.length ? "筛选结果" : "全部记录";

  return (
    <div className="single-page history-page">
      <header className="page-heading">
        <div><h1>历史记录</h1><p>{filterDescription}</p></div>
      </header>

      <section className="history-tools">
        <div className="history-filter-card">
          <label className="history-search">
            <Search />
            <Input value={query} onChange={(event) => updateParam("q", event.target.value)} placeholder="搜索内容、类型、项目、标签或关联任务" />
          </label>

          <div className="history-filter-grid">
            <HistoryDateField label="开始日期" value={dateFilter ? "" : fromFilter} onChange={(value) => updateParam("from", value)} />
            <HistoryDateField label="结束日期" value={dateFilter ? "" : toFilter} onChange={(value) => updateParam("to", value)} />
            <label>工作类型<select className="input" value={typeFilter} onChange={(event) => updateParam("type", event.target.value)}><option value="">全部类型</option>{data.types.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>项目<select className="input" value={projectFilter} onChange={(event) => updateParam("project", event.target.value)}><option value="">全部项目</option>{data.projects.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>标签<select className="input" value={tagFilter} onChange={(event) => updateParam("tag", event.target.value)}><option value="">全部标签</option>{data.tags.map((item) => <option key={item} value={item}>#{item}</option>)}</select></label>
            <label>关联任务<select className="input" value={taskFilter} onChange={(event) => updateParam("task", event.target.value)}><option value="">全部任务</option>{data.tasks.map((item) => <option key={item.id} value={item.id}>{item.content}</option>)}</select></label>
          </div>

          <div className="history-filter-actions">
            <div className="history-filter-chips">
              {dateFilter ? <span>单日：{dateFilter}</span> : null}
              {!dateFilter && (fromFilter || toFilter) ? <span>范围：{fromFilter || "最早"} — {toFilter || "今天"}</span> : null}
              {tagFilter ? <span>#{tagFilter}</span> : null}
              {projectFilter ? <span>{projectFilter}</span> : null}
              {typeFilter ? <span>{typeFilter}</span> : null}
              {taskFilter ? <span>{task?.content ?? taskFilter}</span> : null}
            </div>
            <Button variant="ghost" disabled={!hasFilters} onClick={clearFilters}><X data-icon="inline-start" />清空筛选</Button>
          </div>
        </div>

        <HistoryCalendar records={data.records} selectedDate={dateFilter} onSelectDate={(date) => updateParam("date", date)} />
      </section>

      <RecordList records={records} title={recordTitle} emptyTitle="没有匹配记录" emptyDescription="当前筛选条件下没有记录，可以调整条件或清空筛选后再看。" />
    </div>
  );
}

function HistoryDateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selectedDate = useMemo(() => parseDateValue(value), [value]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [cursor, setCursor] = useState(() => startOfMonth(selectedDate ?? new Date()));
  const firstGridDay = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const days = Array.from({ length: 42 }, (_, index) => addDays(firstGridDay, index));
  const today = todayKey();

  useEffect(() => {
    setDraft(value);
    if (selectedDate) setCursor(startOfMonth(selectedDate));
  }, [selectedDate, value]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        commitDraft();
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  });

  function commitDraft() {
    const next = draft.trim();
    const parsed = parseDateValue(next);
    if (!next) onChange("");
    else if (parsed) onChange(format(parsed, "yyyy-MM-dd"));
    else setDraft(value);
  }

  function selectDay(day: Date) {
    const next = format(day, "yyyy-MM-dd");
    setCursor(startOfMonth(day));
    setDraft(next);
    onChange(next);
    setOpen(false);
  }

  return (
    <div className="history-date-field" ref={rootRef}>
      <span>{label}</span>
      <div className="history-date-shell">
        <CalendarDays />
        <Input
          type="text"
          inputMode="numeric"
          placeholder="YYYY-MM-DD"
          value={draft}
          onFocus={() => setOpen(true)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => !open && commitDraft()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commitDraft();
              setOpen(false);
            }
            if (event.key === "Escape") {
              setDraft(value);
              setOpen(false);
            }
          }}
        />
      </div>
      {open ? (
        <div className="history-date-popover">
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
              const isSelected = dateKey === value;
              return (
                <button
                  type="button"
                  key={dateKey}
                  aria-label={format(day, "yyyy年M月d日")}
                  aria-current={isSelected ? "date" : undefined}
                  className={`${dateKey === today ? "today " : ""}${isSelected ? "selected " : ""}${isCurrentMonth ? "" : "muted"}`.trim()}
                  onClick={() => selectDay(day)}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
          <footer>
            <button type="button" onClick={() => selectDay(new Date())}>今天</button>
            <button type="button" onClick={() => { setDraft(""); onChange(""); setOpen(false); }}>清空</button>
          </footer>
        </div>
      ) : null}
    </div>
  );
}

function HistoryCalendar({ records, selectedDate, onSelectDate }: { records: WorkRecord[]; selectedDate: string; onSelectDate: (date: string) => void }) {
  const selected = selectedDate ? parseISO(selectedDate) : null;
  const [cursor, setCursor] = useState(() => startOfMonth(selected && isValid(selected) ? selected : new Date()));
  const today = todayKey();
  const firstGridDay = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const days = Array.from({ length: 42 }, (_, index) => addDays(firstGridDay, index));
  const recordedDates = useMemo(() => new Set(records.map((record) => record.date)), [records]);

  function selectToday() {
    const now = new Date();
    setCursor(startOfMonth(now));
    onSelectDate(today);
  }

  function selectDay(day: Date) {
    setCursor(startOfMonth(day));
    onSelectDate(format(day, "yyyy-MM-dd"));
  }

  return (
    <section className="history-calendar" aria-label="历史记录日历">
      <header>
        <div><CalendarDays /><strong>{format(cursor, "yyyy年M月")}</strong></div>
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
          const isSelected = dateKey === selectedDate;
          return (
            <button
              type="button"
              key={dateKey}
              aria-label={format(day, "yyyy年M月d日")}
              aria-current={isSelected ? "date" : undefined}
              className={`${dateKey === today ? "today " : ""}${isSelected ? "selected " : ""}${isCurrentMonth ? "" : "muted"}${recordedDates.has(dateKey) ? " has-records" : ""}`.trim()}
              onClick={() => selectDay(day)}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={selectToday}>回到今天</button>
    </section>
  );
}

function parseDateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
}
