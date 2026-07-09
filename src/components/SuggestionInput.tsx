import { useMemo, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";

interface SuggestionInputProps {
  label: string;
  value: string;
  suggestions: string[];
  placeholder?: string;
  createHint?: string;
  onChange: (value: string) => void;
}

export function SuggestionInput({ label, value, suggestions, placeholder, createHint = "直接输入即可创建", onChange }: SuggestionInputProps) {
  const [focused, setFocused] = useState(false);
  const candidates = useMemo(() => {
    const needle = value.trim().toLocaleLowerCase();
    return suggestions.filter((item) => !needle || item.toLocaleLowerCase().includes(needle)).slice(0, 8);
  }, [suggestions, value]);
  const hasExactMatch = suggestions.some((item) => item.toLocaleLowerCase() === value.trim().toLocaleLowerCase());

  return (
    <label className="suggestion-field">
      <span>{label}</span>
      <div className="suggestion-shell" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <input value={value} onFocus={() => setFocused(true)} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
        <ChevronDown className={focused ? "rotated" : ""} aria-hidden="true" />
        {focused ? (
          <div className="suggestion-menu">
            {candidates.length ? candidates.map((item) => (
              <button type="button" key={item} onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(item); setFocused(false); }}>{item}</button>
            )) : <p>没有匹配的已有项目</p>}
            {value.trim() && !hasExactMatch ? <button type="button" className="create-option" onMouseDown={(event) => event.preventDefault()} onClick={() => setFocused(false)}><Plus />{createHint}：“{value.trim()}”</button> : null}
          </div>
        ) : null}
      </div>
    </label>
  );
}
