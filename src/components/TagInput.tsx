import { Plus, Tags, X } from "lucide-react";
import type { MouseEvent } from "react";
import { useMemo, useState } from "react";
import { normalizeTag, uniqueTags } from "@/lib/tags";

export function TagInput({ value, suggestions, onChange, label = "标签" }: { value: string[]; suggestions: string[]; onChange: (tags: string[]) => void; label?: string }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const candidates = useMemo(() => {
    const selected = new Set(value.map((tag) => tag.toLocaleLowerCase()));
    const needle = normalizeTag(query).toLocaleLowerCase();
    return suggestions.filter((tag) => !selected.has(tag.toLocaleLowerCase()) && (!needle || tag.toLocaleLowerCase().includes(needle))).slice(0, 8);
  }, [query, suggestions, value]);

  function add(name: string) {
    const normalized = normalizeTag(name);
    if (!normalized) return;
    onChange(uniqueTags([...value, normalized]));
    setQuery("");
  }

  function choose(name: string, event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    add(name);
  }

  return <label className="tag-field"><span>{label}</span><div className="tag-input-shell" onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div className="selected-tags">{value.map((tag) => <span className="selected-tag" key={tag}>{tag}<button type="button" aria-label={`移除标签 ${tag}`} onClick={() => onChange(value.filter((item) => item !== tag))}><X /></button></span>)}
      <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === ",") && query.trim()) { event.preventDefault(); add(query); } if (event.key === "Backspace" && !query && value.length) onChange(value.slice(0, -1)); }} placeholder={value.length ? "继续添加…" : "搜索或创建标签"} aria-label={label} />
    </div>
    {focused ? <div className="tag-suggestions">
      <div className="suggestion-title"><Tags />常用标签</div>
      {candidates.length ? candidates.map((tag) => <button type="button" key={tag} onMouseDown={(event) => choose(tag, event)}>{tag}</button>) : <p>{query.trim() ? "没有匹配的已有标签" : "暂无可选标签，输入后可创建"}</p>}
      {query.trim() && !suggestions.some((tag) => tag.toLocaleLowerCase() === normalizeTag(query).toLocaleLowerCase()) ? <button type="button" className="create-tag-option" onMouseDown={(event) => choose(query, event)}><Plus />创建“{normalizeTag(query)}”</button> : null}
    </div> : null}
  </div></label>;
}
