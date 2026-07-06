import { ChevronDown, Send } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import { cn } from "@/lib/utils";
import { TagInput } from "@/components/TagInput";
import { frequentWorkTypes } from "@/lib/workTypes";

const typeTone: Record<string, string> = { 仿真计算: "cyan", 模型修改: "green", 问题排查: "orange", 结果输出: "purple", 沟通支持: "teal", 方法沉淀: "yellow" };

export function RecordComposer() {
  const [content, setContent] = useState("");
  const [type, setType] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [project, setProject] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [linkedTaskIds, setLinkedTaskIds] = useState<string[]>([]);
  const data = useRepositoryStore((state) => state.data)!;
  const addRecord = useRepositoryStore((state) => state.addRecord);
  const quickTypes = frequentWorkTypes(data.types, data.records);

  function submit() {
    if (!content.trim()) return;
    const now = new Date();
    addRecord({ id: crypto.randomUUID(), date: format(now, "yyyy-MM-dd"), time: format(now, "HH:mm"), type: type || "其他", project: project.trim(), tags, content: content.trim(), linkedTaskIds, createdAt: now.toISOString(), updatedAt: now.toISOString() });
    setContent(""); setType(""); setProject(""); setTags([]); setLinkedTaskIds([]); setAdvanced(false);
  }

  return (
    <section className="composer">
      <textarea value={content} onChange={(event) => setContent(event.target.value)} onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") submit(); }} placeholder="快速记录今天的工作内容…" aria-label="工作记录内容" />
      {advanced ? <div className="composer-advanced">
        <label>工作类型<select value={type || "其他"} onChange={(event) => setType(event.target.value)}>{data.types.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>项目<input value={project} onChange={(event) => setProject(event.target.value)} placeholder="例如：Adams 接触模型" list="project-options" /><datalist id="project-options">{data.projects.map((item) => <option key={item} value={item} />)}</datalist></label>
        <TagInput value={tags} suggestions={data.tags} onChange={setTags} />
        <fieldset><legend>关联当前任务</legend>{data.tasks.filter((task) => task.status !== "completed").map((task) => <label key={task.id}><input type="checkbox" checked={linkedTaskIds.includes(task.id)} onChange={() => setLinkedTaskIds((current) => current.includes(task.id) ? current.filter((id) => id !== task.id) : [...current, task.id])} />{task.content}</label>)}</fieldset>
      </div> : null}
      <footer>
        <div className="quick-types"><span>快速类型：</span>{quickTypes.map((item) => <button key={item} className={cn("type-chip", `type-chip--${typeTone[item] ?? "neutral"}`, type === item && "type-chip--selected")} onClick={() => setType(type === item ? "" : item)}>{item}</button>)}</div>
        <div className="composer-actions"><button className="advanced-button" onClick={() => setAdvanced((value) => !value)}>更多字段 <ChevronDown className={advanced ? "rotated" : ""} /></button><button className="send-button" disabled={!content.trim()} onClick={submit}><Send /> 保存记录</button></div>
      </footer>
    </section>
  );
}
