import { BriefcaseBusiness, FolderKanban, Tags } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ManagePage, type ManageMode } from "@/pages/ManagePage";

const tabs: Array<{ mode: ManageMode; label: string; icon: typeof FolderKanban }> = [
  { mode: "projects", label: "项目", icon: FolderKanban },
  { mode: "types", label: "工作类型", icon: BriefcaseBusiness },
  { mode: "tags", label: "标签", icon: Tags },
];

export function OrganizationPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const mode: ManageMode = requested === "types" || requested === "tags" ? requested : "projects";
  return <div className="single-page organization-page">
    <header className="page-heading organization-heading"><div><h1>组织管理</h1><p>用项目、工作类型和标签组织当前仓库中的工作记录。</p></div><nav className="organization-tabs" aria-label="组织方式">{tabs.map(({ mode: itemMode, label, icon: Icon }) => <button type="button" key={itemMode} className={mode === itemMode ? "active" : ""} aria-current={mode === itemMode ? "page" : undefined} onClick={() => setParams({ tab: itemMode })}><Icon />{label}</button>)}</nav></header>
    <ManagePage mode={mode} embedded />
  </div>;
}
