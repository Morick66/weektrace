import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RecordList } from "@/components/RecordList";
import { Input } from "@/components/ui";
import { useRepositoryStore } from "@/store/useRepositoryStore";

export function HistoryPage() {
  const [params] = useSearchParams();
  const tagFilter = params.get("tag") ?? "";
  const projectFilter = params.get("project") ?? "";
  const typeFilter = params.get("type") ?? "";
  const dateFilter = params.get("date") ?? "";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const data = useRepositoryStore((state) => state.data)!;
  const records = data.records.filter((record) => (!dateFilter || record.date === dateFilter) && (!tagFilter || record.tags.includes(tagFilter)) && (!projectFilter || record.project === projectFilter) && (!typeFilter || record.type === typeFilter) && (!deferred || [record.content, record.type, record.project, ...record.tags].join(" ").toLowerCase().includes(deferred)));
  const filterDescription = dateFilter ? `正在查看 ${dateFilter} 的工作记录` : tagFilter ? `正在查看标签：#${tagFilter}` : projectFilter ? `正在查看项目：${projectFilter}` : typeFilter ? `正在查看工作类型：${typeFilter}` : "在当前仓库的工作痕迹中快速查找。";
  return <div className="single-page"><header className="page-heading"><div><h1>历史记录</h1><p>{filterDescription}</p></div></header><label className="history-search"><Search /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索内容、类型、项目或标签" /></label><RecordList records={records} title={dateFilter ? `${dateFilter} 的记录` : tagFilter || projectFilter || typeFilter || deferred ? "筛选结果" : "全部记录"} /></div>;
}
