import { ChevronDown, Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import { cn } from "@/lib/utils";
import { TagInput } from "@/components/TagInput";
import { SuggestionInput } from "@/components/SuggestionInput";
import { parseRecordShortcuts } from "@/lib/recordShortcuts";
import { uniqueTags } from "@/lib/tags";
import { frequentWorkTypes } from "@/lib/workTypes";

const typeTone: Record<string, string> = { 执行推进: "cyan", 问题处理: "orange", 沟通协作: "teal", 资料学习: "green", 结果输出: "purple", 方法沉淀: "yellow" };
const shortcutLabels: Record<string, string> = { "@": "工作类型", "~": "项目", "#": "标签" };

export function RecordComposer() {
  const [content, setContent] = useState("");
  const [cursor, setCursor] = useState(0);
  const [shortcutOpen, setShortcutOpen] = useState(true);
  const [activeShortcutIndex, setActiveShortcutIndex] = useState(0);
  const [type, setType] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [project, setProject] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [linkedTaskIds, setLinkedTaskIds] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const data = useRepositoryStore((state) => state.data)!;
  const addRecord = useRepositoryStore((state) => state.addRecord);
  const addWorkType = useRepositoryStore((state) => state.addWorkType);
  const quickTypes = frequentWorkTypes(data.types, data.records);
  const preferences = data.preferences;
  const shortcut = useMemo(() => {
    if (!preferences.shortcutSuggestions) return null;
    const beforeCursor = content.slice(0, cursor);
    const tokenStart = Math.max(beforeCursor.lastIndexOf(" "), beforeCursor.lastIndexOf("\n"), beforeCursor.lastIndexOf("\t")) + 1;
    const token = beforeCursor.slice(tokenStart);
    const marker = token[0];
    if (marker !== "@" && marker !== "~" && marker !== "#") return null;
    const query = token.slice(1).toLocaleLowerCase();
    const source = marker === "@" ? data.types : marker === "~" ? data.projects : data.tags;
    const selectedTags = new Set(tags.map((tag) => tag.toLocaleLowerCase()));
    const suggestions = source.filter((item) => (marker !== "#" || !selectedTags.has(item.toLocaleLowerCase())) && (!query || item.toLocaleLowerCase().includes(query))).slice(0, 8);
    return { marker, query, suggestions, tokenStart, tokenEnd: cursor };
  }, [content, cursor, data.projects, data.tags, data.types, preferences.shortcutSuggestions, tags]);
  const shortcutVisible = shortcutOpen && shortcut !== null;

  useEffect(() => {
    setActiveShortcutIndex(0);
  }, [shortcut?.marker, shortcut?.query]);

  useEffect(() => {
    setAdvanced(preferences.defaultAdvancedFields);
  }, [preferences.defaultAdvancedFields]);

  function submit() {
    if (!content.trim()) return;
    const parsed = parseRecordShortcuts(content);
    const recordContent = parsed.content || content.trim();
    const recordType = type || parsed.type || "其他";
    const recordProject = project.trim() || parsed.project;
    const recordTags = uniqueTags([...tags, ...parsed.tags]);
    if (recordType && !data.types.some((item) => item.toLocaleLowerCase() === recordType.toLocaleLowerCase())) addWorkType(recordType);
    const now = new Date();
    addRecord({ id: crypto.randomUUID(), date: format(now, "yyyy-MM-dd"), time: preferences.recordTimeMode === "time" ? format(now, "HH:mm") : "", type: recordType, project: recordProject, tags: recordTags, content: recordContent, linkedTaskIds, createdAt: now.toISOString(), updatedAt: now.toISOString() });
    setContent(""); setType(""); setProject(""); setTags([]); setLinkedTaskIds([]); setAdvanced(preferences.defaultAdvancedFields);
  }

  function updateCursor(element: HTMLTextAreaElement) {
    setCursor(element.selectionStart);
  }

  function updateContent(value: string, selectionStart: number) {
    setContent(value);
    setCursor(selectionStart);
    setShortcutOpen(true);
  }

  function chooseShortcut(value: string) {
    if (!shortcut) return;
    const next = `${content.slice(0, shortcut.tokenStart)}${shortcut.marker}${value} ${content.slice(shortcut.tokenEnd)}`;
    const nextCursor = shortcut.tokenStart + value.length + 2;
    setContent(next);
    setCursor(nextCursor);
    setShortcutOpen(false);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (shortcutVisible && shortcut.suggestions.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      setActiveShortcutIndex((index) => {
        const step = event.key === "ArrowDown" ? 1 : -1;
        return (index + step + shortcut.suggestions.length) % shortcut.suggestions.length;
      });
      return;
    }
    if (shortcutVisible && shortcut.suggestions.length && (event.key === "Enter" || event.key === "Tab") && !(event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      chooseShortcut(shortcut.suggestions[activeShortcutIndex] ?? shortcut.suggestions[0]);
      return;
    }
    if (shortcutVisible && event.key === "Escape") {
      event.preventDefault();
      setShortcutOpen(false);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") submit();
  }

  return (
    <section className="composer">
      <div className="composer-input-shell">
        <textarea ref={textareaRef} value={content} onChange={(event) => updateContent(event.target.value, event.target.selectionStart)} onClick={(event) => { updateCursor(event.currentTarget); setShortcutOpen(true); }} onKeyUp={(event) => updateCursor(event.currentTarget)} onSelect={(event) => updateCursor(event.currentTarget)} onKeyDown={handleComposerKeyDown} placeholder="快速记录今天的工作内容… 例如：完成方案整理 @执行推进 ~重点项目 #重要结论" aria-label="工作记录内容" aria-expanded={shortcutVisible} />
        {shortcutVisible ? <div className="composer-shortcut-menu">
          <div className="suggestion-title"><span>{shortcut.marker}</span>{shortcutLabels[shortcut.marker]}</div>
          {shortcut.suggestions.length ? shortcut.suggestions.map((item, index) => <button type="button" key={item} className={index === activeShortcutIndex ? "active" : ""} onMouseEnter={() => setActiveShortcutIndex(index)} onMouseDown={(event) => { event.preventDefault(); chooseShortcut(item); }}>{item}</button>) : <p>{shortcut.query ? "没有匹配项，继续输入会在保存时创建" : "暂无候选，继续输入即可创建"}</p>}
        </div> : null}
      </div>
      {advanced ? <div className="composer-advanced">
        <label>工作类型<select value={type || "其他"} onChange={(event) => setType(event.target.value)}>{data.types.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <SuggestionInput label="项目" value={project} suggestions={data.projects} onChange={setProject} placeholder="例如：重点项目" />
        <TagInput value={tags} suggestions={data.tags} onChange={setTags} />
        <fieldset><legend>关联当前任务</legend>{data.tasks.filter((task) => task.status !== "completed").map((task) => <label key={task.id}><input type="checkbox" checked={linkedTaskIds.includes(task.id)} onChange={() => setLinkedTaskIds((current) => current.includes(task.id) ? current.filter((id) => id !== task.id) : [...current, task.id])} />{task.content}</label>)}</fieldset>
      </div> : null}
      <footer>
        {preferences.showQuickTypes ? <div className="quick-types"><span>快速类型：</span>{quickTypes.map((item) => <button key={item} className={cn("type-chip", `type-chip--${typeTone[item] ?? "neutral"}`, type === item && "type-chip--selected")} onClick={() => setType(type === item ? "" : item)}>{item}</button>)}</div> : <div />}
        <div className="composer-actions"><button className="advanced-button" onClick={() => setAdvanced((value) => !value)}>更多字段 <ChevronDown className={advanced ? "rotated" : ""} /></button><button className="send-button" disabled={!content.trim()} onClick={submit}><Send /> 保存记录</button></div>
      </footer>
    </section>
  );
}
