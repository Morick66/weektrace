import { ArrowDown, ArrowUp, BriefcaseBusiness, FolderKanban, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, EmptyState, Input, Modal } from "@/components/ui";
import { normalizeTag } from "@/lib/tags";
import { useRepositoryStore } from "@/store/useRepositoryStore";

export type ManageMode = "projects" | "tags" | "types";

const config = {
  projects: { title: "项目", description: "使用项目归类和聚合相关工作记录。", item: "项目", icon: FolderKanban },
  tags: { title: "标签管理", description: "维护常用标签，并同步整理历史记录。", item: "标签", icon: Tags },
  types: { title: "工作类型", description: "维护记录类型及快速类型的显示顺序。", item: "工作类型", icon: BriefcaseBusiness },
} as const;

export function ManagePage({ mode, embedded = false }: { mode: ManageMode; embedded?: boolean }) {
  const [editor, setEditor] = useState<{ mode: "add" | "rename"; original?: string } | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const data = useRepositoryStore((state) => state.data)!;
  const navigate = useNavigate();
  const definition = config[mode];
  const items = mode === "projects" ? data.projects : mode === "tags" ? data.tags : data.types;
  const Icon = definition.icon;
  const add = useRepositoryStore((state) => mode === "projects" ? state.addProject : mode === "tags" ? state.addTag : state.addWorkType);
  const rename = useRepositoryStore((state) => mode === "projects" ? state.renameProject : mode === "tags" ? state.renameTag : state.renameWorkType);
  const deleteItem = useRepositoryStore((state) => mode === "projects" ? state.deleteProject : mode === "tags" ? state.deleteTag : state.deleteWorkType);
  const moveWorkType = useRepositoryStore((state) => state.moveWorkType);

  function usageCount(item: string) {
    return data.records.filter((record) => mode === "projects" ? record.project === item : mode === "tags" ? record.tags.includes(item) : record.type === item).length;
  }
  function openEditor(editorMode: "add" | "rename", original?: string) {
    setEditor({ mode: editorMode, original }); setName(original ?? ""); setError("");
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const normalized = normalizeTag(name);
    if (!normalized) { setError(`${definition.item}名称不能为空`); return; }
    const succeeded = editor?.mode === "add" ? add(normalized) : editor?.original ? rename(editor.original, normalized) : false;
    if (!succeeded) { setError(editor?.mode === "add" ? `这个${definition.item}已经存在` : `无法重命名这个${definition.item}`); return; }
    setEditor(null);
  }
  function confirmDelete() {
    if (!deleting) return;
    deleteItem(deleting); setDeleting(null);
  }
  function openHistory(item: string) {
    const key = mode === "projects" ? "project" : mode === "tags" ? "tag" : "type";
    navigate(`/history?${key}=${encodeURIComponent(item)}`);
  }
  const deleteDescription = mode === "projects" ? "历史记录中的项目字段会被清空。" : mode === "tags" ? "该标签会从常用标签库和全部历史记录中彻底移除。" : "历史记录中使用该类型的记录会统一改为“其他”。";

  return <div className={embedded ? "organization-panel" : "single-page"}><header className="page-heading"><div><h1>{definition.title}</h1><p>{definition.description}</p></div><Button onClick={() => openEditor("add")}><Plus data-icon="inline-start" />新建{definition.item}</Button></header>
    {items.length ? <div className="manage-list tag-manage-list">{items.map((item, index) => { const protectedType = mode === "types" && item === "其他"; return <article className="tag-manage-card" key={item}><button className="catalog-card-main" onClick={() => openHistory(item)}><span><Icon /></span><strong>{item}</strong><small>{usageCount(item)} 条记录{protectedType ? " · 系统兜底" : ""}</small></button><div className="manage-actions">{mode === "types" ? <><button className="icon-button" disabled={index === 0} aria-label={`上移工作类型 ${item}`} onClick={() => moveWorkType(item, -1)}><ArrowUp /></button><button className="icon-button" disabled={index === items.length - 1} aria-label={`下移工作类型 ${item}`} onClick={() => moveWorkType(item, 1)}><ArrowDown /></button></> : null}<button className="icon-button" disabled={protectedType} aria-label={`重命名${definition.item} ${item}`} onClick={() => openEditor("rename", item)}><Pencil /></button><button className="icon-button" disabled={protectedType} aria-label={`删除${definition.item} ${item}`} onClick={() => setDeleting(item)}><Trash2 /></button></div></article>; })}</div> : <EmptyState icon={<Icon />} title={`还没有${definition.item}`} description={`创建${definition.item}，或在记录中使用后自动汇总到这里。`} action={<Button onClick={() => openEditor("add")}><Plus data-icon="inline-start" />新建{definition.item}</Button>} />}
    <Modal open={Boolean(editor)} title={editor?.mode === "add" ? `新建${definition.item}` : `重命名${definition.item}`} description={editor?.mode === "rename" ? "重命名会同步更新全部历史记录；若新名称已存在，将自动合并。" : "新建内容仅保存在当前仓库中。"} onClose={() => setEditor(null)}><form className="modal-form" onSubmit={submit}><label>{definition.item}名称<Input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(""); }} /></label>{error ? <p className="field-error">{error}</p> : null}<div className="modal-actions"><Button type="button" variant="ghost" onClick={() => setEditor(null)}>取消</Button><Button type="submit">{editor?.mode === "add" ? "创建" : "保存"}</Button></div></form></Modal>
    <Modal open={Boolean(deleting)} title={`删除${definition.item}“${deleting ?? ""}”`} description={deleteDescription} onClose={() => setDeleting(null)}><div className="modal-form"><p className="destructive-note">这项操作会全局修改当前仓库中的相关记录。</p><div className="modal-actions"><Button variant="ghost" onClick={() => setDeleting(null)}>取消</Button><Button variant="danger" onClick={confirmDelete}>确认全局删除</Button></div></div></Modal>
  </div>;
}
