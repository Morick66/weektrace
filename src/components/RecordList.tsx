import { Link2, Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { WorkRecord } from "@/types";
import { Button, Modal, Textarea } from "@/components/ui";
import { TagInput } from "@/components/TagInput";
import { SuggestionInput } from "@/components/SuggestionInput";

export function RecordList({ records, title = "工作记录", emptyTitle = "今天还没有记录", emptyDescription = "写下第一条工作事实，让这一周有迹可循。" }: { records: WorkRecord[]; title?: string; emptyTitle?: string; emptyDescription?: string }) {
  const [editing, setEditing] = useState<WorkRecord | null>(null);
  const navigate = useNavigate();
  const updateRecord = useRepositoryStore((state) => state.updateRecord);
  const deleteRecord = useRepositoryStore((state) => state.deleteRecord);
  const data = useRepositoryStore((state) => state.data)!;
  const tagSuggestions = data.tags;
  const typeSuggestions = data.types;
  const showRecordTime = data.preferences.recordTimeMode === "time";
  const showLinkedTasks = data.preferences.showLinkedTasks;
  const confirmBeforeDelete = data.preferences.confirmBeforeDelete;
  const taskById = useMemo(() => new Map(data.tasks.map((task) => [task.id, task])), [data.tasks]);
  const linkableTasks = data.tasks.filter((task) => task.status !== "completed" || editing?.linkedTaskIds.includes(task.id));

  function toggleEditingTask(taskId: string) {
    if (!editing) return;
    setEditing({ ...editing, linkedTaskIds: editing.linkedTaskIds.includes(taskId) ? editing.linkedTaskIds.filter((id) => id !== taskId) : [...editing.linkedTaskIds, taskId] });
  }

  function confirmDelete(recordId: string) {
    if (!confirmBeforeDelete || window.confirm("确定删除这条工作记录吗？")) deleteRecord(recordId);
  }

  return (
    <section className={`records-section records-section--${data.preferences.recordCardDensity} ${showRecordTime ? "" : "records-section--no-time"}`}>
      <header className="records-header"><h2>{title} <span>({records.length})</span></h2></header>
      <div className="record-list">
        {records.length ? records.map((record) => (
          <article className="record-card" key={record.id}>
            {showRecordTime ? <time>{record.time}</time> : null}<span className="record-dot" />
            <div className="record-content"><div className="record-meta"><span className="record-type">{record.type}</span>{record.project ? <span className="record-tag">#{record.project}</span> : null}{record.tags.map((tag) => <span className="record-tag" key={tag}>#{tag}</span>)}</div><p>{record.content}</p>{showLinkedTasks && record.linkedTaskIds.length ? <div className="record-linked-tasks">{record.linkedTaskIds.map((taskId) => { const task = taskById.get(taskId); return task ? <button type="button" key={taskId} className={`linked-task linked-task--${task.status}`} onClick={() => navigate(`/history?task=${encodeURIComponent(taskId)}`)}><Link2 />{task.content}</button> : null; })}</div> : null}</div>
            <div className="record-actions"><button className="icon-button" aria-label="编辑" onClick={() => setEditing(record)}><Pencil /></button><button className="icon-button" aria-label="删除" onClick={() => confirmDelete(record.id)}><Trash2 /></button></div>
          </article>
        )) : <div className="records-empty"><span>{emptyTitle}</span><p>{emptyDescription}</p></div>}
      </div>
      <Modal open={Boolean(editing)} title="编辑记录" onClose={() => setEditing(null)}>
        {editing ? <div className="modal-form record-edit-form"><label>记录内容<Textarea rows={5} value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} /></label><div className="edit-fields"><label>工作类型<select className="input" value={editing.type} onChange={(event) => setEditing({ ...editing, type: event.target.value })}>{typeSuggestions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><SuggestionInput label="项目" value={editing.project} suggestions={data.projects} onChange={(project) => setEditing({ ...editing, project })} placeholder="选择或创建项目" /></div><TagInput value={editing.tags} suggestions={tagSuggestions} onChange={(tags) => setEditing({ ...editing, tags })} />{linkableTasks.length ? <fieldset className="linked-task-field"><legend>关联任务</legend>{linkableTasks.map((task) => <label key={task.id}><input type="checkbox" checked={editing.linkedTaskIds.includes(task.id)} onChange={() => toggleEditingTask(task.id)} />{task.content}</label>)}</fieldset> : null}<div className="modal-actions"><Button variant="ghost" onClick={() => setEditing(null)}>取消</Button><Button disabled={!editing.content.trim()} onClick={() => { updateRecord({ ...editing, content: editing.content.trim(), project: editing.project.trim(), updatedAt: new Date().toISOString() }); setEditing(null); }}>保存修改</Button></div></div> : null}
      </Modal>
    </section>
  );
}
