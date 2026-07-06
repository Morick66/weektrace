import { Bookmark, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { WorkRecord } from "@/types";
import { Button, Input, Modal, Textarea } from "@/components/ui";
import { TagInput } from "@/components/TagInput";

export function RecordList({ records, title = "工作记录" }: { records: WorkRecord[]; title?: string }) {
  const [editing, setEditing] = useState<WorkRecord | null>(null);
  const updateRecord = useRepositoryStore((state) => state.updateRecord);
  const deleteRecord = useRepositoryStore((state) => state.deleteRecord);
  const tagSuggestions = useRepositoryStore((state) => state.data?.tags ?? []);
  const typeSuggestions = useRepositoryStore((state) => state.data?.types ?? []);
  return (
    <section className="records-section">
      <header className="records-header"><h2>{title} <span>({records.length})</span></h2><button className="filter-button">按时间排序 <MoreHorizontal /></button></header>
      <div className="record-list">
        {records.length ? records.map((record) => (
          <article className="record-card" key={record.id}>
            <time>{record.time}</time><span className="record-dot" />
            <div className="record-content"><div className="record-meta"><span className="record-type">{record.type}</span>{record.project ? <span className="record-tag">#{record.project}</span> : null}{record.tags.map((tag) => <span className="record-tag" key={tag}>#{tag}</span>)}</div><p>{record.content}</p></div>
            <button className="icon-button bookmark" aria-label="标记"><Bookmark /></button>
            <div className="record-actions"><button className="icon-button" aria-label="编辑" onClick={() => setEditing(record)}><Pencil /></button><button className="icon-button" aria-label="删除" onClick={() => window.confirm("确定删除这条工作记录吗？") && deleteRecord(record.id)}><Trash2 /></button></div>
          </article>
        )) : <div className="records-empty"><span>今天还没有记录</span><p>写下第一条工作事实，让这一周有迹可循。</p></div>}
      </div>
      <Modal open={Boolean(editing)} title="编辑记录" onClose={() => setEditing(null)}>
        {editing ? <div className="modal-form record-edit-form"><label>记录内容<Textarea rows={5} value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} /></label><div className="edit-fields"><label>工作类型<select className="input" value={editing.type} onChange={(event) => setEditing({ ...editing, type: event.target.value })}>{typeSuggestions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>项目<Input value={editing.project} onChange={(event) => setEditing({ ...editing, project: event.target.value })} /></label></div><TagInput value={editing.tags} suggestions={tagSuggestions} onChange={(tags) => setEditing({ ...editing, tags })} /><div className="modal-actions"><Button variant="ghost" onClick={() => setEditing(null)}>取消</Button><Button disabled={!editing.content.trim()} onClick={() => { updateRecord({ ...editing, content: editing.content.trim(), updatedAt: new Date().toISOString() }); setEditing(null); }}>保存修改</Button></div></div> : null}
      </Modal>
    </section>
  );
}
